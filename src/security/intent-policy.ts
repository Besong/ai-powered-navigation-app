import type {
  TripIntent,
  StopCategory,
} from "../agent/trip-intent.schemas.js";

export class IntentPolicyError extends Error {
  readonly code = "INTENT_POLICY_VIOLATION";

  constructor(message: string) {
    super(message);
    this.name = "IntentPolicyError";
  }
}

interface SelectedStop {
  placeId: string;
  category: string | null;
}

export function assertStopCategoryAllowed(
  intent: TripIntent,
  category: StopCategory
): void {

  if (intent.directJourney) {
    throw new IntentPolicyError(
      "Intermediate stops are not permitted for a direct journey."
    );
  }

  const allowed = intent.requestedStops.some(
    (stop) => stop.category === category
  );

  if (!allowed) {
    throw new IntentPolicyError(
      "The requested stop category is not permitted by the navigation intent."
    );
  }
}

export function assertRouteStopCount(
  intent: TripIntent,
  intermediateCount: number
): void {

  if (
    intermediateCount !==
    intent.requestedStops.length
  ) {
    throw new IntentPolicyError(
      "The route does not contain the required number of intermediate stops."
    );
  }
}

export function assertTravelModeAllowed(
  intent: TripIntent,
  travelMode: string
): void {

  if (intent.travelMode !== travelMode) {
    throw new IntentPolicyError(
      "The route travel mode does not match the navigation intent."
    );
  }
}

export function assertSelectedStopsMatchIntent(
  intent: TripIntent,
  selectedStops: SelectedStop[]
): void {

  assertRouteStopCount(
    intent,
    selectedStops.length
  );

  const selectedPlaceIds = new Set<string>();

  for (
    let index = 0;
    index < intent.requestedStops.length;
    index++
  ) {
    const requestedStop =
      intent.requestedStops[index];

    const selectedStop =
      selectedStops[index];

    if (
      !requestedStop ||
      !selectedStop ||
      selectedStop.category !==
        requestedStop.category
    ) {
      throw new IntentPolicyError(
        "Selected stops do not match the requested stop categories or order."
      );
    }

    if (
      selectedPlaceIds.has(selectedStop.placeId)
    ) {
      throw new IntentPolicyError(
        "Duplicate intermediate stops are not permitted."
      );
    }

    selectedPlaceIds.add(selectedStop.placeId);
  }
}