import type {
  Request,
  Response,
} from "express";

import {
  navigationSessionParamsSchema,
} from "../validation/navigation-session.schemas.js";

import {
  navigationLocationSchema,
} from "../validation/navigation-location.schemas.js";

import {
  updateNavigationLocation,
} from "../services/navigation-location.service.js";

import {
  NavigationSessionError,
} from "../services/navigation-session.errors.js";

export async function processNavigationLocation(
  req: Request,
  res: Response
) {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      error: "Unauthorized",

      message:
        "A valid authenticated user is required.",
    });
  }

  const params =
    navigationSessionParamsSchema.safeParse(
      req.params
    );

  if (!params.success) {
    return res.status(400).json({
      error: "Invalid navigation session identifier",

      code: "INVALID_SESSION_ID",
    });
  }

  const body =
    navigationLocationSchema.safeParse(
      req.body
    );

  if (!body.success) {
    return res.status(400).json({
      error: "Invalid GPS location",

      code: "INVALID_LOCATION",

      details: body.error.issues,
    });
  }

  try {
    const result =
      await updateNavigationLocation(
        userId,
        params.data.sessionId,
        body.data
      );

    return res.status(200).json({
      message: result.locationAccepted
        ? "Navigation location processed successfully."
        : "Navigation location ignored.",

      data: result,
    });

  } catch (error) {

    if (
      error instanceof NavigationSessionError
    ) {
      return res.status(
        error.statusCode
      ).json({
        error: "Navigation location rejected",

        code: error.code,

        message: error.message,
      });
    }

    console.error(
      "[Navigation Location Error]",
      {
        errorType:
          error instanceof Error
            ? error.name
            : "UnknownError",
      }
    );

    return res.status(500).json({
      error: "Navigation location failed",

      code: "LOCATION_UPDATE_FAILED",

      message:
        "The navigation location could not be processed.",
    });
  }
}