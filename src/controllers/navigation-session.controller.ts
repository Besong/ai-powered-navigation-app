import type {
  Request,
  Response,
} from "express";

import {
  startNavigation,
  getNavigationSession,
  getActiveNavigationSessions,
  pauseNavigation,
  resumeNavigation,
  cancelNavigation,
} from "../services/navigation-session.service.js";

import {
  NavigationSessionError,
} from "../services/navigation-session.errors.js";

import {
  startNavigationParamsSchema,
  navigationSessionParamsSchema,
} from "../validation/navigation-session.schemas.js";

// Centralized navigation session error handling.
function handleSessionError(
  error: unknown,
  res: Response
) {
  if (error instanceof NavigationSessionError) {
    return res.status(error.statusCode).json({
      error: "Navigation session request rejected",
      code: error.code,
      message: error.message,
    });
  }

  // Handle concurrent duplicate session creation.
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "P2002"
  ) {
    return res.status(409).json({
      error: "Navigation session request rejected",
      code: "SESSION_ALREADY_EXISTS",
      message:
        "This trip already has a navigation session.",
    });
  }

  console.error("[Navigation Session Error]", {
    errorType:
      error instanceof Error
        ? error.name
        : "UnknownError",
  });

  return res.status(500).json({
    error: "Navigation session failed",
    code: "NAVIGATION_SESSION_FAILED",
    message:
      "The navigation session request could not be completed.",
  });
}

function unauthorized(res: Response) {
  return res.status(401).json({
    error: "Unauthorized",
    message:
      "A valid authenticated user is required.",
  });
}

// Start a navigation session.
export async function startNavigationSession(
  req: Request,
  res: Response
) {
  const userId = req.user?.id;

  if (!userId) {
    return unauthorized(res);
  }

  const params =
    startNavigationParamsSchema.safeParse(req.params);

  if (!params.success) {
    return res.status(400).json({
      error: "Invalid trip identifier",
      code: "INVALID_TRIP_ID",
    });
  }

  try {
    const session = await startNavigation(
      userId,
      params.data.tripId
    );

    console.log("[Navigation Session Started]", {
      sessionId: session.id,
      tripId: session.tripId,
      status: session.status,
    });

    return res.status(201).json({
      message: "Navigation started successfully.",
      data: session,
    });

  } catch (error) {
    return handleSessionError(error, res);
  }
}

// Retrieve all active or paused sessions.
export async function retrieveActiveNavigationSessions(
  req: Request,
  res: Response
) {
  const userId = req.user?.id;

  if (!userId) {
    return unauthorized(res);
  }

  try {
    const sessions =
      await getActiveNavigationSessions(userId);

    return res.status(200).json({
      message:
        "Active navigation sessions retrieved successfully.",
      data: sessions,
    });

  } catch (error) {
    return handleSessionError(error, res);
  }
}

// Reusable handler for operations on a session.
function createSessionHandler<T>(
  operation: (
    userId: string,
    sessionId: string
  ) => Promise<T>,
  successMessage: string
) {
  return async (
    req: Request,
    res: Response
  ) => {

    const userId = req.user?.id;

    if (!userId) {
      return unauthorized(res);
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

    try {
      const result = await operation(
        userId,
        params.data.sessionId
      );

      return res.status(200).json({
        message: successMessage,
        data: result,
      });

    } catch (error) {
      return handleSessionError(error, res);
    }
  };
}

// Retrieve a specific navigation session.
export const retrieveNavigationSession =
  createSessionHandler(
    getNavigationSession,
    "Navigation session retrieved successfully."
  );

// Pause navigation.
export const pauseNavigationSession =
  createSessionHandler(
    pauseNavigation,
    "Navigation paused successfully."
  );

// Resume navigation.
export const resumeNavigationSession =
  createSessionHandler(
    resumeNavigation,
    "Navigation resumed successfully."
  );

// Cancel navigation.
export const cancelNavigationSession =
  createSessionHandler(
    cancelNavigation,
    "Navigation cancelled successfully."
  );