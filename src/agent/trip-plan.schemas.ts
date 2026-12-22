import { z } from "zod";

export const planTripRequestSchema = z.object({
  request: z.string().trim().min(5).max(4000),

  currentLocation: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }).optional(),

  arrivalDeadline: z.string().datetime({ offset: true }).optional(),
}).strict();

export const agentPlanSelectionSchema = z.object({
  status: z.enum(["READY", "NEEDS_CLARIFICATION"]),
  message: z.string().min(1).max(1000),

  clarificationQuestion: z.string().max(500).nullable(),

  originPlaceId: z.string().nullable(),
  destinationPlaceId: z.string().nullable(),

  stopPlaceIds: z.array(z.string()).max(10),

  selectedRouteIndex: z.number().int().min(0).nullable(),
}).strict();

export type PlanTripRequest = z.infer<typeof planTripRequestSchema>;
export type AgentPlanSelection = z.infer<
  typeof agentPlanSelectionSchema
>;