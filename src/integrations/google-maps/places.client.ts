import { z } from "zod";
import { GoogleMapsError } from "./geocoding.client.js";

const placesResponseSchema = z.object({
  places: z.array(
    z.object({
      id: z.string().min(1),
      displayName: z.object({
        text: z.string().min(1),
        languageCode: z.string().optional(),
      }),
      formattedAddress: z.string().optional(),
      location: z.object({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
      }),
      types: z.array(z.string()).optional(),
      primaryType: z.string().optional(),
      googleMapsUri: z.string().url().optional(),
    })
  ).default([]),
});

export interface NearbyPlace {
  placeId: string;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  types: string[];
  primaryType: string | null;
  googleMapsUri: string | null;
}

interface NearbySearchInput {
  latitude: number;
  longitude: number;
  includedTypes: string[];
  radiusMeters: number;
  maxResults: number;
  rankPreference: "DISTANCE" | "POPULARITY";
}

export async function searchNearbyPlaces(
  input: NearbySearchInput,
  signal?: AbortSignal
): Promise<NearbyPlace[]> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    throw new GoogleMapsError(
      "Google Maps API key is not configured.",
      "MISSING_API_KEY",
      500
    );
  }

  const url =
    "https://places.googleapis.com/v1/places:searchNearby";

  const fieldMask = [
    "places.id",
    "places.displayName",
    "places.formattedAddress",
    "places.location",
    "places.types",
    "places.primaryType",
    "places.googleMapsUri",
  ].join(",");

  let response: Response;

  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": fieldMask,
      },
      body: JSON.stringify({
        includedTypes: input.includedTypes,
        maxResultCount: input.maxResults,
        rankPreference: input.rankPreference,
        locationRestriction: {
          circle: {
            center: {
              latitude: input.latitude,
              longitude: input.longitude,
            },
            radius: input.radiusMeters,
          },
        },
      }),
      signal: signal
      ? AbortSignal.any([
          signal,
          AbortSignal.timeout(10000),
        ])
      : AbortSignal.timeout(10000),
        });
  } catch {
    throw new GoogleMapsError(
      "Unable to reach Google Places.",
      "PROVIDER_UNAVAILABLE",
      502
    );
  }

  let rawData: unknown;

  try {
    rawData = await response.json();
  } catch {
    throw new GoogleMapsError(
      "Google Places returned an invalid response.",
      "INVALID_PROVIDER_RESPONSE",
      502
    );
  }

  if (!response.ok) {
    const errorData = z.object({
      error: z.object({
        status: z.string().optional(),
      }).optional(),
    }).safeParse(rawData);

    const providerCode =
      errorData.success
        ? errorData.data.error?.status ?? "PROVIDER_HTTP_ERROR"
        : "PROVIDER_HTTP_ERROR";

    const statusMap: Record<string, number> = {
      INVALID_ARGUMENT: 400,
      PERMISSION_DENIED: 502,
      RESOURCE_EXHAUSTED: 429,
      UNAUTHENTICATED: 502,
    };

    throw new GoogleMapsError(
      "Google Places could not process the search.",
      providerCode,
      statusMap[providerCode] ?? 502
    );
  }

  const parsed = placesResponseSchema.safeParse(rawData);

  if (!parsed.success) {
    throw new GoogleMapsError(
      "Google Places returned an unexpected response structure.",
      "INVALID_PROVIDER_RESPONSE",
      502
    );
  }

  return parsed.data.places.map((place) => ({
    placeId: place.id,
    name: place.displayName.text,
    address: place.formattedAddress ?? null,
    latitude: place.location.latitude,
    longitude: place.location.longitude,
    types: place.types ?? [],
    primaryType: place.primaryType ?? null,
    googleMapsUri: place.googleMapsUri ?? null,
  }));
}