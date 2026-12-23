import { apiClient } from "./api-client";

import type {
  ApiResponse,
} from "../types/api.types";

import type {
  TripPlanningRequest,
  TripPlanningResponse,
} from "../types/planning.types";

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