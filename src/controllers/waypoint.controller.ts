import { Request, Response, NextFunction } from "express";
import { waypointService } from "../services/waypoint.service.js";
import { getRouteParam } from "../utils/request.utils.js";

export const waypointController = {
  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const waypoint = await waypointService.addWaypoint(
        getRouteParam(req.params.tripId),
        req.user!.id,
        req.body
      );

      res.status(201).json({ data: waypoint });
    } catch (error) {
      next(error);
    }
  },

  getAll: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const waypoints = await waypointService.getTripWaypoints(
        getRouteParam(req.params.tripId),
        req.user!.id
      );

      res.status(200).json({ data: waypoints });
    } catch (error) {
      next(error);
    }
  },

  update: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await waypointService.updateWaypoint(
        getRouteParam(req.params.waypointId),
        req.user!.id,
        req.body
      );

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  delete: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await waypointService.deleteWaypoint(
        getRouteParam(req.params.waypointId),
        req.user!.id
      );

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
};