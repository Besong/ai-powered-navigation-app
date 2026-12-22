import { Router } from "express";

import { 
  createNavigationPlan,
  confirmNavigationPlan,
} from "../../controllers/navigation.controller.js";

import {
  confirmTripRequestSchema,
} from "../../agent/trip-confirmation.schemas.js";

import {
  startNavigationSession,
  retrieveNavigationSession,
  retrieveActiveNavigationSessions,
  pauseNavigationSession,
  resumeNavigationSession,
  cancelNavigationSession,
} from "../../controllers/navigation-session.controller.js";

import {
  processNavigationLocation,
} from "../../controllers/navigation-location.controller.js";

import {
  recalculateRoute,
} from "../../controllers/route-recalculation.controller.js";

import { requireAuth } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validation.middleware.js";
import {
  navigationLocationRateLimiter,
} from "../../middleware/rate-limit.middleware.js";

import { planTripRequestSchema } from "../../agent/trip-plan.schemas.js";

import {
  aiPlanningRateLimiter,
  tripConfirmationRateLimiter,
  routeRecalculationRateLimiter
} from "../../middleware/rate-limit.middleware.js";

const router = Router();


router.use(requireAuth);

router.post(
  "/sessions/:sessionId/location",
  navigationLocationRateLimiter,
  processNavigationLocation
);

router.post(
  "/sessions/:sessionId/recalculate",
  routeRecalculationRateLimiter,
  recalculateRoute
);


router.post(
  "/plan",
  aiPlanningRateLimiter,
  validateBody(planTripRequestSchema),
  createNavigationPlan
);

router.post(
  "/confirm",
  tripConfirmationRateLimiter,
  validateBody(confirmTripRequestSchema),
  confirmNavigationPlan
);

// Start navigation for a saved trip.
router.post(
  "/trips/:tripId/start",
  startNavigationSession
);

// Retrieve ongoing navigation sessions.
router.get(
  "/sessions/active",
  retrieveActiveNavigationSessions
);

// Retrieve a specific navigation session.
router.get(
  "/sessions/:sessionId",
  retrieveNavigationSession
);

// Pause navigation.
router.post(
  "/sessions/:sessionId/pause",
  pauseNavigationSession
);

// Resume navigation.
router.post(
  "/sessions/:sessionId/resume",
  resumeNavigationSession
);

// Cancel navigation.
router.post(
  "/sessions/:sessionId/cancel",
  cancelNavigationSession
);
export default router;