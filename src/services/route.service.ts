import { routeRepository } from "../database/repositories/route.repository.js";

interface CreateRouteInput {
  encodedPolyline?: string;
  distanceMeters: number;
  durationSeconds: number;
  trafficDurationSeconds?: number;
  provider: string;
}

export const routeService = {
  // Save a calculated route
  saveRoute: async (
    tripId: string,
    userId: string,
    input: CreateRouteInput
  ) => {
    if (
      !Number.isFinite(input.distanceMeters) ||
      input.distanceMeters < 0
    ) {
      throw new Error("Invalid route distance");
    }

    if (
      !Number.isFinite(input.durationSeconds) ||
      input.durationSeconds < 0
    ) {
      throw new Error("Invalid route duration");
    }

    if (
      input.trafficDurationSeconds !== undefined &&
      (!Number.isFinite(input.trafficDurationSeconds) ||
        input.trafficDurationSeconds < 0)
    ) {
      throw new Error("Invalid traffic duration");
    }

    if (!input.provider.trim()) {
      throw new Error("Route provider is required");
    }

    return routeRepository.create(tripId, userId, input);
  },

  // Retrieve routes for a trip
  getTripRoutes: async (
    tripId: string,
    userId: string
  ) => {
    return routeRepository.findAllByTrip(tripId, userId);
  },

  // Retrieve selected route
  getSelectedRoute: async (
    tripId: string,
    userId: string
  ) => {
    return routeRepository.findSelected(tripId, userId);
  },

  // Select a route
  selectRoute: async (
    routeId: string,
    tripId: string,
    userId: string
  ) => {
    return routeRepository.select(routeId, tripId, userId);
  },

  // Delete a route
  deleteRoute: async (
    routeId: string,
    userId: string
  ) => {
    const result = await routeRepository.delete(routeId, userId);

    if (result.count === 0) {
      throw new Error("Route not found");
    }

    return { message: "Route deleted successfully" };
  }
};