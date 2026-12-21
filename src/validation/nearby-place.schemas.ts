import { z } from "zod";

export const nearbyPlaceSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),

  category: z.enum([
    "fuel_station",
    "coffee_shop",
    "restaurant",
    "parking",
  ]),

  radiusMeters: z.number().positive().max(50000).default(3000),

  maxResults: z.number().int().min(1).max(20).default(10),

  rankPreference: z.enum(["DISTANCE", "POPULARITY"]).default("DISTANCE"),
});

export type NearbyPlaceRequest = z.infer<typeof nearbyPlaceSchema>;