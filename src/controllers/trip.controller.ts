import { Request, Response, NextFunction } from "express";
import { tripService } from "../services/trip.service.js";
import { getRouteParam } from "../utils/request.utils.js";

export const tripController = {
  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { destination, arrivalDeadline } = req.body;

      const trip = await tripService.createTrip(
        req.user!.id,
        destination,
        arrivalDeadline ? new Date(arrivalDeadline) : undefined
      );

      res.status(201).json({ data: trip });
    } catch (error) {
      next(error);
    }
  },

  getAll: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const trips = await tripService.getUserTrips(req.user!.id);

      res.status(200).json({ data: trips });
    } catch (error) {
      next(error);
    }
  },

  getById: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const trip = await tripService.getTrip(
        getRouteParam(req.params.tripId),
        req.user!.id
      );

      res.status(200).json({ data: trip });
    } catch (error) {
      next(error);
    }
  },

  updateStatus: async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const result = await tripService.changeTripStatus(
        getRouteParam(req.params.tripId),
        req.user!.id,
        req.body.status
      );

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  delete: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await tripService.deleteTrip(
        getRouteParam(req.params.tripId),
        req.user!.id
      );

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
};