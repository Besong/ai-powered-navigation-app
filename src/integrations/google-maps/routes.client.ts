import { z } from "zod";
import { GoogleMapsError } from "./geocoding.client.js";
import {
  ensurePlanningActive,
} from "../../utils/planning-timeout.js";

const routeResponseSchema = z.object({
  routes: z.array(
    z.object({
      distanceMeters: z.number().int().nonnegative(),
      duration: z.string(),
      staticDuration: z.string().optional(),
      polyline: z.object({
        encodedPolyline: z.string(),
      }).optional(),
      routeLabels: z.array(z.string()).optional(),
      legs: z.array(
        z.object({
          distanceMeters: z.number().int().nonnegative(),
          duration: z.string(),
          staticDuration: z.string().optional(),
        })
      ).optional(),
    })
  ).default([]),
});

export interface RouteLeg {
  distanceMeters: number;
  durationSeconds: number;
  staticDurationSeconds: number | null;
}

export interface ComputedRoute {
  distanceMeters: number;
  durationSeconds: number;
  staticDurationSeconds: number | null;
  encodedPolyline: string | null;
  routeLabels: string[];
  legs: RouteLeg[];
  provider: "GOOGLE_ROUTES";
}

interface RouteWaypoint {
  latitude: number;
  longitude: number;
}

interface RoutesClientInput {
  origin: RouteWaypoint;
  destination: RouteWaypoint;
  intermediates: RouteWaypoint[];
  travelMode: string;
  routingPreference?: string;
  departureTime?: string;
  computeAlternativeRoutes: boolean;
}

function parseDuration(value: string): number {
  const match = /^(\d+(?:\.\d+)?)s$/.exec(value);

  if (!match) {
    throw new GoogleMapsError(
      "Google Routes returned an invalid duration.",
      "INVALID_PROVIDER_RESPONSE",
      502
    );
  }

  const seconds = Number(match[1]);

  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new GoogleMapsError(
      "Google Routes returned an invalid duration.",
      "INVALID_PROVIDER_RESPONSE",
      502
    );
  }

  return Math.ceil(seconds);
}

export async function computeGoogleRoutes(
  input: RoutesClientInput,
  signal?: AbortSignal
): Promise<ComputedRoute[]> {

  ensurePlanningActive(signal);

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    throw new GoogleMapsError(
      "Google Maps API key is not configured.",
      "MISSING_API_KEY",
      500
    );
  }

  const url =
    "https://routes.googleapis.com/directions/v2:computeRoutes";

  const fieldMask = [
    "routes.distanceMeters",
    "routes.duration",
    "routes.staticDuration",
    "routes.polyline.encodedPolyline",
    "routes.routeLabels",
    "routes.legs.distanceMeters",
    "routes.legs.duration",
    "routes.legs.staticDuration",
  ].join(",");

  const waypoint = (point: RouteWaypoint) => ({
    location: {
      latLng: {
        latitude: point.latitude,
        longitude: point.longitude,
      },
    },
  });

  const requestBody = {
    origin: waypoint(input.origin),
    destination: waypoint(input.destination),
    intermediates: input.intermediates.map(waypoint),
    travelMode: input.travelMode,
    ...(input.routingPreference && {
      routingPreference: input.routingPreference,
    }),
    ...(input.departureTime && {
      departureTime: input.departureTime,
    }),
    computeAlternativeRoutes: input.computeAlternativeRoutes,
    polylineQuality: "OVERVIEW",
    polylineEncoding: "ENCODED_POLYLINE",
  };

  let response: Response;

  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": fieldMask,
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(10000),
    });
    ensurePlanningActive(signal);
  } catch {
    ensurePlanningActive(signal);
    throw new GoogleMapsError(
      "Unable to reach Google Routes.",
      "PROVIDER_UNAVAILABLE",
      502
    );
  }

  let rawData: unknown;

  try {
    rawData = await response.json();
  } catch {
    throw new GoogleMapsError(
      "Google Routes returned an invalid response.",
      "INVALID_PROVIDER_RESPONSE",
      502
    );
  }

  if (!response.ok) {
    const errorSchema = z.object({
      error: z.object({
        status: z.string().optional(),
      }).optional(),
    });

    const errorResult = errorSchema.safeParse(rawData);

    const providerCode = errorResult.success
      ? errorResult.data.error?.status ?? "PROVIDER_HTTP_ERROR"
      : "PROVIDER_HTTP_ERROR";

    const statusMap: Record<string, number> = {
      INVALID_ARGUMENT: 400,
      PERMISSION_DENIED: 502,
      RESOURCE_EXHAUSTED: 429,
      UNAUTHENTICATED: 502,
      NOT_FOUND: 404,
      FAILED_PRECONDITION: 400,
    };

    throw new GoogleMapsError(
      "Google Routes could not calculate the requested route.",
      providerCode,
      statusMap[providerCode] ?? 502
    );
  }

  const parsed = routeResponseSchema.safeParse(rawData);

  if (!parsed.success) {
    throw new GoogleMapsError(
      "Google Routes returned an unexpected response structure.",
      "INVALID_PROVIDER_RESPONSE",
      502
    );
  }

  return parsed.data.routes.map((route) => ({
    distanceMeters: route.distanceMeters,
    durationSeconds: parseDuration(route.duration),
    staticDurationSeconds: route.staticDuration
      ? parseDuration(route.staticDuration)
      : null,
    encodedPolyline: route.polyline?.encodedPolyline ?? null,
    routeLabels: route.routeLabels ?? [],
    legs: (route.legs ?? []).map((leg) => ({
      distanceMeters: leg.distanceMeters,
      durationSeconds: parseDuration(leg.duration),
      staticDurationSeconds: leg.staticDuration
        ? parseDuration(leg.staticDuration)
        : null,
    })),
    provider: "GOOGLE_ROUTES",
  }));
}