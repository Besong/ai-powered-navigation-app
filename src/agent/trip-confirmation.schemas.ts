import { z } from "zod";

export const confirmTripRequestSchema = z.object({
  planId: z.string().uuid(),
  confirmed: z.literal(true),
}).strict();

export type ConfirmTripRequest = z.infer<
  typeof confirmTripRequestSchema
>;