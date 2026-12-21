import { z } from "zod";

// Shared identifiers
const uuidSchema = z.string().uuid();

export const tripIdParamsSchema = z.object({
  tripId: uuidSchema,
});

export const waypointIdParamsSchema = z.object({
  waypointId: uuidSchema,
});

export const routeIdParamsSchema = z.object({
  tripId: uuidSchema,
  routeId: uuidSchema,
});

// Trip requests
export const createTripSchema = z.object({
  destination: z.string().trim().min(1).max(500),
  arrivalDeadline: z
    .string()
    .datetime({ offset: true })
    .optional(),
});

export const updateTripStatusSchema = z.object({
  status: z.enum(["PLANNED", "ACTIVE", "COMPLETED", "CANCELLED"]),
});

// Waypoint requests
export const createWaypointSchema = z.object({
  type: z.enum(["START", "STOP", "DESTINATION"]),
  name: z.string().trim().min(1).max(200),
  address: z.string().trim().max(500).optional(),
  placeId: z.string().trim().max(300).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  sequence: z.number().int().min(0),
  notes: z.string().trim().max(1000).optional(),
});

export const updateWaypointSchema = createWaypointSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one waypoint field must be provided.",
  });

// Route requests
export const createRouteSchema = z.object({
  encodedPolyline: z.string().max(100000).optional(),
  distanceMeters: z.number().int().positive(),
  durationSeconds: z.number().int().positive(),
  trafficDurationSeconds: z.number().int().positive().optional(),
  provider: z.string().trim().min(1).max(100),
});