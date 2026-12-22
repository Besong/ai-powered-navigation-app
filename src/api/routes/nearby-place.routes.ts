import { Router } from "express";

import { getNearbyPlaces } from "../../controllers/nearby-place.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validation.middleware.js";
import { nearbyPlaceSchema } from "../../validation/nearby-place.schemas.js";
import {
  nearbyPlacesRateLimiter
} from "../../middleware/rate-limit.middleware.js";

const router = Router();

router.use(requireAuth);

router.post(
  "/nearby",
  nearbyPlacesRateLimiter,
  validateBody(nearbyPlaceSchema),
  getNearbyPlaces
);

export default router;