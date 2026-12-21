import { Router } from "express";
import { tripController } from "../../controllers/trip.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";

import {
  validateBody,
  validateParams,
} from "../../middleware/validation.middleware.js";

import {
  createTripSchema,
  updateTripStatusSchema,
  tripIdParamsSchema,
} from "../../validation/request.schemas.js";

const router = Router();

router.use(requireAuth);

router.post(
  "/",
  validateBody(createTripSchema),
  tripController.create
);

router.get("/", tripController.getAll);

router.get(
  "/:tripId",
  validateParams(tripIdParamsSchema),
  tripController.getById
);

router.patch(
  "/:tripId/status",
  validateParams(tripIdParamsSchema),
  validateBody(updateTripStatusSchema),
  tripController.updateStatus
);

router.delete(
  "/:tripId",
  validateParams(tripIdParamsSchema),
  tripController.delete
);

export default router;