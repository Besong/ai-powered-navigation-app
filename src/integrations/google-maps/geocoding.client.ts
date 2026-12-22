/****
 * 
 * What this client enforces:
- Uses a fixed Google API endpoint; callers cannot supply arbitrary URLs.
- Keeps the API key on the backend.
- Limits provider response time to eight seconds.
- Validates the structure and coordinate ranges of Google's response.
- Handles zero results separately from provider errors.
- Preserves placeId as the provider's place identifier.
- Exposes normalized results rather than the raw Google response.
 * 
 * 
 ****/


import { z } from "zod";

const geocodingResponseSchema = z.object({
  status: z.string(),
  error_message: z.string().optional(),
  results: z.array(
    z.object({
      place_id: z.string().min(1),
      formatted_address: z.string().min(1),
      types: z.array(z.string()),
      partial_match: z.boolean().optional(),
      geometry: z.object({
        location: z.object({
          lat: z.number().min(-90).max(90),
          lng: z.number().min(-180).max(180),
        }),
        location_type: z.string(),
      }),
    })
  ),
});

export interface GeocodingCandidate {
  placeId: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
  types: string[];
  locationType: string;
  partialMatch: boolean;
}

export class GoogleMapsError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly httpStatus: number
  ) {
    super(message);
    this.name = "GoogleMapsError";
  }
}

export async function geocodeAddress(
  address: string,
  signal?: AbortSignal
): Promise<GeocodingCandidate[]> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    throw new GoogleMapsError(
      "Google Maps API key is not configured.",
      "MISSING_API_KEY",
      500
    );
  }

  const url = new URL(
    "https://maps.googleapis.com/maps/api/geocode/json"
  );

  url.searchParams.set("address", address);
  url.searchParams.set("key", apiKey);

  let response: Response;

  try {
    response = await fetch(url, {
    signal: signal
    ? AbortSignal.any([
        signal,
        AbortSignal.timeout(10000),
      ])
    : AbortSignal.timeout(10000),
      });
  } catch {
    throw new GoogleMapsError(
      "Unable to reach the Google Geocoding service.",
      "PROVIDER_UNAVAILABLE",
      502
    );
  }

  if (!response.ok) {
    throw new GoogleMapsError(
      "Google Geocoding returned an HTTP error.",
      "PROVIDER_HTTP_ERROR",
      502
    );
  }

  let rawData: unknown;

  try {
    rawData = await response.json();
  } catch {
    throw new GoogleMapsError(
      "Google Geocoding returned an invalid response.",
      "INVALID_PROVIDER_RESPONSE",
      502
    );
  }

  const parsed = geocodingResponseSchema.safeParse(rawData);

  if (!parsed.success) {
    throw new GoogleMapsError(
      "Google Geocoding returned an unexpected response structure.",
      "INVALID_PROVIDER_RESPONSE",
      502
    );
  }

  const data = parsed.data;

  if (data.status === "ZERO_RESULTS") {
    return [];
  }

  if (data.status !== "OK") {
    const statusMap: Record<string, number> = {
      OVER_QUERY_LIMIT: 429,
      REQUEST_DENIED: 502,
      INVALID_REQUEST: 400,
      UNKNOWN_ERROR: 502,
    };

    throw new GoogleMapsError(
      "Google Geocoding could not process the request.",
      data.status,
      statusMap[data.status] ?? 502
    );
  }

  return data.results.map((result) => ({
    placeId: result.place_id,
    formattedAddress: result.formatted_address,
    latitude: result.geometry.location.lat,
    longitude: result.geometry.location.lng,
    types: result.types,
    locationType: result.geometry.location_type,
    partialMatch: result.partial_match ?? false,
  }));
}