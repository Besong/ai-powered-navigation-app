/**
 *  - Reserve a recalculation attempt and enforce the cooldown.
 *   - Atomically replace the selected route and update the navigation session.
 */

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

interface ReserveRecalculationInput {
  sessionId: string;
  userId: string;
  expectedUpdatedAt: Date;
  expectedRouteId: string;
  cooldownSeconds: number;
}

interface ReplaceRouteInput {
  sessionId: string;
  userId: string;
  tripId: string;

  expectedUpdatedAt: Date;
  expectedRouteId: string;

  encodedPolyline: string;
  distanceMeters: number;
  durationSeconds: number;
  trafficDurationSeconds: number | null;
  provider: string;

  remainingDurationSeconds: number;
}

export const routeRecalculationRepository = {

  reserveAttempt: async (
    input: ReserveRecalculationInput
  ) => {

    const attemptedAt = new Date();

    const cooldownBoundary = new Date(
      attemptedAt.getTime() -
      input.cooldownSeconds * 1000
    );

    return prisma.$transaction(async (tx) => {

      const updated =
        await tx.navigationSession.updateMany({
          where: {
            id: input.sessionId,

            status:
              NavigationSessionStatus.ACTIVE,

            updatedAt:
              input.expectedUpdatedAt,

            OR: [
              {
                lastRecalculationAttemptAt: null,
              },
              {
                lastRecalculationAttemptAt: {
                  lte: cooldownBoundary,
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
            lastRecalculationAttemptAt:
              attemptedAt,
          },
        });

      if (updated.count !== 1) {
        return null;
      }

      return tx.navigationSession.findUniqueOrThrow({
        where: {
          id: input.sessionId,
        },
      });
    });
  },

  replaceSelectedRoute: async (
    input: ReplaceRouteInput
  ) => {

    return prisma.$transaction(async (tx) => {

      // Verify the session has not changed while
      // the external route request was running.
      const updatedSession =
        await tx.navigationSession.updateMany({
          where: {
            id: input.sessionId,

            tripId: input.tripId,

            status:
              NavigationSessionStatus.ACTIVE,

            updatedAt:
              input.expectedUpdatedAt,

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
            routeProgressMeters: 0,

            remainingDistanceMeters:
              input.distanceMeters,

            remainingDurationSeconds:
              input.remainingDurationSeconds,

            offRouteCount: 0,

            // Await the next GPS reading to measure
            // deviation against the replacement route.
            distanceFromRouteMeters: null,

            recalculationCount: {
              increment: 1,
            },

            lastRecalculationAt: new Date(),
          },
        });

      if (updatedSession.count !== 1) {
        throw new NavigationSessionError(
          "SESSION_STATE_CHANGED",
          409,
          "Navigation state changed during route recalculation."
        );
      }

      // Preserve the old route but deselect it.
      const deselectedRoutes =
        await tx.route.updateMany({
          where: {
            tripId: input.tripId,
            isSelected: true,
          },

          data: {
            isSelected: false,
          },
        });

      if (deselectedRoutes.count !== 1) {
        throw new NavigationSessionError(
          "INVALID_SELECTED_ROUTE",
          409,
          "The trip does not have exactly one selected route."
        );
      }

      // Create the replacement route.
      const replacementRoute =
        await tx.route.create({
          data: {
            tripId: input.tripId,

            encodedPolyline:
              input.encodedPolyline,

            distanceMeters:
              input.distanceMeters,

            durationSeconds:
              input.durationSeconds,

            trafficDurationSeconds:
              input.trafficDurationSeconds,

            provider:
              input.provider,

            isSelected: true,
          },
        });

      const session =
        await tx.navigationSession.findUniqueOrThrow({
          where: {
            id: input.sessionId,
          },
        });

      return {
        session,
        route: replacementRoute,
      };
    });
  },
};