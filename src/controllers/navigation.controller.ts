import type {
  Request,
  Response,
} from "express";

import {
  planTrip,
} from "../agent/trip-planning-orchestrator.service.js";

import {
  PlanningTimeoutError,
} from "../utils/planning-timeout.js";

import {
  IntentPolicyError,
} from "../security/intent-policy.js";

import {
  createPendingTripPlan,
  isConfirmableTripPlan,
  TripConfirmationError,
} from "../services/pending-trip-plan.service.js";

import {
  confirmTrip,
} from "../services/trip-confirmation.service.js";

import type {
  ConfirmTripRequest,
} from "../agent/trip-confirmation.schemas.js";


export async function createNavigationPlan(
  req: Request,
  res: Response
) {
  const startedAt = performance.now();

  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({
      error: "Unauthorized",
      message: "A valid authenticated user is required.",
    });
  }

  try {
    const result = await planTrip(req.body);

    const confirmation = isConfirmableTripPlan(result)
    ? createPendingTripPlan(userId, result)
    : null;

    console.log("[Navigation Planning Completed]", {
      status: result.status,
      durationMs: Math.round(
        performance.now() - startedAt
      ),
    });

    return res.status(200).json({
      message:
        "Trip-planning request processed successfully.",
      data: {
        ...result,
        ...(confirmation ?? {
        requiresConfirmation: false,
      }),

      }

    });

  } catch (error) {

    if (error instanceof TripConfirmationError) {
      return res.status(error.statusCode).json({
        error: "Trip planning unavailable",
        code: error.code,
        message: error.message,
      });
    }

    if (error instanceof IntentPolicyError) {

      console.warn("[Intent Policy Violation]", {
        code: error.code,
      });

      return res.status(502).json({
        error: "Trip planning failed",

        code: "INTENT_POLICY_VIOLATION",

        message:
          "The generated trip plan did not match the requested navigation requirements.",

        fallback: {
          available: true,
          mode: "MANUAL_NAVIGATION",
          requiresDestinationInput: true,
          requiresOriginInput:
            !req.body.currentLocation,

          endpoints: {
            geocode: "/api/places/geocode",
            computeRoute: "/api/routes/compute",
          },
        },
      });
    }

    const message =
      error instanceof Error
        ? error.message
        : "Unable to create a trip plan.";

    const timedOut =
      error instanceof PlanningTimeoutError ||
      message.includes("timed out");

    const executionLimitReached =
      message.includes("maximum tool-call limit") ||
      message.includes("maximum model iteration limit");

    console.error("[Navigation Planning Failed]", {
      timedOut,
      executionLimitReached,
      durationMs: Math.round(
        performance.now() - startedAt
      ),
    });

    if (timedOut || executionLimitReached) {
      return res.status(503).json({
        error: "Planning service unavailable",

        code: timedOut
          ? "AI_PLANNING_TIMEOUT"
          : "AI_EXECUTION_LIMIT",

        message:
          "The AI trip planner could not complete the request. " +
          "Please use manual destination entry or try again.",

        fallback: {
          available: true,
          mode: "MANUAL_NAVIGATION",
          requiresDestinationInput: true,
          requiresOriginInput:
            !req.body.currentLocation,
          endpoints: {
            geocode: "/api/places/geocode",
            computeRoute: "/api/routes/compute",
          },
        },
      });
    }

    return res.status(502).json({
      error: "Trip planning failed",
      code: "AI_PLANNING_FAILED",
      message:
        "The navigation planner could not complete the request.",

      fallback: {
        available: true,
        mode: "MANUAL_NAVIGATION",
        requiresDestinationInput: true,
        requiresOriginInput:
          !req.body.currentLocation,
        endpoints: {
          geocode: "/api/places/geocode",
          computeRoute: "/api/routes/compute",
        },
      },
    });
  }
}

export async function confirmNavigationPlan(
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

  try {

    const {
      planId,
      confirmed,
    } = req.body as ConfirmTripRequest;

    // Defensive confirmation check.
    if (confirmed !== true) {
      return res.status(400).json({
        error: "Confirmation required",
        code: "EXPLICIT_CONFIRMATION_REQUIRED",
        message:
          "You must explicitly confirm the proposed trip.",
      });
    }

    const trip = await confirmTrip(
      userId,
      planId
    );

    return res.status(201).json({
      message:
        "Trip confirmed and saved successfully.",

      data: trip,
    });

  } catch (error) {

    if (error instanceof TripConfirmationError) {

      console.warn("[Trip Confirmation Rejected]", {
        code: error.code,
      });

      return res.status(error.statusCode).json({
        error: "Trip confirmation rejected",
        code: error.code,
        message: error.message,
      });
    }

    console.error("[Trip Confirmation Failed]", {
      errorType:
        error instanceof Error
          ? error.name
          : "UnknownError",
    });

    return res.status(500).json({
      error: "Trip confirmation failed",

      code: "TRIP_PERSISTENCE_FAILED",

      message:
        "The trip could not be saved. Please try again.",
    });
  }
}