import { Router } from "express";

import { createNavigationPlan } from "../../controllers/navigation.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validation.middleware.js";
import { planTripRequestSchema } from "../../agent/trip-plan.schemas.js";
import {
  aiPlanningRateLimiter
} from "../../middleware/rate-limit.middleware.js";

const router = Router();

router.use(requireAuth);

router.post(
  "/plan",
  aiPlanningRateLimiter,
  validateBody(planTripRequestSchema),
  createNavigationPlan
);

export default router;