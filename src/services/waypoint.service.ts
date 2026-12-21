import { waypointRepository } from "../database/repositories/waypoint.repository.js";
import { WaypointType } from "../../generated/prisma/client.js";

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

export const waypointService = {
  // Add a waypoint
  addWaypoint: async (
    tripId: string,
    userId: string,
    input: CreateWaypointInput
  ) => {
    if (!input.name.trim()) {
      throw new Error("Waypoint name is required");
    }

    if (
      !Number.isFinite(input.latitude) ||
      input.latitude < -90 ||
      input.latitude > 90
    ) {
      throw new Error("Invalid latitude");
    }

    if (
      !Number.isFinite(input.longitude) ||
      input.longitude < -180 ||
      input.longitude > 180
    ) {
      throw new Error("Invalid longitude");
    }

    if (!Number.isInteger(input.sequence) || input.sequence < 1) {
      throw new Error("Waypoint sequence must be a positive integer");
    }

    return waypointRepository.create(tripId, userId, input);
  },

  // Get waypoints for a trip
  getTripWaypoints: async (
    tripId: string,
    userId: string
  ) => {
    return waypointRepository.findAllByTrip(tripId, userId);
  },

  // Update a waypoint
  updateWaypoint: async (
    waypointId: string,
    userId: string,
    input: Partial<CreateWaypointInput>
  ) => {
    if (input.latitude !== undefined &&
      (!Number.isFinite(input.latitude) ||
        input.latitude < -90 || input.latitude > 90)) {
      throw new Error("Invalid latitude");
    }

    if (input.longitude !== undefined &&
      (!Number.isFinite(input.longitude) ||
        input.longitude < -180 || input.longitude > 180)) {
      throw new Error("Invalid longitude");
    }

    const result = await waypointRepository.update(
      waypointId,
      userId,
      input
    );

    if (result.count === 0) {
      throw new Error("Waypoint not found");
    }

    return { message: "Waypoint updated successfully" };
  },

  // Delete a waypoint
  deleteWaypoint: async (
    waypointId: string,
    userId: string
  ) => {
    const result = await waypointRepository.delete(
      waypointId,
      userId
    );

    if (result.count === 0) {
      throw new Error("Waypoint not found");
    }

    return { message: "Waypoint deleted successfully" };
  }
};