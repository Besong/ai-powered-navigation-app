import { prisma } from "../prisma.js";
import {
  TripStatus,
  WaypointType,
  NavigationSessionStatus
} from "../../../generated/prisma/client.js";

import type {
  ConfirmableTripPlan,
} from "../../services/pending-trip-plan.service.js";
export const tripRepository = {
  // Create a trip for a user
  create: (
    userId: string,
    destination: string,
    arrivalDeadline?: Date
  ) => {
    return prisma.trip.create({
      data: {
        userId,
        destination,
        arrivalDeadline
      }
    });
  },

  // Retrieve all trips belonging to a user
  findAllByUser: (userId: string) => {
  return prisma.trip.findMany({
    where: { userId },

    orderBy: {
      createdAt: "desc"
    },

    include: {
      waypoints: {
        orderBy: {
          sequence: "asc"
        },

        select: {
          id: true,
          type: true,
          name: true,
          address: true,
          sequence: true
        }
      },

      routes: {
        where: {
          isSelected: true
        },

        select: {
          id: true,
          distanceMeters: true,
          durationSeconds: true,
          trafficDurationSeconds: true,
          isSelected: true
        }
      },

      navigationSession: {
        select: {
          id: true,
          status: true
        }
      }
    }
  });
},

  // Retrieve one trip, including its waypoints and routes, and navigation sessions
  findById: (tripId: string, userId: string) => {
  return prisma.trip.findFirst({
    where: {
      id: tripId,
      userId
    },

    include: {
      waypoints: {
        orderBy: {
          sequence: "asc"
        }
      },

      routes: true,

      navigationSession: {
        select: {
          id: true,
          status: true
        }
      }
    }
  });
},

  // Update trip status
  updateStatus: (
    tripId: string,
    userId: string,
    status: TripStatus
  ) => {
    return prisma.trip.updateMany({
      where: {
        id: tripId,
        userId
      },
      data: {
        status,
        ...(status === TripStatus.ACTIVE
          ? { startedAt: new Date() }
          : {}),
        ...(status === TripStatus.COMPLETED
          ? { completedAt: new Date() }
          : {})
      }
    });
  },

  // Delete a trip belonging to a user
  delete: (tripId: string, userId: string) => {
  return prisma.trip.deleteMany({
    where: {
      id: tripId,
      userId,

      status: {
        not: TripStatus.ACTIVE
      },

      OR: [
        {
          navigationSession: {
            is: null
          }
        },
        {
          navigationSession: {
            is: {
              status: {
                notIn: [
                  NavigationSessionStatus.ACTIVE,
                  NavigationSessionStatus.PAUSED
                ]
              }
            }
          }
        }
      ]
    }
  });
},

  createConfirmedTrip: async (
  planId: string,
  userId: string,
  plan: ConfirmableTripPlan
) => {

  return prisma.trip.create({
    data: {

      id: planId,

      userId,

      destination:
        plan.destination.address ??
        plan.destination.name,

      status: TripStatus.PLANNED,

      travelMode: plan.travelMode,

      arrivalDeadline: plan.arrivalDeadline
        ? new Date(plan.arrivalDeadline)
        : null,

      waypoints: {
        create: [

          // Starting location
          {
            type: WaypointType.START,

            name: plan.origin.name,

            address: plan.origin.address,

            placeId:
              plan.origin.placeId === "CURRENT_LOCATION"
                ? null
                : plan.origin.placeId,

            latitude: plan.origin.latitude,

            longitude: plan.origin.longitude,

            sequence: 0,

            estimatedDurationMinutes: 0,
          },

          // Intermediate stops
          ...plan.stops.map((stop, index) => ({
            type: WaypointType.STOP,

            name: stop.name,

            address: stop.address,

            placeId: stop.placeId,

            latitude: stop.latitude,

            longitude: stop.longitude,

            sequence: index + 1,

            estimatedDurationMinutes:
              stop.estimatedDurationMinutes,

            notes: stop.category
              ? `Category: ${stop.category}`
              : null,
          })),

          // Final destination
          {
            type: WaypointType.DESTINATION,

            name: plan.destination.name,

            address: plan.destination.address,

            placeId: plan.destination.placeId,

            latitude: plan.destination.latitude,

            longitude: plan.destination.longitude,

            sequence: plan.stops.length + 1,

            estimatedDurationMinutes: 0,
          },
        ],
      },

      routes: {
        create: {
          encodedPolyline:
            plan.route.encodedPolyline,

          distanceMeters:
            plan.route.distanceMeters,

          durationSeconds:
            plan.route.staticDurationSeconds ??
            plan.route.durationSeconds,

          trafficDurationSeconds:
            plan.travelMode === "DRIVE"
              ? plan.route.durationSeconds
              : null,

          provider: plan.route.provider,

          isSelected: true,
        },
      },
    },

    include: {
      waypoints: {
        orderBy: {
          sequence: "asc",
        },
      },

      routes: true,
    },
  });
},

};