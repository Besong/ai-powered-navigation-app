/**
 * 
 *  - Origin and destination require coordinates, not arbitrary URLs or unverified addresses.
    - Intermediate stops have a maximum of 10 for this application, although Google supports up to 25.
    - Alternative routes are restricted to journeys without intermediate stops.
    - Traffic preferences are restricted to supported driving modes.
    - We do not allow callers to control Google's endpoint or field mask.
 */


import { z } from "zod";

const coordinateSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

const waypointSchema = z.object({
  name: z.string().trim().min(1).max(200),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export const computeRouteSchema = z.object({
  origin: coordinateSchema,

  destination: coordinateSchema,

  intermediates: z.array(waypointSchema).max(10).default([]),

  travelMode: z.enum([
    "DRIVE",
    "WALK",
    "BICYCLE",
    "TRANSIT",
    "TWO_WHEELER",
  ]).default("DRIVE"),

  routingPreference: z.enum([
    "TRAFFIC_UNAWARE",
    "TRAFFIC_AWARE",
    "TRAFFIC_AWARE_OPTIMAL",
  ]).optional(),

  departureTime: z.string().datetime({ offset: true }).optional(),

  computeAlternativeRoutes: z.boolean().default(false),
}).superRefine((data, ctx) => {
  if (
    data.routingPreference &&
    !["DRIVE", "TWO_WHEELER"].includes(data.travelMode)
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["routingPreference"],
      message: "Routing preference is only supported for DRIVE and TWO_WHEELER.",
    });
  }

  if (
    data.computeAlternativeRoutes &&
    data.intermediates.length > 0
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["computeAlternativeRoutes"],
      message: "Alternative routes cannot be requested with intermediate waypoints.",
    });
  }

  if (
    data.travelMode === "BICYCLE" &&
    data.routingPreference === "TRAFFIC_AWARE_OPTIMAL"
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["routingPreference"],
      message: "TRAFFIC_AWARE_OPTIMAL is not supported for bicycle routes.",
    });
  }
});

export type ComputeRouteRequest = z.infer<typeof computeRouteSchema>;