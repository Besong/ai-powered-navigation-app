import { Router } from "express";
import { geocodePlace } from "../../controllers/place.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validation.middleware.js";
import { geocodePlaceSchema } from "../../validation/place.schemas.js";
import {
  geocodingRateLimiter
} from "../../middleware/rate-limit.middleware.js";
const router = Router();

router.use(requireAuth);

router.post(
  "/geocode",
  geocodingRateLimiter,
  validateBody(geocodePlaceSchema),
  geocodePlace
);

export default router;