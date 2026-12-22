import {
  navigationConfig,
} from "../config/navigation.config.js";

interface RecalculationPolicyInput {
  trigger: "AUTOMATIC" | "MANUAL";

  offRouteCount: number;

  lastLocationAt: Date | null;

  lastRecalculationAttemptAt: Date | null;

  currentLatitude: number | null;

  currentLongitude: number | null;

  currentAccuracyMeters: number | null;
}

export function evaluateRecalculationPolicy(
  input: RecalculationPolicyInput
) {

  const now = Date.now();

  // 1. Require a reliable GPS location.
  if (
    input.currentLatitude === null ||
    input.currentLongitude === null ||
    input.lastLocationAt === null ||
    input.currentAccuracyMeters === null
  ) {
    return {
      allowed: false as const,
      reason: "LOCATION_NOT_AVAILABLE" as const,
      retryAfterSeconds: null,
    };
  }

  if (
    input.currentAccuracyMeters >
    navigationConfig.maxGpsAccuracyMeters
  ) {
    return {
      allowed: false as const,
      reason: "LOW_GPS_ACCURACY" as const,
      retryAfterSeconds: null,
    };
  }

  // 2. Require a recent GPS location.
  const locationAgeSeconds =
    (now - input.lastLocationAt.getTime()) / 1000;

  if (
    locationAgeSeconds >
    navigationConfig.recalculationMaxGpsAgeSeconds
  ) {
    return {
      allowed: false as const,
      reason: "STALE_GPS_LOCATION" as const,
      retryAfterSeconds: null,
    };
  }

  // 3. Automatic recalculation requires
  // sustained route deviation.
  if (
    input.trigger === "AUTOMATIC" &&
    input.offRouteCount <
      navigationConfig.consecutiveOffRouteCount
  ) {
    return {
      allowed: false as const,
      reason: "INSUFFICIENT_ROUTE_DEVIATION" as const,
      retryAfterSeconds: null,
    };
  }

  // 4. Enforce cooldown between attempts.
  if (input.lastRecalculationAttemptAt) {

    const elapsedSeconds =
      (
        now -
        input.lastRecalculationAttemptAt.getTime()
      ) / 1000;

    const remainingCooldownSeconds =
      navigationConfig.recalculationCooldownSeconds -
      elapsedSeconds;

    if (remainingCooldownSeconds > 0) {
      return {
        allowed: false as const,
        reason: "RECALCULATION_COOLDOWN" as const,

        retryAfterSeconds: Math.ceil(
          remainingCooldownSeconds
        ),
      };
    }
  }

  return {
    allowed: true as const,
    reason: null,
    retryAfterSeconds: null,
  };
}