import {
  NavigationSessionStatus,
  TripStatus,
  WaypointType,
} from "../../generated/prisma/client.js";

import {
  navigationConfig,
} from "../config/navigation.config.js";

import {
  navigationSessionRepository,
} from "../database/repositories/navigation-session.repository.js";

import {
  routeRecalculationRepository,
} from "../database/repositories/route-recalculation.repository.js";

import {
  NavigationSessionError,
} from "./navigation-session.errors.js";

import {
  evaluateRecalculationPolicy,
} from "./route-recalculation-policy.service.js";

import {
  computeRoute,
} from "./compute-route.service.js";

import {
  decodeRoutePolyline,
  analyzeRoutePosition,
} from "./route-geometry.service.js";

import {
  assessArrivalDeadline,
} from "./arrival-deadline.service.js";

export type RecalculationTrigger =
  | "AUTOMATIC"
  | "MANUAL";

// Prevent overlapping provider calls for the same
// navigation session within this server process.
const recalculationsInProgress =
  new Set<string>();

export async function recalculateNavigationRoute(
  userId: string,
  sessionId: string,
  trigger: RecalculationTrigger
) {

  // 1. Retrieve the authorized session.
  const session =
    await navigationSessionRepository.findById(
      sessionId,
      userId
    );

  if (!session) {
    throw new NavigationSessionError(
      "SESSION_NOT_FOUND",
      404,
      "The navigation session was not found."
    );
  }

  // 2. Require active navigation.
  if (
    session.status !==
      NavigationSessionStatus.ACTIVE ||
    session.trip.status !==
      TripStatus.ACTIVE
  ) {
    throw new NavigationSessionError(
      "INVALID_SESSION_STATUS",
      409,
      "Route recalculation requires active navigation."
    );
  }

  // 3. Prevent concurrent recalculations.
  if (
    recalculationsInProgress.has(sessionId)
  ) {
    return {
      recalculated: false as const,
      status: "SKIPPED" as const,
      reason: "RECALCULATION_IN_PROGRESS",
      retryAfterSeconds: null,
    };
  }

  // 4. Evaluate recalculation eligibility.
  const policy = evaluateRecalculationPolicy({
    trigger,

    offRouteCount:
      session.offRouteCount,

    lastLocationAt:
      session.lastLocationAt,

    lastRecalculationAttemptAt:
      session.lastRecalculationAttemptAt,

    currentLatitude:
      session.currentLatitude,

    currentLongitude:
      session.currentLongitude,

    currentAccuracyMeters:
      session.currentAccuracyMeters,
  });

  if (!policy.allowed) {
    return {
      recalculated: false as const,
      status: "SKIPPED" as const,

      reason:
        policy.reason,

      retryAfterSeconds:
        policy.retryAfterSeconds,
    };
  }

  // 5. Retrieve the currently selected route.
  const selectedRoute =
    session.trip.routes[0];

  if (
    session.trip.routes.length !== 1 ||
    !selectedRoute
  ) {
    throw new NavigationSessionError(
      "ROUTE_NOT_AVAILABLE",
      409,
      "The navigation session has no selected route."
    );
  }

  // 6. Resolve the latest GPS origin.
  const latitude =
    session.currentLatitude;

  const longitude =
    session.currentLongitude;

  if (
    latitude === null ||
    longitude === null
  ) {
    throw new NavigationSessionError(
      "LOCATION_NOT_AVAILABLE",
      409,
      "A current GPS location is required."
    );
  }

  const origin = {
    latitude,
    longitude,
  };

  // 7. Retrieve the outstanding waypoints.
  const remainingWaypoints =
    session.trip.waypoints.filter(
      (waypoint) =>
        waypoint.sequence >=
        session.currentWaypointSequence
    );

  const remainingStops =
    remainingWaypoints.filter(
      (waypoint) =>
        waypoint.type === WaypointType.STOP
    );

  const destinations =
    remainingWaypoints.filter(
      (waypoint) =>
        waypoint.type ===
        WaypointType.DESTINATION
    );

  const destination = destinations[0];

  if (
    destinations.length !== 1 ||
    !destination ||
    remainingWaypoints[
      remainingWaypoints.length - 1
    ]?.id !== destination.id ||
    remainingWaypoints.length !==
      remainingStops.length + 1
  ) {
    throw new NavigationSessionError(
      "INVALID_WAYPOINTS",
      409,
      "The remaining trip waypoints are invalid."
    );
  }

  // 8. Calculate outstanding stop durations.
  const remainingStopDurationSeconds =
    remainingStops.reduce(
      (total, waypoint) =>
        total +
        waypoint.estimatedDurationMinutes * 60,
      0
    );

  recalculationsInProgress.add(sessionId);

  try {

    // 9. Reserve the attempt in the database.
    const reservedSession =
      await routeRecalculationRepository.reserveAttempt({
        sessionId,
        userId,

        expectedUpdatedAt:
          session.updatedAt,

        expectedRouteId:
          selectedRoute.id,

        cooldownSeconds:
          navigationConfig.recalculationCooldownSeconds,
      });

    if (!reservedSession) {
      return {
        recalculated: false as const,
        status: "SKIPPED" as const,
        reason: "SESSION_STATE_CHANGED",
        retryAfterSeconds: null,
      };
    }

    // 10. Request a replacement route.
    const routeResult = await computeRoute({
      origin,

      destination: {
        latitude: destination.latitude,
        longitude: destination.longitude,
      },

      intermediates: remainingStops.map(
        (waypoint) => ({
          name: waypoint.name,
          latitude: waypoint.latitude,
          longitude: waypoint.longitude,
        })
      ),

      travelMode:
        session.trip.travelMode,

      ...(session.trip.travelMode === "DRIVE"
        ? {
            routingPreference:
              "TRAFFIC_AWARE" as const,
          }
        : {}),

      computeAlternativeRoutes: false,
    });

    const replacementRoute =
      routeResult.routes[0];

    // 11. Validate the replacement route.
    if (
      !replacementRoute ||
      !replacementRoute.encodedPolyline ||
      !Number.isSafeInteger(
        replacementRoute.distanceMeters
      ) ||
      replacementRoute.distanceMeters <= 0 ||
      !Number.isSafeInteger(
        replacementRoute.durationSeconds
      ) ||
      replacementRoute.durationSeconds <= 0
    ) {
      throw new Error(
        "Google Routes returned an invalid replacement route."
      );
    }

    const staticDurationSeconds =
      replacementRoute.staticDurationSeconds ??
      replacementRoute.durationSeconds;

    if (
      !Number.isSafeInteger(
        staticDurationSeconds
      ) ||
      staticDurationSeconds <= 0
    ) {
      throw new Error(
        "Invalid replacement route duration."
      );
    }

    // Verify that the replacement geometry is usable.
    const coordinates = decodeRoutePolyline(
      replacementRoute.encodedPolyline
    );

    analyzeRoutePosition(
      origin,
      coordinates,
      0
    );

    // 12. Calculate the new journey duration.
    const remainingTravelDurationSeconds =
      replacementRoute.durationSeconds;

    const remainingDurationSeconds =
      remainingTravelDurationSeconds +
      remainingStopDurationSeconds;

    // 13. Reassess the arrival deadline.
    const departureTime = new Date();

    const estimatedArrivalAt = new Date(
      departureTime.getTime() +
      remainingDurationSeconds * 1000
    );

    const deadlineAssessment =
      session.trip.arrivalDeadline
        ? assessArrivalDeadline(
            departureTime,
            remainingDurationSeconds,
            session.trip.arrivalDeadline.toISOString()
          )
        : null;

    // 14. Atomically replace the selected route.
    const persisted =
      await routeRecalculationRepository.replaceSelectedRoute({
        sessionId,
        userId,

        tripId:
          session.tripId,

        expectedUpdatedAt:
          reservedSession.updatedAt,

        expectedRouteId:
          selectedRoute.id,

        encodedPolyline:
          replacementRoute.encodedPolyline,

        distanceMeters:
          replacementRoute.distanceMeters,

        durationSeconds:
          staticDurationSeconds,

        trafficDurationSeconds:
          session.trip.travelMode === "DRIVE"
            ? replacementRoute.durationSeconds
            : null,

        provider:
          replacementRoute.provider,

        remainingDurationSeconds,
      });

    console.log(
      "[Navigation Route Recalculated]",
      {
        sessionId,
        trigger,

        previousRouteId:
          selectedRoute.id,

        replacementRouteId:
          persisted.route.id,

        recalculationCount:
          persisted.session.recalculationCount,
      }
    );

    // 15. Return the replacement navigation state.
    return {
      recalculated: true as const,
      status: "RECALCULATED" as const,

      trigger,

      previousRouteId:
        selectedRoute.id,

      route:
        persisted.route,

      remainingDistanceMeters:
        persisted.route.distanceMeters,

      remainingTravelDurationSeconds,

      remainingStopDurationSeconds,

      remainingDurationSeconds,

      estimatedArrivalAt:
        estimatedArrivalAt.toISOString(),

      deadlineAssessment,

      session:
        persisted.session,
    };

  } catch (error) {

    // The previous route remains selected when
    // route computation or replacement fails.
    console.error(
      "[Route Recalculation Failed]",
      {
        sessionId,
        trigger,

        errorType:
          error instanceof Error
            ? error.name
            : "UnknownError",
      }
    );

    if (
      error instanceof NavigationSessionError &&
      error.code === "SESSION_STATE_CHANGED"
    ) {
      return {
        recalculated: false as const,
        status: "SKIPPED" as const,
        reason: "SESSION_STATE_CHANGED",
        retryAfterSeconds: null,
      };
    }

    return {
      recalculated: false as const,
      status: "FAILED" as const,
      reason: "ROUTE_RECALCULATION_FAILED",

      message:
        "A replacement route could not be calculated. The existing route has been retained.",

      retryAfterSeconds:
        navigationConfig.recalculationCooldownSeconds,
    };

  } finally {

    recalculationsInProgress.delete(
      sessionId
    );
  }
}