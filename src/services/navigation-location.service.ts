import {
  NavigationSessionStatus,
  TripStatus,
  WaypointType,
} from "../../generated/prisma/client.js";

import {
  navigationConfig,
} from "../config/navigation.config.js";

import {
  navigationSessionRepository,
} from "../database/repositories/navigation-session.repository.js";

import {
  navigationLocationRepository,
} from "../database/repositories/navigation-location.repository.js";

import {
  NavigationSessionError,
} from "./navigation-session.errors.js";

import {
  decodeRoutePolyline,
  analyzeRoutePosition,
} from "./route-geometry.service.js";

import {
  detectOffRoute,
} from "./off-route-detection.service.js";

import type {
  NavigationLocationRequest,
} from "../validation/navigation-location.schemas.js";

import {
  recalculateNavigationRoute,
} from "./route-recalculation.service.js";
export async function updateNavigationLocation(
  userId: string,
  sessionId: string,
  request: NavigationLocationRequest
) {
  // 1. Retrieve the authorized navigation session.
  const session =
    await navigationSessionRepository.findById(
      sessionId,
      userId
    );

  if (!session) {
    throw new NavigationSessionError(
      "SESSION_NOT_FOUND",
      404,
      "The navigation session was not found."
    );
  }

  // 2. Ensure navigation is active.
  if (
    session.status !==
      NavigationSessionStatus.ACTIVE ||
    session.trip.status !==
      TripStatus.ACTIVE
  ) {
    throw new NavigationSessionError(
      "INVALID_SESSION_STATUS",
      409,
      "Location updates require an active navigation session."
    );
  }

  // 3. Validate timestamp freshness.
  const recordedAt = new Date(
    request.timestamp
  );

  const now = Date.now();

  const ageSeconds =
    (now - recordedAt.getTime()) / 1000;

  if (
    ageSeconds >
    navigationConfig.maxLocationAgeSeconds
  ) {
    throw new NavigationSessionError(
      "STALE_LOCATION",
      400,
      "The submitted GPS location is too old."
    );
  }

  if (
    ageSeconds <
    -navigationConfig.maxFutureLocationSeconds
  ) {
    throw new NavigationSessionError(
      "INVALID_LOCATION_TIMESTAMP",
      400,
      "The GPS timestamp is too far in the future."
    );
  }

  if (
    recordedAt.getTime() <
    session.startedAt.getTime()
  ) {
    throw new NavigationSessionError(
      "STALE_LOCATION",
      400,
      "The location predates the navigation session."
    );
  }

  if (
    session.lastLocationAt &&
    recordedAt.getTime() <=
      session.lastLocationAt.getTime()
  ) {
    throw new NavigationSessionError(
      "OUT_OF_ORDER_LOCATION",
      409,
      "The location is not newer than the last accepted GPS reading."
    );
  }

  // 4. Ignore inaccurate GPS readings.
  if (
    request.accuracyMeters >
    navigationConfig.maxGpsAccuracyMeters
  ) {
    return {
      locationAccepted: false,

      reason: "LOW_GPS_ACCURACY",

      message:
        "GPS accuracy is insufficient for reliable navigation.",

      requiresRecalculation: false,

      session,
    };
  }

  // 5. Retrieve the selected route.
  const selectedRoute =
    session.trip.routes[0];

  if (
    session.trip.routes.length !== 1 ||
    !selectedRoute ||
    !selectedRoute.encodedPolyline
  ) {
    throw new NavigationSessionError(
      "ROUTE_NOT_AVAILABLE",
      409,
      "The navigation session has no usable selected route."
    );
  }

  // 6. Decode the route geometry.
  const routeCoordinates =
    decodeRoutePolyline(
      selectedRoute.encodedPolyline
    );

  // 7. Calculate the user's position on the route.
  const routePosition =
    analyzeRoutePosition(
      {
        latitude: request.latitude,
        longitude: request.longitude,
      },

      routeCoordinates,

      session.routeProgressMeters
    );

  // 8. Determine whether the user is off-route.
  const deviation = detectOffRoute({
    distanceFromRouteMeters:
      routePosition.distanceFromRouteMeters,

    accuracyMeters:
      request.accuracyMeters,

    previousOffRouteCount:
      session.offRouteCount,

    previousLocationAt:
      session.lastLocationAt,

    currentLocationAt:
      recordedAt,
  });

  // 9. Estimate route progress.
  // Do not advance progress using off-route readings.
  const routeProgressMeters =
    deviation.isOffRoute
      ? session.routeProgressMeters
      : Math.max(
          session.routeProgressMeters,
          routePosition.projectedProgressMeters
        );

  const progressRatio = Math.max(
    0,
    Math.min(
      1,
      routeProgressMeters /
        routePosition.totalGeometryLengthMeters
    )
  );

  const remainingRatio =
    1 - progressRatio;

  // 10. Estimate remaining travel distance.
  const remainingDistanceMeters =
    Math.round(
      selectedRoute.distanceMeters *
      remainingRatio
    );

  const originalTravelDurationSeconds =
    selectedRoute.trafficDurationSeconds ??
    selectedRoute.durationSeconds;

  const remainingTravelDurationSeconds =
    Math.round(
      originalTravelDurationSeconds *
      remainingRatio
    );

  // Include only outstanding intermediate stops.
  const remainingStopDurationSeconds =
    session.trip.waypoints
      .filter(
        (waypoint) =>
          waypoint.type === WaypointType.STOP &&
          waypoint.sequence >=
            session.currentWaypointSequence
      )
      .reduce(
        (total, waypoint) =>
          total +
          waypoint.estimatedDurationMinutes * 60,
        0
      );

  const remainingDurationSeconds =
    remainingTravelDurationSeconds +
    remainingStopDurationSeconds;

  // 11. Persist the location and navigation state.
  const updatedSession =
    await navigationLocationRepository.persistLocation({
      sessionId,
      userId,

      tripId: session.tripId,

      expectedUpdatedAt:
        session.updatedAt,

      expectedRouteId:
        selectedRoute.id,

      latitude:
        request.latitude,

      longitude:
        request.longitude,

      accuracyMeters:
        request.accuracyMeters,

      recordedAt,

      distanceFromRouteMeters:
        routePosition.distanceFromRouteMeters,

      isOffRoute:
        deviation.isOffRoute,

      offRouteCount:
        deviation.offRouteCount,

      routeProgressMeters,

      remainingDistanceMeters,

      remainingDurationSeconds,
    });

    // Automatically recalculate the route after
// sustained deviation has been detected.
if (deviation.requiresRecalculation) {

  try {

    const recalculation =
      await recalculateNavigationRoute(
        userId,
        sessionId,
        "AUTOMATIC"
      );

    if (recalculation.recalculated) {

      return {
        locationAccepted: true,

        navigationStatus:
          "ROUTE_RECALCULATED",

        isOffRoute: null,

        distanceFromRouteMeters: null,

        effectiveDeviationMeters: null,

        offRouteCount: 0,

        requiresRecalculation: false,

        progressPercentage: 0,

        remainingDistanceMeters:
          recalculation.remainingDistanceMeters,

        remainingTravelDurationSeconds:
          recalculation.remainingTravelDurationSeconds,

        remainingStopDurationSeconds:
          recalculation.remainingStopDurationSeconds,

        remainingDurationSeconds:
          recalculation.remainingDurationSeconds,

        estimatedArrivalAt:
          recalculation.estimatedArrivalAt,

        deadlineAssessment:
          recalculation.deadlineAssessment,

        session:
          recalculation.session,

        recalculation,
      };
    }

    // Refresh the session because the recalculation
    // attempt may have changed its attempt timestamp.
    const latestSession =
      await navigationSessionRepository.findById(
        sessionId,
        userId
      );

    return {
      locationAccepted: true,

      navigationStatus:
        latestSession?.status !==
          NavigationSessionStatus.ACTIVE
          ? "SESSION_STATE_CHANGED"
          : "RECALCULATION_REQUIRED",

      isOffRoute:
        deviation.isOffRoute,

      distanceFromRouteMeters:
        Math.round(
          routePosition.distanceFromRouteMeters
        ),

      effectiveDeviationMeters:
        Math.round(
          deviation.effectiveDeviationMeters
        ),

      offRouteCount:
        latestSession?.offRouteCount ??
        deviation.offRouteCount,

      requiresRecalculation:
        latestSession?.status ===
          NavigationSessionStatus.ACTIVE &&
        latestSession.offRouteCount >=
          navigationConfig.consecutiveOffRouteCount,

      progressPercentage:
        Math.round(progressRatio * 10000) / 100,

      remainingDistanceMeters:
        latestSession?.remainingDistanceMeters ??
        remainingDistanceMeters,

      remainingTravelDurationSeconds,

      remainingStopDurationSeconds,

      remainingDurationSeconds:
        latestSession?.remainingDurationSeconds ??
        remainingDurationSeconds,

      estimatedArrivalAt: new Date(
        Date.now() +
        (
          latestSession?.remainingDurationSeconds ??
          remainingDurationSeconds
        ) * 1000
      ).toISOString(),

      session:
        latestSession ?? updatedSession,

      recalculation,
    };

  } catch (error) {

    // The GPS update has already been committed.
    // Do not report it as unsuccessful merely
    // because recalculation could not proceed.
    console.error(
      "[Automatic Recalculation Error]",
      {
        sessionId,

        errorType:
          error instanceof Error
            ? error.name
            : "UnknownError",
      }
    );

    const latestSession =
      await navigationSessionRepository.findById(
        sessionId,
        userId
      );

    return {
      locationAccepted: true,

      navigationStatus:
        "RECALCULATION_UNAVAILABLE",

      requiresRecalculation:
        latestSession?.status ===
          NavigationSessionStatus.ACTIVE &&
        latestSession.offRouteCount >=
          navigationConfig.consecutiveOffRouteCount,

      session:
        latestSession ?? updatedSession,

      recalculation: {
        recalculated: false,
        status: "FAILED",
        reason: "RECALCULATION_UNAVAILABLE",
      },
    };
  }
}

  // 12. Calculate the estimated arrival time.
  const estimatedArrivalAt = new Date(
    Date.now() +
    remainingDurationSeconds * 1000
  );

  console.log("[Navigation Location Updated]", {
    sessionId,

    isOffRoute:
      deviation.isOffRoute,

    offRouteCount:
      deviation.offRouteCount,

    requiresRecalculation:
      deviation.requiresRecalculation,
  });

  return {
    locationAccepted: true,

    navigationStatus:
      deviation.requiresRecalculation
        ? "RECALCULATION_REQUIRED"
        : deviation.isOffRoute
          ? "OFF_ROUTE"
          : "ON_ROUTE",

    isOffRoute:
      deviation.isOffRoute,

    distanceFromRouteMeters:
      Math.round(
        routePosition.distanceFromRouteMeters
      ),

    effectiveDeviationMeters:
      Math.round(
        deviation.effectiveDeviationMeters
      ),

    offRouteCount:
      deviation.offRouteCount,

    requiresRecalculation:
      deviation.requiresRecalculation,

    progressPercentage:
      Math.round(progressRatio * 10000) / 100,

    remainingDistanceMeters,

    remainingTravelDurationSeconds,

    remainingStopDurationSeconds,

    remainingDurationSeconds,

    estimatedArrivalAt:
      estimatedArrivalAt.toISOString(),

    session: updatedSession,
  };
}