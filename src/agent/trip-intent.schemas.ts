import { z } from "zod";

export const stopCategorySchema = z.enum([
  "fuel_station",
  "coffee_shop",
  "restaurant",
  "parking",
]);

export const requestedStopSchema = z.object({
  category: stopCategorySchema,

  query: z.string()
    .trim()
    .min(1)
    .max(200)
    .nullable(),

  preferences: z.array(
    z.string().trim().min(1).max(200)
  ).max(5),
}).strict();

export const tripIntentSchema = z.object({
  status: z.enum([
    "READY",
    "NEEDS_CLARIFICATION",
  ]),

  destination: z.string()
    .trim()
    .min(1)
    .max(300)
    .nullable(),

  origin: z.string()
    .trim()
    .min(1)
    .max(300)
    .nullable(),

  travelMode: z.enum([
    "DRIVE",
    "WALK",
    "BICYCLE",
    "TRANSIT",
    "TWO_WHEELER",
  ]),

  directJourney: z.boolean(),

  requestedStops: z.array(
    requestedStopSchema
  ).max(10),

  arrivalTimeExpression: z.string()
    .trim()
    .min(1)
    .max(200)
    .nullable(),

  clarificationQuestion: z.string()
    .trim()
    .min(1)
    .max(500)
    .nullable(),

}).strict().superRefine((intent, ctx) => {

  if (
    intent.status === "READY" &&
    !intent.destination
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["destination"],
      message: "A ready intent requires a destination.",
    });
  }

  if (
    intent.directJourney &&
    intent.requestedStops.length > 0
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["requestedStops"],
      message:
        "A direct journey cannot contain intermediate stops.",
    });
  }

  if (
    intent.status === "NEEDS_CLARIFICATION" &&
    !intent.clarificationQuestion
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["clarificationQuestion"],
      message: "A clarification question is required.",
    });
  }

  if (
    intent.status === "READY" &&
    intent.clarificationQuestion !== null
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["clarificationQuestion"],
      message:
        "A ready intent cannot contain a clarification question.",
    });
  }
});

export type StopCategory =
  z.infer<typeof stopCategorySchema>;

export type RequestedStop =
  z.infer<typeof requestedStopSchema>;

export type TripIntent =
  z.infer<typeof tripIntentSchema>;