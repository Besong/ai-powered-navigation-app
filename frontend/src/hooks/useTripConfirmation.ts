import { useCallback, useRef, useState } from "react";
import axios from "axios";

import { confirmNavigationTrip } from "../api/navigation.api";

import type {
  Trip,
  TripConfirmationStatus,
} from "../types/navigation.types";

import type {
  ProposedTripPlan,
} from "../types/planning.types";

import { getApiErrorMessage } from "../utils/api-error";

export function useTripConfirmation() {
  const inFlight = useRef(false);

  const confirmedTripRef = useRef<Trip | null>(null);

  const [status, setStatus] =
    useState<TripConfirmationStatus>("IDLE");

  const [confirmedTrip, setConfirmedTrip] =
    useState<Trip | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const isConfirming = status === "CONFIRMING";

  const confirmTrip = useCallback(
    async (
      plan: ProposedTripPlan
    ): Promise<Trip | null> => {
      if (inFlight.current) {
        return null;
      }

      // Prevent repeated confirmation of a saved trip.
      if (confirmedTripRef.current) {
        if (
          confirmedTripRef.current.id === plan.planId
        ) {
          return confirmedTripRef.current;
        }

        setError(
          "A trip has already been confirmed. " +
          "Clear the current trip before confirming another."
        );

        return null;
      }

      setError(null);

      // Validate confirmation metadata.
      if (
        !plan.planId?.trim() ||
        plan.requiresConfirmation !== true
      ) {
        setStatus("ERROR");

        setError(
          "This itinerary does not contain valid confirmation information."
        );

        return null;
      }

      // Validate pending-plan expiration.
      const expirationTime = Date.parse(plan.expiresAt);

      if (!Number.isFinite(expirationTime)) {
        setStatus("ERROR");

        setError(
          "The proposed itinerary has an invalid expiration time."
        );

        return null;
      }

      if (expirationTime <= Date.now()) {
        setStatus("EXPIRED");

        setError(
          "Your proposed itinerary has expired. " +
          "Generate a new plan before confirming."
        );

        return null;
      }

      // Acquire request lock.
      inFlight.current = true;

      setStatus("CONFIRMING");

      try {
        const trip = await confirmNavigationTrip(
          plan.planId
        );

        confirmedTripRef.current = trip;

        setConfirmedTrip(trip);
        setStatus("CONFIRMED");

        return trip;
      } catch (error: unknown) {
        if (
          axios.isAxiosError(error) &&
          error.response?.status === 410
        ) {
          setStatus("EXPIRED");
        } else {
          setStatus("ERROR");
        }

        setError(
          getApiErrorMessage(
            error,
            "Unable to confirm your trip. Please try again."
          )
        );

        return null;
      } finally {
        inFlight.current = false;
      }
    },
    []
  );

  const clearConfirmation = useCallback(() => {
    if (inFlight.current) {
      return;
    }

    confirmedTripRef.current = null;

    setConfirmedTrip(null);
    setError(null);
    setStatus("IDLE");
  }, []);

  return {
    status,
    confirmedTrip,
    error,
    isConfirming,
    confirmTrip,
    clearConfirmation,
  };
}