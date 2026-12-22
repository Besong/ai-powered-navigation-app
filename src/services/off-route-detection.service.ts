import {
  navigationConfig,
} from "../config/navigation.config.js";

interface OffRouteDetectionInput {
  distanceFromRouteMeters: number;
  accuracyMeters: number;
  previousOffRouteCount: number;
  previousLocationAt: Date | null;
  currentLocationAt: Date;
}

export function detectOffRoute(
  input: OffRouteDetectionInput
) {
  const {
    distanceFromRouteMeters,
    accuracyMeters,
    previousOffRouteCount,
    previousLocationAt,
    currentLocationAt,
  } = input;

  const effectiveDeviationMeters =
    Math.max(
      0,
      distanceFromRouteMeters -
        accuracyMeters
    );

  const isOffRoute =
    effectiveDeviationMeters >
    navigationConfig.offRouteThresholdMeters;

  const locationGapSeconds =
    previousLocationAt
      ? (
          currentLocationAt.getTime() -
          previousLocationAt.getTime()
        ) / 1000
      : Infinity;

  const continuousReading =
    locationGapSeconds <=
    navigationConfig.maxLocationGapSeconds;

  const offRouteCount = isOffRoute
    ? continuousReading
      ? Math.min(
          previousOffRouteCount + 1,
          navigationConfig.consecutiveOffRouteCount
        )
      : 1
    : 0;

  const requiresRecalculation =
    offRouteCount >=
    navigationConfig.consecutiveOffRouteCount;

  return {
    isOffRoute,
    offRouteCount,
    requiresRecalculation,
    effectiveDeviationMeters,
  };
}