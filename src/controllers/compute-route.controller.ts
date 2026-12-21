import type { Request, Response } from "express";

import { computeRoute } from "../services/compute-route.service.js";
import { GoogleMapsError } from "../integrations/google-maps/geocoding.client.js";

export async function getComputedRoutes(
  req: Request,
  res: Response
) {
  try {
    const result = await computeRoute(req.body);

    if (result.routeCount === 0) {
      return res.status(404).json({
        error: "Route not found",
        message: "Google Routes could not find a route for the supplied locations.",
        data: result,
      });
    }

    return res.status(200).json({
      message: "Route calculated successfully.",
      data: result,
    });
  } catch (error) {
    if (error instanceof GoogleMapsError) {
      return res.status(error.httpStatus).json({
        error: "Routes provider error",
        code: error.code,
        message: error.message,
      });
    }

    return res.status(500).json({
      error: "Internal server error",
      message: "Unable to calculate the requested route.",
    });
  }
}