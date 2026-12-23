import { apiClient } from "./api-client";

import type {
  TripHistoryItem,
  TripHistoryDetails,
  TripHistoryResponse,
  TripDetailsResponse,
  DeleteTripResponse,
} from "../types/trip-history.types";

// Retrieve all trips belonging to the authenticated user
export async function getTripHistory(): Promise<
  TripHistoryItem[]
> {
  const response = await apiClient.get<TripHistoryResponse>(
    "/trips"
  );

  return response.data.data;
}

// Retrieve an individual trip and its associated details
export async function getTripDetails(
  tripId: string
): Promise<TripHistoryDetails> {
  const response = await apiClient.get<TripDetailsResponse>(
    `/trips/${encodeURIComponent(tripId)}`
  );

  return response.data.data;
}

// Delete an eligible trip belonging to the authenticated user
export async function deleteTrip(
  tripId: string
): Promise<DeleteTripResponse> {
  const response = await apiClient.delete<DeleteTripResponse>(
    `/trips/${encodeURIComponent(tripId)}`
  );

  return response.data;
}