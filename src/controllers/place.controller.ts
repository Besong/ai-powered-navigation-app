import type { Request, Response } from "express";
import { resolveDestination } from "../services/destination-resolution.service.js";
import { GoogleMapsError } from "../integrations/google-maps/geocoding.client.js";

export async function geocodePlace(
  req: Request,
  res: Response
) {
  try {
    const result = await resolveDestination(req.body.address);

    if (result.candidates.length === 0) {
      return res.status(404).json({
        error: "Destination not found",
        message: "No matching destination was found.",
        data: result,
      });
    }

    return res.status(200).json({
      message: result.requiresSelection
        ? "Multiple destination candidates found. User selection is required."
        : "Destination candidate resolved successfully.",
      data: result,
    });
  } catch (error) {
    if (error instanceof GoogleMapsError) {
      return res.status(error.httpStatus).json({
        error: "Geocoding provider error",
        code: error.code,
        message: error.message,
      });
    }

    return res.status(500).json({
      error: "Internal server error",
      message: "Unable to resolve the destination.",
    });
  }
}