import { prisma } from "../prisma.js";
import { TripStatus } from "../../../generated/prisma/client.js";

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
      orderBy: { createdAt: "desc" }
    });
  },

  // Retrieve one trip, including its waypoints and routes
  findById: (tripId: string, userId: string) => {
    return prisma.trip.findFirst({
      where: {
        id: tripId,
        userId
      },
      include: {
        waypoints: {
          orderBy: { sequence: "asc" }
        },
        routes: true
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
        userId
      }
    });
  }
};