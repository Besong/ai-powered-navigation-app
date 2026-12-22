function readPositiveInteger(
  name: string,
  defaultValue: number
): number {
  const rawValue = process.env[name];

  if (rawValue === undefined) {
    return defaultValue;
  }

  const value = Number(rawValue);

  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(
      `Invalid navigation configuration: ${name}`
    );
  }

  return value;
}

export const navigationConfig = {
  offRouteThresholdMeters: readPositiveInteger(
    "NAVIGATION_OFF_ROUTE_THRESHOLD_METERS",
    50
  ),

  maxGpsAccuracyMeters: readPositiveInteger(
    "NAVIGATION_MAX_GPS_ACCURACY_METERS",
    30
  ),

  consecutiveOffRouteCount: readPositiveInteger(
    "NAVIGATION_OFF_ROUTE_CONSECUTIVE_COUNT",
    3
  ),

  maxLocationAgeSeconds: readPositiveInteger(
    "NAVIGATION_MAX_LOCATION_AGE_SECONDS",
    60
  ),

  maxFutureLocationSeconds: readPositiveInteger(
    "NAVIGATION_MAX_FUTURE_LOCATION_SECONDS",
    10
  ),

  maxLocationGapSeconds: readPositiveInteger(
    "NAVIGATION_MAX_LOCATION_GAP_SECONDS",
    20
  ),

  recalculationCooldownSeconds: readPositiveInteger(
  "NAVIGATION_RECALCULATION_COOLDOWN_SECONDS",
  30
),

recalculationMaxGpsAgeSeconds: readPositiveInteger(
  "NAVIGATION_RECALCULATION_MAX_GPS_AGE_SECONDS",
  30
),
};