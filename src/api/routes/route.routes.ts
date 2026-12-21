import { Router } from "express";

import { routeController } from "../../controllers/route.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  validateBody,
  validateParams,
} from "../../middleware/validation.middleware.js";

import {
  tripIdParamsSchema,
  routeIdParamsSchema,
  createRouteSchema,
} from "../../validation/request.schemas.js";

const router = Router();

router.use(requireAuth);

router.post(
  "/trips/:tripId/routes",
  validateParams(tripIdParamsSchema),
  validateBody(createRouteSchema),
  routeController.create
);

router.get(
  "/trips/:tripId/routes",
  validateParams(tripIdParamsSchema),
  routeController.getAll
);

router.get(
  "/trips/:tripId/routes/selected",
  validateParams(tripIdParamsSchema),
  routeController.getSelected
);

router.patch(
  "/trips/:tripId/routes/:routeId/select",
  validateParams(routeIdParamsSchema),
  routeController.select
);

router.delete(
  "/trips/:tripId/routes/:routeId",
  validateParams(routeIdParamsSchema),
  routeController.delete
);

export default router;