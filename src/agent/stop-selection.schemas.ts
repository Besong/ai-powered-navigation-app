import { z } from "zod";

export const stopSelectionSchema = z.object({
  selections: z.array(
    z.object({
      stopIndex: z.number().int().min(0).max(9),

      placeId: z.string()
        .trim()
        .min(1)
        .max(500),
    }).strict()
  ).max(10),
}).strict();

export type StopSelection =
  z.infer<typeof stopSelectionSchema>;