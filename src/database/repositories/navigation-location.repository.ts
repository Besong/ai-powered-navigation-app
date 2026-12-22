import {
  prisma,
} from "../prisma.js";

import {
  NavigationSessionStatus,
  TripStatus,
} from "../../../generated/prisma/client.js";

import {
  NavigationSessionError,
} from "../../services/navigation-session.errors.js";

interface PersistLocationInput {
  sessionId: string;
  userId: string;
  tripId: string;

  expectedUpdatedAt: Date;
  expectedRouteId: string;

  latitude: number;
  longitude: number;
  accuracyMeters: number;
  recordedAt: Date;

  distanceFromRouteMeters: number;
  isOffRoute: boolean;
  offRouteCount: number;

  routeProgressMeters: number;
  remainingDistanceMeters: number;
  remainingDurationSeconds: number;
}

export const navigationLocationRepository = {

  persistLocation: async (
    input: PersistLocationInput
  ) => {

    return prisma.$transaction(async (tx) => {

      const updatedSession =
        await tx.navigationSession.updateMany({
          where: {
            id: input.sessionId,

            tripId: input.tripId,

            status:
              NavigationSessionStatus.ACTIVE,

            updatedAt:
              input.expectedUpdatedAt,

            OR: [
              {
                lastLocationAt: null,
              },
              {
                lastLocationAt: {
                  lt: input.recordedAt,
                },
              },
            ],

            trip: {
              userId: input.userId,

              status: TripStatus.ACTIVE,

              routes: {
                some: {
                  id: input.expectedRouteId,
                  isSelected: true,
                },
              },
            },
          },

          data: {
            currentLatitude:
              input.latitude,

            currentLongitude:
              input.longitude,

            currentAccuracyMeters:
              input.accuracyMeters,

            lastLocationAt:
              input.recordedAt,

            distanceFromRouteMeters:
              input.distanceFromRouteMeters,

            offRouteCount:
              input.offRouteCount,

            routeProgressMeters:
              input.routeProgressMeters,

            remainingDistanceMeters:
              input.remainingDistanceMeters,

            remainingDurationSeconds:
              input.remainingDurationSeconds,
          },
        });

      if (updatedSession.count !== 1) {
        throw new NavigationSessionError(
          "SESSION_STATE_CHANGED",
          409,
          "Navigation state changed before the location could be saved."
        );
      }

      // Store the accepted GPS reading.
      await tx.locationHistory.create({
        data: {
          userId: input.userId,
          tripId: input.tripId,

          latitude: input.latitude,
          longitude: input.longitude,

          accuracyMeters:
            input.accuracyMeters,

          recordedAt:
            input.recordedAt,

          distanceFromRoute:
            input.distanceFromRouteMeters,

          isOffRoute:
            input.isOffRoute,
        },
      });

      return tx.navigationSession.findUniqueOrThrow({
        where: {
          id: input.sessionId,
        },
      });
    });
  },
};