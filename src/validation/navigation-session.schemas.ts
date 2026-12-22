/**
 * Prevent malformed identifiers from reaching the database
 */
import { z } from "zod";

export const startNavigationParamsSchema = z.object({
  tripId: z.string().uuid(),
}).strict();

export const navigationSessionParamsSchema = z.object({
  sessionId: z.string().uuid(),
}).strict();

export type StartNavigationParams = z.infer<
  typeof startNavigationParamsSchema
>;

export type NavigationSessionParams = z.infer<
  typeof navigationSessionParamsSchema
>;