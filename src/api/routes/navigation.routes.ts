import { Router } from "express";

import { 
  createNavigationPlan,
  confirmNavigationPlan,
} from "../../controllers/navigation.controller.js";
import {
  confirmTripRequestSchema,
} from "../../agent/trip-confirmation.schemas.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validation.middleware.js";
import { planTripRequestSchema } from "../../agent/trip-plan.schemas.js";
import {
  aiPlanningRateLimiter,
  tripConfirmationRateLimiter
} from "../../middleware/rate-limit.middleware.js";

const router = Router();

router.use(requireAuth);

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
export default router;