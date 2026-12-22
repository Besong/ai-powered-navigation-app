/**
 * Retrieve the original validated plan from the server-side store and saves that exact proposal.
 */

import {
  acquirePendingTripPlan,
  markTripPlanConfirmed,
  releasePendingTripPlan,
} from "./pending-trip-plan.service.js";

import {
  tripRepository,
} from "../database/repositories/trip.repository.js";

export async function confirmTrip(
  userId: string,
  planId: string
) {

  // Validate ownership, expiration and confirmation status.
  const plan = acquirePendingTripPlan(
    planId,
    userId
  );

  try {

    // Recover a previously committed trip if necessary.
    const existingTrip =
      await tripRepository.findById(
        planId,
        userId
      );

    if (existingTrip) {

      markTripPlanConfirmed(
        planId,
        existingTrip.id
      );

      return existingTrip;
    }

    // Persist the confirmed plan atomically.
    const trip =
      await tripRepository.createConfirmedTrip(
        planId,
        userId,
        plan
      );

    // Prevent subsequent confirmations.
    markTripPlanConfirmed(
      planId,
      trip.id
    );

    console.log("[Trip Confirmation Completed]", {
      tripId: trip.id,
      waypointCount: trip.waypoints.length,
      routeCount: trip.routes.length,
    });

    return trip;

  } catch (error) {

    releasePendingTripPlan(planId);

    throw error;
  }
}