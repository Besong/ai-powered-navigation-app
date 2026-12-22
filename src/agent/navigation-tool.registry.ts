import { z } from "zod";

import { geocodeAddress } from "../integrations/google-maps/geocoding.client.js";
import { findNearbyPlaces } from "../services/nearby-place.service.js";
import { computeRoute } from "../services/compute-route.service.js";

import { nearbyPlaceSchema } from "../validation/nearby-place.schemas.js";
import { computeRouteSchema } from "../validation/compute-route.schemas.js";

import {
  ensurePlanningActive,
} from "../utils/planning-timeout.js";

import type {
  TripIntent,
} from "./trip-intent.schemas.js";

import {
  assertStopCategoryAllowed,
  assertRouteStopCount,
  assertTravelModeAllowed,
} from "../security/intent-policy.js";


const geocodeArgumentsSchema = z.object({
  address: z.string().trim().min(3).max(500),
}).strict();

const stopDurationArgumentsSchema = z.object({
  placeId: z.string().min(1),
  category: z.enum([
    "fuel_station",
    "coffee_shop",
    "restaurant",
    "parking",
  ]),
}).strict();

export interface VerifiedPlace {
  placeId: string;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  category: string | null;
}

export interface NavigationToolContext {

  intent: TripIntent;
  verifiedPlaces: Map<string, VerifiedPlace>;
  latestRoutes: Awaited<ReturnType<typeof computeRoute>>["routes"];
  latestRouteRequest: z.infer<typeof computeRouteSchema> | null;
  stopDurations: Map<string, number>;
  currentLocation?: {
    latitude: number;
    longitude: number;
  };
  geocodeCandidates: Map<string, VerifiedPlace[]>;
  nearbyCandidates: Map<string, VerifiedPlace[]>;
}

export function createNearbySearchKey(
  latitude: number,
  longitude: number,
  category: string
): string {

  return JSON.stringify([
    latitude,
    longitude,
    category,
  ]);
}

export function createNavigationToolContext(
  currentLocation:
    | {
        latitude: number;
        longitude: number;
      }
    | undefined,
  intent: TripIntent
): NavigationToolContext {

  const verifiedPlaces = new Map<string, VerifiedPlace>();

  if (currentLocation) {
    verifiedPlaces.set("CURRENT_LOCATION", {
      placeId: "CURRENT_LOCATION",
      name: "Current location",
      address: null,
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
      category: null,
    });
  }

  return {
    intent,
    verifiedPlaces,
    latestRoutes: [],
    latestRouteRequest: null,
    stopDurations: new Map(),
    currentLocation,
    // Candidate tracking for optimized orchestration.
    geocodeCandidates: new Map<string, VerifiedPlace[]>(),
    nearbyCandidates: new Map<string, VerifiedPlace[]>(),
  };
}

const nearbySearchJsonSchema = {
  type: "object",
  properties: {
    latitude: { type: "number" },
    longitude: { type: "number" },
    category: {
      type: "string",
      enum: ["fuel_station", "coffee_shop", "restaurant", "parking"],
    },
    radiusMeters: { type: "number" },
    maxResults: { type: "integer" },
    rankPreference: {
      type: "string",
      enum: ["DISTANCE", "POPULARITY"],
    },
  },
  required: ["latitude", "longitude", "category"],
  additionalProperties: false,
};

const computeRouteJsonSchema = {
  type: "object",
  properties: {
    origin: {
      type: "object",
      properties: {
        latitude: { type: "number" },
        longitude: { type: "number" },
      },
      required: ["latitude", "longitude"],
      additionalProperties: false,
    },
    destination: {
      type: "object",
      properties: {
        latitude: { type: "number" },
        longitude: { type: "number" },
      },
      required: ["latitude", "longitude"],
      additionalProperties: false,
    },
    intermediates: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          latitude: { type: "number" },
          longitude: { type: "number" },
        },
        required: ["name", "latitude", "longitude"],
        additionalProperties: false,
      },
    },
    travelMode: {
      type: "string",
      enum: ["DRIVE", "WALK", "BICYCLE", "TRANSIT", "TWO_WHEELER"],
    },
    routingPreference: {
      type: "string",
      enum: ["TRAFFIC_UNAWARE", "TRAFFIC_AWARE", "TRAFFIC_AWARE_OPTIMAL"],
    },
    departureTime: { type: "string" },
    computeAlternativeRoutes: { type: "boolean" },
  },
  required: ["origin", "destination"],
  additionalProperties: false,
};

