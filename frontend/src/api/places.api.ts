import { apiClient } from "./api-client";

import type {
  ApiResponse,
  Coordinates,
} from "../types/api.types";

export interface GeocodedPlace extends Coordinates {
  placeId: string;
  formattedAddress: string;
  types?: string[];
  locationType?: string;
  partialMatch?: boolean;
}

interface GeocodingData {
  query: string;
  resolved: boolean;
  requiresSelection: boolean;
  candidates: GeocodedPlace[];
}

export async function geocodeAddress(
  address: string
): Promise<GeocodedPlace[]> {
  const trimmedAddress = address.trim();

  if (!trimmedAddress) {
    return [];
  }

  const response = await apiClient.post<
    ApiResponse<GeocodingData>
  >("/places/geocode", {
    address: trimmedAddress,
  });

  const data = response.data.data;

  if (!data || !Array.isArray(data.candidates)) {
    throw new Error(
      "The geocoding service returned an invalid response."
    );
  }

  if (data.requiresSelection) {
    throw new Error(
      "Multiple starting locations found. Enter a more specific address."
    );
  }

  if (!data.resolved) {
    return [];
  }

  const results = data.candidates.filter(
    (place) =>
      place !== null &&
      typeof place === "object" &&
      Number.isFinite(place.latitude) &&
      Number.isFinite(place.longitude) &&
      place.latitude >= -90 &&
      place.latitude <= 90 &&
      place.longitude >= -180 &&
      place.longitude <= 180
  );

  return results;
}