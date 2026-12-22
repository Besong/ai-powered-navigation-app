/**
 * Translates application categories into Google-supported place types
 */

import {
  searchNearbyPlaces,
  type NearbyPlace,
} from "../integrations/google-maps/places.client.js";

import type { NearbyPlaceRequest } from "../validation/nearby-place.schemas.js";

const GOOGLE_PLACE_TYPES: Record<string, string[]> = {
  fuel_station: ["gas_station"],
  coffee_shop: ["coffee_shop"],
  restaurant: ["restaurant"],
  parking: ["parking"],
};

export interface NearbyPlaceResult {
  searchCenter: {
    latitude: number;
    longitude: number;
  };
  category: string;
  radiusMeters: number;
  resultCount: number;
  places: NearbyPlace[];
}

export async function findNearbyPlaces(
  input: NearbyPlaceRequest,
  signal?: AbortSignal
): Promise<NearbyPlaceResult> {
  const includedTypes = GOOGLE_PLACE_TYPES[input.category];

  if (!includedTypes) {
    throw new Error("Unsupported place category.");
  }

  const places = await searchNearbyPlaces({
    latitude: input.latitude,
    longitude: input.longitude,
    includedTypes,
    radiusMeters: input.radiusMeters,
    maxResults: input.maxResults,
    rankPreference: input.rankPreference,
  });

  return {
    searchCenter: {
      latitude: input.latitude,
      longitude: input.longitude,
    },
    category: input.category,
    radiusMeters: input.radiusMeters,
    resultCount: places.length,
    places,
  };
}