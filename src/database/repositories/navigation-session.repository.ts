/**
 * Handle session creaetion, retrieval, and transactional state changes
 */

import { prisma } from "../prisma.js";

import {
  NavigationSessionStatus,
  TripStatus,
  WaypointType,
} from "../../../generated/prisma/client.js";

import {
  NavigationSessionError,
} from "../../services/navigation-session.errors.js";

const sessionInclude = {
  trip: {
    include: {
      waypoints: {
        orderBy: {
          sequence: "asc" as const,
        },
      },
      routes: {
        where: {
          isSelected: true,
        },
      },
    },
  },
};

export const navigationSessionRepository = {

  // Start navigation for an authorized trip.
  start: async (
    tripId: string,
    userId: string
  ) => {

    return prisma.$transaction(async (tx) => {

      const trip = await tx.trip.findFirst({
        where: {
          id: tripId,
          userId,
        },

        include: {
          navigationSession: true,

          waypoints: {
            orderBy: {
              sequence: "asc",
            },
          },

          routes: {
            where: {
              isSelected: true,
            },
          },
        },
      });

      if (!trip) {
        throw new NavigationSessionError(
          "TRIP_NOT_FOUND",
          404,
          "The requested trip was not found."
        );
      }

      if (trip.navigationSession) {
        throw new NavigationSessionError(
          "SESSION_ALREADY_EXISTS",
          409,
          "This trip already has a navigation session."
        );
      }

      if (trip.status !== TripStatus.PLANNED) {
        throw new NavigationSessionError(
          "INVALID_TRIP_STATUS",
          409,
          "Only planned trips can start navigation."
        );
      }

      // Verify that exactly one selected route exists.
      const selectedRoute = trip.routes[0];

      if (
        trip.routes.length !== 1 ||
        !selectedRoute ||
        !selectedRoute.encodedPolyline?.trim()
      ) {
        throw new NavigationSessionError(
          "ROUTE_NOT_AVAILABLE",
          409,
          "The trip does not have a usable selected route."
        );
      }

      // Verify the waypoint structure.
      const waypoints = trip.waypoints;

      const origin = waypoints[0];

      const destination =
        waypoints[waypoints.length - 1];

      const nextWaypoint = waypoints[1];

      const validWaypoints =
        waypoints.length >= 2 &&
        origin?.type === WaypointType.START &&
        destination?.type === WaypointType.DESTINATION &&
        waypoints.every(
          (waypoint, index) =>
            waypoint.sequence === index
        ) &&
        waypoints.slice(1, -1).every(
          (waypoint) =>
            waypoint.type === WaypointType.STOP
        );

      if (
        !validWaypoints ||
        !origin ||
        !nextWaypoint
      ) {
        throw new NavigationSessionError(
          "INVALID_WAYPOINTS",
          409,
          "The trip does not contain valid ordered waypoints."
        );
      }

      // Calculate the initial estimated journey duration.
      const totalStopDurationSeconds =
        waypoints
          .filter(
            (waypoint) =>
              waypoint.type === WaypointType.STOP
          )
          .reduce(
            (total, waypoint) =>
              total +
              waypoint.estimatedDurationMinutes * 60,
            0
          );

      const travelDurationSeconds =
        selectedRoute.trafficDurationSeconds ??
        selectedRoute.durationSeconds;

      const startedAt = new Date();

      // Atomically transition the trip to ACTIVE.
      const updatedTrip = await tx.trip.updateMany({
        where: {
          id: tripId,
          userId,
          status: TripStatus.PLANNED,
        },

        data: {
          status: TripStatus.ACTIVE,
          startedAt,
        },
      });

      if (updatedTrip.count !== 1) {
        throw new NavigationSessionError(
          "SESSION_STATE_CHANGED",
          409,
          "The trip state has changed. Please try again."
        );
      }

      // Create the associated navigation session.
      return tx.navigationSession.create({
        data: {
          tripId,

          status: NavigationSessionStatus.ACTIVE,

          currentWaypointSequence:
            nextWaypoint.sequence,

          remainingDistanceMeters:
            selectedRoute.distanceMeters,

          remainingDurationSeconds:
            travelDurationSeconds +
            totalStopDurationSeconds,

          startedAt,
        },

        include: sessionInclude,
      });
    });
  },

  // Retrieve an authorized navigation session.
  findById: (
    sessionId: string,
    userId: string
  ) => {

    return prisma.navigationSession.findFirst({
      where: {
        id: sessionId,

        trip: {
          userId,
        },
      },

      include: sessionInclude,
    });
  },

  // Retrieve all ongoing sessions for a user.
  findActiveByUser: (
    userId: string
  ) => {

    return prisma.navigationSession.findMany({
      where: {
        trip: {
          userId,
          status: TripStatus.ACTIVE,
        },

        status: {
          in: [
            NavigationSessionStatus.ACTIVE,
            NavigationSessionStatus.PAUSED,
          ],
        },
      },

      orderBy: {
        updatedAt: "desc",
      },

      include: sessionInclude,
    });
  },

  // Perform an authorized session state transition.
  transitionStatus: async (
    sessionId: string,
    userId: string,
    allowedStatuses: NavigationSessionStatus[],
    targetStatus: NavigationSessionStatus
  ) => {

    return prisma.$transaction(async (tx) => {

      const session =
        await tx.navigationSession.findFirst({
          where: {
            id: sessionId,

            trip: {
              userId,
            },
          },

          include: {
            trip: true,
          },
        });

      if (!session) {
        throw new NavigationSessionError(
          "SESSION_NOT_FOUND",
          404,
          "The navigation session was not found."
        );
      }

      if (
        session.trip.status !== TripStatus.ACTIVE ||
        !allowedStatuses.includes(session.status)
      ) {
        throw new NavigationSessionError(
          "INVALID_SESSION_STATUS",
          409,
          `Cannot transition from ${session.status} to ${targetStatus}.`
        );
      }

      const now = new Date();

      const updatedSession =
        await tx.navigationSession.updateMany({
          where: {
            id: sessionId,

            status: session.status,

            updatedAt: session.updatedAt,

            trip: {
              userId,
              status: TripStatus.ACTIVE,
            },
          },

          data: {
            status: targetStatus,

            ...(targetStatus ===
              NavigationSessionStatus.PAUSED
                ? {
                    pausedAt: now,
                    offRouteCount: 0,
                  }
                : {}),

            ...(targetStatus ===
              NavigationSessionStatus.ACTIVE
                ? {
                    pausedAt: null,
                    offRouteCount: 0,
                  }
                : {}),

            ...(targetStatus ===
              NavigationSessionStatus.CANCELLED
                ? {
                    cancelledAt: now,
                  }
                : {}),
          },
        });

      if (updatedSession.count !== 1) {
        throw new NavigationSessionError(
          "SESSION_STATE_CHANGED",
          409,
          "The navigation session state has changed."
        );
      }

      // Cancelling navigation also cancels the trip.
      if (
        targetStatus ===
        NavigationSessionStatus.CANCELLED
      ) {
        const updatedTrip =
          await tx.trip.updateMany({
            where: {
              id: session.tripId,
              userId,
              status: TripStatus.ACTIVE,
            },

            data: {
              status: TripStatus.CANCELLED,
            },
          });

        if (updatedTrip.count !== 1) {
          throw new NavigationSessionError(
            "SESSION_STATE_CHANGED",
            409,
            "The associated trip state has changed."
          );
        }
      }

      return tx.navigationSession.findUniqueOrThrow({
        where: {
          id: sessionId,
        },

        include: sessionInclude,
      });
    });
  },
};