import type { Request, Response } from "express";

import { findNearbyPlaces } from "../services/nearby-place.service.js";
import { GoogleMapsError } from "../integrations/google-maps/geocoding.client.js";

export async function getNearbyPlaces(
  req: Request,
  res: Response
) {
  try {
    const result = await findNearbyPlaces(req.body);

    return res.status(200).json({
      message: result.resultCount > 0
        ? "Nearby places retrieved successfully."
        : "No matching places found in the specified area.",
      data: result,
    });
  } catch (error) {
    if (error instanceof GoogleMapsError) {
      return res.status(error.httpStatus).json({
        error: "Places provider error",
        code: error.code,
        message: error.message,
      });
    }

    return res.status(500).json({
      error: "Internal server error",
      message: "Unable to search nearby places.",
    });
  }
}