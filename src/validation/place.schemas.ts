import { z } from "zod";

// Prevent empty, excessively long or malformed address inputs from reaching Google
export const geocodePlaceSchema = z.object({
  address: z.string().trim().min(3).max(500),
});