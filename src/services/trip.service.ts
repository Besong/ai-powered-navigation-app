import { tripRepository } from "../database/repositories/trip.repository.js";
import { TripStatus } from "../../generated/prisma/client.js";

export const tripService = {
  // Create a new trip
  createTrip: async (
    userId: string,
    destination: string,
    arrivalDeadline?: Date
  ) => {
    if (!destination.trim()) {
      throw new Error("Destination is required");
    }

    if (
      arrivalDeadline &&
      arrivalDeadline.getTime() <= Date.now()
    ) {
      throw new Error("Arrival deadline must be in the future");
    }

    return tripRepository.create(
      userId,
      destination.trim(),
      arrivalDeadline
    );
  },

  // Retrieve all trips for a user
  getUserTrips: async (userId: string) => {
    return tripRepository.findAllByUser(userId);
  },

  // Retrieve one trip
  getTrip: async (tripId: string, userId: string) => {
    const trip = await tripRepository.findById(tripId, userId);

    if (!trip) {
      throw new Error("Trip not found");
    }

    return trip;
  },

  // Update trip status
  changeTripStatus: async (
    tripId: string,
    userId: string,
    status: TripStatus
  ) => {
    const result = await tripRepository.updateStatus(
      tripId,
      userId,
      status
    );

    if (result.count === 0) {
      throw new Error("Trip not found");
    }

    return { message: "Trip status updated successfully" };
  },

  // Delete a trip
  deleteTrip: async (tripId: string, userId: string) => {
  const result = await tripRepository.delete(
    tripId,
    userId
  );

  if (result.count === 0) {
    const trip = await tripRepository.findById(
      tripId,
      userId
    );

    if (!trip) {
      throw new Error("Trip not found");
    }

    throw new Error(
      "Cannot delete a trip while navigation is active or paused. " +
      "Cancel or complete navigation before deleting the trip."
    );
  }

  return {
    message: "Trip deleted successfully"
  };
}
};