import type {
  Request,
  Response,
} from "express";

import {
  navigationSessionParamsSchema,
} from "../validation/navigation-session.schemas.js";

import {
  recalculateNavigationRoute,
} from "../services/route-recalculation.service.js";

import {
  NavigationSessionError,
} from "../services/navigation-session.errors.js";

export async function recalculateRoute(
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
      error:
        "Invalid navigation session identifier",

      code: "INVALID_SESSION_ID",
    });
  }

  // The client cannot override the confirmed
  // destination, waypoints or route origin.
  if (
    req.body !== undefined &&
    (
      req.body === null ||
      typeof req.body !== "object" ||
      Array.isArray(req.body) ||
      Object.keys(req.body).length > 0
    )
  ) {
    return res.status(400).json({
      error: "Invalid recalculation request",

      code: "INVALID_RECALCULATION_REQUEST",

      message:
        "Route recalculation does not accept itinerary overrides.",
    });
  }

  try {

    const result =
      await recalculateNavigationRoute(
        userId,
        params.data.sessionId,
        "MANUAL"
      );

    if (result.recalculated) {
      return res.status(200).json({
        message:
          "Navigation route recalculated successfully.",

        data: result,
      });
    }

    if (
      result.reason ===
      "RECALCULATION_COOLDOWN"
    ) {

      res.setHeader(
        "Retry-After",
        String(result.retryAfterSeconds ?? 1)
      );

      return res.status(429).json({
        error:
          "Route recalculation cooldown active",

        code:
          result.reason,

        data:
          result,
      });
    }

    if (result.status === "FAILED") {
      return res.status(502).json({
        error: "Route recalculation failed",

        code:
          result.reason,

        data:
          result,
      });
    }

    return res.status(409).json({
      error: "Route recalculation unavailable",

      code:
        result.reason,

      data:
        result,
    });

  } catch (error) {

    if (
      error instanceof NavigationSessionError
    ) {
      return res.status(
        error.statusCode
      ).json({
        error: "Route recalculation rejected",

        code:
          error.code,

        message:
          error.message,
      });
    }

    console.error(
      "[Route Recalculation Controller Error]",
      {
        errorType:
          error instanceof Error
            ? error.name
            : "UnknownError",
      }
    );

    return res.status(500).json({
      error: "Route recalculation failed",

      code: "RECALCULATION_FAILED",

      message:
        "The route recalculation request could not be completed.",
    });
  }
}