export const navigationTools = [
  {
    type: "function",
    function: {
      name: "geocode_place",
      description:
        "Resolve a user-provided address or destination description into Google Geocoding candidates. Use this for addresses and destinations that have not yet been resolved.",
      parameters: {
        type: "object",
        properties: {
          address: {
            type: "string",
            description: "The destination or address to resolve.",
          },
        },
        required: ["address"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "search_nearby_places",
      description:
        "Search for verified nearby places around supplied coordinates. Use this for requested fuel stations, coffee shops, restaurants or parking.",
      parameters: nearbySearchJsonSchema,
    },
  },
  {
    type: "function",
    function: {
      name: "estimate_stop_duration",
      description:
        "Return the application's deterministic estimated visit duration for a verified stop.",
      parameters: {
        type: "object",
        properties: {
          placeId: { type: "string" },
          category: {
            type: "string",
            enum: ["fuel_station", "coffee_shop", "restaurant", "parking"],
          },
        },
        required: ["placeId", "category"],
        additionalProperties: false,
      },
    },
  },
  {
    type: "function",
    function: {
      name: "compute_route",
      description:
        "Calculate a route between verified coordinates, including any intermediate stops. Use verified coordinates returned by geocoding or Places search, or the supplied current location.",
      parameters: computeRouteJsonSchema,
    },
  },
] as const;

export type NavigationToolName =
  | "geocode_place"
  | "search_nearby_places"
  | "estimate_stop_duration"
  | "compute_route";

const durationMinutes: Record<string, number> = {
  fuel_station: 10,
  coffee_shop: 15,
  restaurant: 45,
  parking: 5,
};

export async function executeNavigationTool(
  name: string,
  rawArguments: unknown,
  context: NavigationToolContext,
   signal?: AbortSignal
): Promise<unknown> {

  ensurePlanningActive(signal);

  switch (name) {

    case "geocode_place": {

      const args = geocodeArgumentsSchema.parse(rawArguments);

      const candidates = await geocodeAddress(
        args.address,
        signal
      );

      ensurePlanningActive(signal);

      const verified = candidates.map((candidate) => {

        const place: VerifiedPlace = {
          placeId: candidate.placeId,
          name: candidate.formattedAddress,
          address: candidate.formattedAddress,
          latitude: candidate.latitude,
          longitude: candidate.longitude,
          category: null,
        };

        context.verifiedPlaces.set(place.placeId, place);

        return place;
      });

      // NEW: Store verified candidates by their search address.

      ensurePlanningActive(signal);

      context.geocodeCandidates.set(
        args.address,
        verified
      );

      return {
        source: "GOOGLE_GEOCODING",
        candidates: verified,
      };
  }

    case "search_nearby_places": {

      const args = nearbyPlaceSchema.parse(rawArguments);

      assertStopCategoryAllowed(
        context.intent,
        args.category
      );

      const result = await findNearbyPlaces(
        args,
        signal
      );

      ensurePlanningActive(signal);

      const verified = result.places.map((place) => {

        const candidate: VerifiedPlace = {
          placeId: place.placeId,
          name: place.name,
          address: place.address,
          latitude: place.latitude,
          longitude: place.longitude,
          category: args.category,
        };

        context.verifiedPlaces.set(
          candidate.placeId,
          candidate
        );

        return candidate;
      });

      // NEW: Generate a key for this specific nearby search.

      ensurePlanningActive(signal);

      const searchKey = createNearbySearchKey(
        args.latitude,
        args.longitude,
        args.category
      );

      // NEW: Associate verified candidates with the search.

      context.nearbyCandidates.set(
        searchKey,
        verified
      );

      return {
        source: "GOOGLE_PLACES",
        category: result.category,
        resultCount: verified.length,
        places: verified,
      };
 }

    case "estimate_stop_duration": {

      const args = stopDurationArgumentsSchema.parse(rawArguments);

      assertStopCategoryAllowed(
        context.intent,
        args.category
      );

      const place = context.verifiedPlaces.get(args.placeId);

      if (!place) {
        throw new Error(
          "Stop must be a verified place. " +
          "The supplied placeId was not returned by a previous tool call. " +
          "Use an existing placeId or search for the requested category."
        );
      }

      if (place.category !== args.category) {
        throw new Error(
          "Stop must be a verified place of the requested category. " +
          `Registered category: ${place.category ?? "none"}. ` +
          `Requested category: ${args.category}. ` +
          "Use the correct placeId and registered category."
        );
      }

      const minutes = durationMinutes[args.category];

      context.stopDurations.set(args.placeId, minutes);

      return {
        placeId: args.placeId,
        category: args.category,
        estimatedDurationMinutes: minutes,
        estimationMethod: "APPLICATION_DEFAULT",
      };
    }

    case "compute_route": {
      const args = computeRouteSchema.parse(rawArguments);

      assertRouteStopCount(
        context.intent,
        args.intermediates.length
      );

      assertTravelModeAllowed(
        context.intent,
        args.travelMode
      );
      const routeCoordinates = [
        args.origin,
        ...args.intermediates,
        args.destination,
      ];

      for (const point of routeCoordinates) {
        const match = [...context.verifiedPlaces.values()].some(
          (place) =>
            Math.abs(place.latitude - point.latitude) < 0.000001 &&
            Math.abs(place.longitude - point.longitude) < 0.000001
        );

        if (!match) {
          throw new Error(
            "Route coordinates must originate from verified locations."
          );
        }
      }

      const result = await computeRoute(args, signal);
      ensurePlanningActive(signal)

      context.latestRoutes = result.routes;
      context.latestRouteRequest = args;

      return {
        source: "GOOGLE_ROUTES",
        routeCount: result.routeCount,
        routes: result.routes,
      };
    }

    default:
      throw new Error("Tool is not permitted.");
  }
}