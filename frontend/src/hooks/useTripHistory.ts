import { useCallback, useRef, useState } from "react";
import axios from "axios";

import {
  getTripHistory,
  getTripDetails,
  deleteTrip as deleteTripRequest,
} from "../api/trip.api";

import type {
  TripHistoryItem,
  TripHistoryDetails,
} from "../types/trip-history.types";


// ------------------------------------
// TYPES
// ------------------------------------

export type TripHistoryAction =
  | "IDLE"
  | "FETCHING_HISTORY"
  | "FETCHING_DETAILS"
  | "DELETING";


// ------------------------------------
// ERROR HANDLING
// ------------------------------------

function getErrorMessage(
  error: unknown,
  fallbackMessage: string
): string {
  if (axios.isAxiosError(error)) {
    const responseData = error.response?.data;

    if (
      responseData &&
      typeof responseData.message === "string"
    ) {
      return responseData.message;
    }

    if (error.response?.status === 401) {
      return "Authentication required. Please sign in again.";
    }

    if (error.response?.status === 403) {
      return "You are not authorized to perform this operation.";
    }

    if (error.response?.status === 404) {
      return "The requested trip could not be found.";
    }

    if (error.response?.status === 409) {
      return "The trip cannot be deleted in its current state.";
    }

    if (error.response?.status === 429) {
      return "Too many requests. Please try again later.";
    }

    if (!error.response) {
      return "Unable to connect to the server. Please try again.";
    }

    return fallbackMessage;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallbackMessage;
}


// ------------------------------------
// DELETION POLICY
// ------------------------------------

export function canDeleteTrip(
  trip: TripHistoryItem | TripHistoryDetails
): boolean {
  if (trip.status === "ACTIVE") {
    return false;
  }

  const sessionStatus = trip.navigationSession?.status;

  return (
    sessionStatus !== "ACTIVE" &&
    sessionStatus !== "PAUSED"
  );
}


// ------------------------------------
// TRIP HISTORY HOOK
// ------------------------------------

export function useTripHistory() {

  const [trips, setTrips] = useState<TripHistoryItem[]>([]);

  const [selectedTrip, setSelectedTrip] =
    useState<TripHistoryDetails | null>(null);

  const [action, setAction] =
    useState<TripHistoryAction>("IDLE");

  const [error, setError] =
    useState<string | null>(null);

  const [hasLoaded, setHasLoaded] =
    useState(false);

  const requestInProgress = useRef(false);


  // ------------------------------------
  // REQUEST EXECUTION
  // ------------------------------------

  const executeAction = useCallback(
    async (
      nextAction: TripHistoryAction,
      operation: () => Promise<void>,
      fallbackMessage: string
    ): Promise<boolean> => {

      if (requestInProgress.current) {
        return false;
      }

      requestInProgress.current = true;

      setAction(nextAction);
      setError(null);

      try {
        await operation();

        return true;

      } catch (error: unknown) {

        setError(
          getErrorMessage(error, fallbackMessage)
        );

        return false;

      } finally {

        requestInProgress.current = false;

        setAction("IDLE");
      }
    },
    []
  );


  // ------------------------------------
  // RETRIEVE TRIP HISTORY
  // ------------------------------------

  const fetchTrips = useCallback(
    async (): Promise<boolean> => {

      return executeAction(
        "FETCHING_HISTORY",

        async () => {

          const history = await getTripHistory();

          if (!Array.isArray(history)) {
            throw new Error(
              "Invalid trip history response."
            );
          }

          setTrips(history);
          setHasLoaded(true);

          // Clear selected details if the trip no longer exists
          setSelectedTrip((current) => {

            if (
              current &&
              !history.some(
                (trip) => trip.id === current.id
              )
            ) {
              return null;
            }

            return current;
          });
        },

        "Unable to retrieve trip history."
      );
    },
    [executeAction]
  );


  // ------------------------------------
  // RETRIEVE TRIP DETAILS
  // ------------------------------------

  const fetchTripDetails = useCallback(
    async (tripId: string): Promise<boolean> => {

      return executeAction(
        "FETCHING_DETAILS",

        async () => {

          const trip = await getTripDetails(tripId);

          if (
            !trip ||
            trip.id !== tripId ||
            !Array.isArray(trip.waypoints) ||
            !Array.isArray(trip.routes)
          ) {
            throw new Error(
              "Invalid trip details response."
            );
          }

          setSelectedTrip(trip);
        },

        "Unable to retrieve trip details."
      );
    },
    [executeAction]
  );


  // ------------------------------------
  // DELETE TRIP
  // ------------------------------------

  const deleteTrip = useCallback(
    async (tripId: string): Promise<boolean> => {

      if (requestInProgress.current) {
        return false;
      }

      const trip =
        selectedTrip?.id === tripId
          ? selectedTrip
          : trips.find(
              (item) => item.id === tripId
            );

      if (!trip) {

        setError("Trip not found.");

        return false;
      }

      if (!canDeleteTrip(trip)) {

        setError(
          "Cannot delete a trip while navigation is active or paused."
        );

        return false;
      }

      return executeAction(
        "DELETING",

        async () => {

          await deleteTripRequest(tripId);

          // Remove the deleted trip from local history
          setTrips((current) =>
            current.filter(
              (item) => item.id !== tripId
            )
          );

          // Clear details if the selected trip was deleted
          setSelectedTrip((current) =>
            current?.id === tripId
              ? null
              : current
          );
        },

        "Unable to delete the trip."
      );
    },
    [trips, selectedTrip, executeAction]
  );


  // ------------------------------------
  // CLEAR SELECTED TRIP
  // ------------------------------------

  const clearSelectedTrip = useCallback(() => {

    if (requestInProgress.current) {
      return;
    }

    setSelectedTrip(null);

  }, []);


  // ------------------------------------
  // CLEAR ERROR
  // ------------------------------------

  const clearError = useCallback(() => {
    setError(null);
  }, []);


  // ------------------------------------
  // PUBLIC HOOK INTERFACE
  // ------------------------------------

  return {

    // State
    trips,
    selectedTrip,
    action,
    error,
    hasLoaded,

    // Derived state
    isLoading: action !== "IDLE",

    isFetchingHistory:
      action === "FETCHING_HISTORY",

    isFetchingDetails:
      action === "FETCHING_DETAILS",

    isDeleting:
      action === "DELETING",

    isEmpty:
      hasLoaded && trips.length === 0,

    // Operations
    fetchTrips,
    fetchTripDetails,
    deleteTrip,
    clearSelectedTrip,
    clearError,
  };
}