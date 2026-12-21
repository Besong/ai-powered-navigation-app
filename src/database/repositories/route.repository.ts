import { prisma } from "../prisma.js";

interface CreateRouteInput {
  encodedPolyline?: string;
  distanceMeters: number;
  durationSeconds: number;
  trafficDurationSeconds?: number;
  provider: string;
}

export const routeRepository = {
  // Save a calculated route
  create: async (
  tripId: string,
  userId: string,
  input: CreateRouteInput
) => {
  const trip = await prisma.trip.findFirst({
    where: { id: tripId, userId },
    select: { id: true }
  });

  if (!trip) {
    throw new Error("Trip not found");
  }

  return prisma.route.create({
    data: {
      ...input,
      tripId
    }
  });
},

  // Retrieve routes belonging to a trip
  findAllByTrip: (tripId: string, userId: string) => {
    return prisma.route.findMany({
      where: {
        tripId,
        trip: { userId }
      },
      orderBy: { createdAt: "desc" }
    });
  },

  // Retrieve the selected route
  findSelected: (tripId: string, userId: string) => {
    return prisma.route.findFirst({
      where: {
        tripId,
        isSelected: true,
        trip: { userId }
      }
    });
  },

  // Select a route and deselect the previous one
  select: async (
    routeId: string,
    tripId: string,
    userId: string
  ) => {
    return prisma.$transaction(async (tx) => {
      const route = await tx.route.findFirst({
        where: {
          id: routeId,
          tripId,
          trip: { userId }
        }
      });

      if (!route) {
        throw new Error("Route not found");
      }

      await tx.route.updateMany({
        where: {
          tripId,
          isSelected: true
        },
        data: { isSelected: false }
      });

      return tx.route.update({
        where: { id: routeId },
        data: { isSelected: true }
      });
    });
  },

  // Delete a route
  delete: (routeId: string, userId: string) => {
    return prisma.route.deleteMany({
      where: {
        id: routeId,
        trip: { userId }
      }
    });
  }
};
