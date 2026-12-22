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
export async function createNavigationPlan(
  req: Request,
  res: Response
) {
  const startedAt = performance.now();

  try {
    const result = await planTrip(req.body);

    console.log("[Navigation Planning Completed]", {
      status: result.status,
      durationMs: Math.round(
        performance.now() - startedAt
      ),
    });

    return res.status(200).json({
      message:
        "Trip-planning request processed successfully.",
      data: result,
    });

  } catch (error) {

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