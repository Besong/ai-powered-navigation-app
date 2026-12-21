import { Router } from "express";
import { waypointController } from "../../controllers/waypoint.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  validateBody,
  validateParams,
} from "../../middleware/validation.middleware.js";

import {
  tripIdParamsSchema,
  waypointIdParamsSchema,
  createWaypointSchema,
  updateWaypointSchema,
} from "../../validation/request.schemas.js";

const router = Router();

router.use(requireAuth);

router.post(
  "/trips/:tripId/waypoints",
  validateParams(tripIdParamsSchema),
  validateBody(createWaypointSchema),
  waypointController.create
);

router.get(
  "/trips/:tripId/waypoints",
  validateParams(tripIdParamsSchema),
  waypointController.getAll
);

router.patch(
  "/waypoints/:waypointId",
  validateParams(waypointIdParamsSchema),
  validateBody(updateWaypointSchema),
  waypointController.update
);

router.delete(
  "/waypoints/:waypointId",
  validateParams(waypointIdParamsSchema),
  waypointController.delete
);

export default router;