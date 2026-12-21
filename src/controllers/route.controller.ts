import { Request, Response, NextFunction } from "express";
import { routeService } from "../services/route.service.js";
import { getRouteParam } from "../utils/request.utils.js";

export const routeController = {
  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const route = await routeService.saveRoute(
        getRouteParam(req.params.tripId),
        req.user!.id,
        req.body
      );

      res.status(201).json({ data: route });
    } catch (error) {
      next(error);
    }
  },

  getAll: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const routes = await routeService.getTripRoutes(
        getRouteParam(req.params.tripId),
        req.user!.id
      );

      res.status(200).json({ data: routes });
    } catch (error) {
      next(error);
    }
  },

  getSelected: async (
    req: Request,
    res: Response,
    next: NextFunction
  ) => {
    try {
      const route = await routeService.getSelectedRoute(
        getRouteParam(req.params.tripId),
        req.user!.id
      );

      res.status(200).json({ data: route });
    } catch (error) {
      next(error);
    }
  },

  select: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const route = await routeService.selectRoute(
        getRouteParam(req.params.routeId),
        getRouteParam(req.params.tripId),
        req.user!.id
      );

      res.status(200).json({ data: route });
    } catch (error) {
      next(error);
    }
  },

  delete: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await routeService.deleteRoute(
        getRouteParam(req.params.routeId),
        req.user!.id
      );

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
};