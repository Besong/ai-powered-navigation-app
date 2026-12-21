import { Router } from "express";
import { geocodePlace } from "../../controllers/place.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { validateBody } from "../../middleware/validation.middleware.js";
import { geocodePlaceSchema } from "../../validation/place.schemas.js";

const router = Router();

router.use(requireAuth);

router.post(
  "/geocode",
  validateBody(geocodePlaceSchema),
  geocodePlace
);

export default router;