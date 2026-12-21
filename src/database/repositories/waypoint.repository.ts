import { prisma } from "../prisma.js";
import { WaypointType } from "../../../generated/prisma/client.js";

interface CreateWaypointInput {
  type: WaypointType;
  name: string;
  address?: string;
  placeId?: string;
  latitude: number;
  longitude: number;
  sequence: number;
  notes?: string;
}

export const waypointRepository = {
  // Add a waypoint to a user's trip
  create: async (
  tripId: string,
  userId: string,
  input: CreateWaypointInput
) => {
  const trip = await prisma.trip.findFirst({
    where: { id: tripId, userId },
    select: { id: true }
  });

  if (!trip) {
    throw new Error("Trip not found");
  }

  return prisma.waypoint.create({
    data: {
      ...input,
      tripId
    }
  });
},

  // Retrieve waypoints in travel order
  findAllByTrip: (tripId: string, userId: string) => {
    return prisma.waypoint.findMany({
      where: {
        tripId,
        trip: { userId }
      },
      orderBy: { sequence: "asc" }
    });
  },

  // Update waypoint details
  update: (
    waypointId: string,
    userId: string,
    input: Partial<CreateWaypointInput>
  ) => {
    return prisma.waypoint.updateMany({
      where: {
        id: waypointId,
        trip: { userId }
      },
      data: input
    });
  },

  // Delete a waypoint
  delete: (waypointId: string, userId: string) => {
    return prisma.waypoint.deleteMany({
      where: {
        id: waypointId,
        trip: { userId }
      }
    });
  }
};