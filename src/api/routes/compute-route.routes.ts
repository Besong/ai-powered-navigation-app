import { Router } from "express";

import { getComputedRoutes } from "../../controllers/compute-route.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validation.middleware.js";
import { computeRouteSchema } from "../../validation/compute-route.schemas.js";
import {
  routeComputationRateLimiter
} from "../../middleware/rate-limit.middleware.js";

const router = Router();

router.use(requireAuth);

router.post(
  "/compute",
  routeComputationRateLimiter,
  validateBody(computeRouteSchema),
  getComputedRoutes
);

export default router;