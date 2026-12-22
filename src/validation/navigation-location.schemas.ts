import { z } from "zod";

export const navigationLocationSchema =
  z.object({
    latitude: z.number()
      .finite()
      .min(-90)
      .max(90),

    longitude: z.number()
      .finite()
      .min(-180)
      .max(180),

    accuracyMeters: z.number()
      .finite()
      .min(0)
      .max(100000),

    timestamp: z.string()
      .datetime({
        offset: true,
      }),
  }).strict();

export type NavigationLocationRequest =
  z.infer<typeof navigationLocationSchema>;