import { useRef, useState } from "react";
import axios from "axios";

import {
  planNavigationTrip,
} from "../api/navigation.api";

import {
  geocodeAddress,
} from "../api/places.api";

import type {
  Coordinates,
  ApiErrorResponse,
} from "../types/api.types";

import type {
  ProposedTripPlan,
  ClarificationResponse,
} from "../types/planning.types";

type PlanningStatus =
  | "IDLE"
  | "RESOLVING_ORIGIN"
  | "PLANNING"
  | "NEEDS_CLARIFICATION"
  | "READY"
  | "ERROR";

interface PlanningInput {
  request: string;
  location: Coordinates | null;
  manualOrigin: string;
  arrivalDeadline?: string;
}

export function useTripPlanning() {
  const [status, setStatus] =
    useState<PlanningStatus>("IDLE");

  const [plan, setPlan] =
    useState<ProposedTripPlan | null>(null);

  const [clarification, setClarification] =
    useState<ClarificationResponse | null>(null);

  const [error, setError] =
    useState<string | null>(null);

  const inFlight = useRef(false);

  const isLoading =
    status === "RESOLVING_ORIGIN" ||
    status === "PLANNING";

  async function submitPlan(
    input: PlanningInput
  ) {
    if (inFlight.current) {
      return;
    }

    inFlight.current = true;

    setError(null);
    setPlan(null);
    setClarification(null);

    try {
      const request = input.request.trim();

      if (
        request.length < 5 ||
        request.length > 4000
      ) {
        throw new Error(
          "Enter a trip request between 5 and 4000 characters."
        );
      }

      let currentLocation:
        Coordinates | undefined;

      if (input.manualOrigin.trim()) {
        setStatus("RESOLVING_ORIGIN");

        const results = await geocodeAddress(
          input.manualOrigin
        );

        if (results.length === 0) {
          throw new Error(
            "Starting location not found. Enter a more specific address."
          );
        }

        if (results.length > 1) {
          throw new Error(
            "Multiple starting locations found. Enter a more specific address."
          );
        }

        currentLocation = {
          latitude: results[0].latitude,
          longitude: results[0].longitude,
        };
      } else if (input.location) {
        currentLocation = {
          latitude: input.location.latitude,
          longitude: input.location.longitude,
        };
      }

      setStatus("PLANNING");

      const response = await planNavigationTrip({
        request,

        ...(currentLocation
          ? { currentLocation }
          : {}),

        ...(input.arrivalDeadline
          ? {
              arrivalDeadline:
                input.arrivalDeadline,
            }
          : {}),
      });

      if (
        response.status === "NEEDS_CLARIFICATION"
      ) {
        setClarification(response);
        setStatus("NEEDS_CLARIFICATION");
        return;
      }

      setPlan(response);
      setStatus("READY");
    } catch (requestError) {
      setStatus("ERROR");

      if (
        axios.isAxiosError<ApiErrorResponse>(
          requestError
        )
      ) {
        const statusCode =
          requestError.response?.status;

        const responseData =
          requestError.response?.data;

        switch (statusCode) {
          case 401:
            setError(
              "Your session has expired. Update your access token in Settings."
            );
            break;

          case 429:
            setError(
              "Too many planning requests. Please wait and try again."
            );
            break;

          case 502:
          case 503:
          case 504:
            setError(
              "The planning service is temporarily unavailable. Please try again."
            );
            break;

          default:
            setError(
              responseData?.message ??
              responseData?.error ??
              "Unable to communicate with the planning service."
            );
        }
      } else {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "An unexpected planning error occurred."
        );
      }
    } finally {
      inFlight.current = false;
    }
  }

  function clearPlan() {
    if (inFlight.current) {
      return;
    }

    setPlan(null);
    setClarification(null);
    setError(null);
    setStatus("IDLE");
  }

  return {
    status,
    plan,
    clarification,
    error,
    isLoading,
    submitPlan,
    clearPlan,
  };
}