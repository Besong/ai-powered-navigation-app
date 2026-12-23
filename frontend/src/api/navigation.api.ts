import { apiClient } from "./api-client";

import type {
  ConfirmTripRequest,
  Trip,
} from "../types/navigation.types";

import type {
  ApiResponse,
} from "../types/api.types";

import type {
  TripPlanningRequest,
  TripPlanningResponse,
} from "../types/planning.types";


function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function parseConfirmedTrip(
  value: unknown,
  expectedPlanId: string
): Trip {
  const candidate =
    isRecord(value) && isRecord(value.trip)
      ? value.trip
      : value;

  if (
    !isRecord(candidate) ||
    typeof candidate.id !== "string" ||
    candidate.id !== expectedPlanId ||
    typeof candidate.destination !== "string" ||
    candidate.status !== "PLANNED" ||
    typeof candidate.createdAt !== "string" ||
    !Number.isFinite(Date.parse(candidate.createdAt)) ||
    typeof candidate.travelMode !== "string" ||
    ![
      "DRIVE",
      "WALK",
      "BICYCLE",
      "TRANSIT",
      "TWO_WHEELER",
    ].includes(candidate.travelMode) ||
    !(
      candidate.arrivalDeadline === null ||
      (
        typeof candidate.arrivalDeadline === "string" &&
        Number.isFinite(Date.parse(candidate.arrivalDeadline))
      )
    )
  ) {
    throw new Error(
      "The confirmation service returned an invalid trip."
    );
  }

  return {
    id: candidate.id,
    destination: candidate.destination,
    status: candidate.status,
    createdAt: candidate.createdAt,
    travelMode: candidate.travelMode as Trip["travelMode"],
    arrivalDeadline: candidate.arrivalDeadline,
  };
}
export async function planNavigationTrip(
  request: TripPlanningRequest
): Promise<TripPlanningResponse> {
  const response =
    await apiClient.post<
      ApiResponse<TripPlanningResponse>
    >(
      "/navigation/plan",
      request
    );

  const data = response.data.data;

  if (data.status === "NEEDS_CLARIFICATION") {
    return data;
  }

  if (
    data.status !== "READY" &&
    data.status !== "DEADLINE_UNACHIEVABLE"
  ) {
    throw new Error(
      "The planning service returned an unsupported response."
    );
  }

  if (
    !data.origin ||
    !data.destination ||
    !Array.isArray(data.stops) ||
    !data.route ||
    typeof data.route.encodedPolyline !== "string" ||
    !data.route.encodedPolyline.trim() ||
    !Number.isFinite(data.route.distanceMeters) ||
    data.route.distanceMeters < 0 ||
    !Number.isFinite(data.route.durationSeconds) ||
    data.route.durationSeconds < 0 ||
    !Number.isFinite(data.estimatedTotalDurationSeconds) ||
    data.estimatedTotalDurationSeconds < 0 ||
    !Number.isFinite(data.totalStopDurationMinutes) ||
    data.totalStopDurationMinutes < 0
  ) {
    throw new Error(
      "The planning service returned an incomplete itinerary."
    );
  }

  if (
    typeof data.planId !== "string" ||
    !data.planId.trim() ||
    data.requiresConfirmation !== true ||
    typeof data.expiresAt !== "string" ||
    !Number.isFinite(Date.parse(data.expiresAt))
  ) {
    throw new Error(
      "The planning service returned invalid confirmation metadata."
    );
  }

  return data;
}

export async function confirmNavigationTrip(
  planId: string
): Promise<Trip> {
  const payload: ConfirmTripRequest = {
    planId,
    confirmed: true,
  };

  const response = await apiClient.post<ApiResponse<unknown>>(
    "/navigation/confirm",
    payload
  );

  return parseConfirmedTrip(
    response.data.data,
    planId
  );
}