import { Router } from "express";
import { routeController } from "../../controllers/route.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";

const router = Router();

router.use(requireAuth);

router.post("/trips/:tripId/routes", routeController.create);
router.get("/trips/:tripId/routes", routeController.getAll);
router.get("/trips/:tripId/routes/selected", routeController.getSelected);
router.patch(
  "/trips/:tripId/routes/:routeId/select",
  routeController.select
);
router.delete(
  "/trips/:tripId/routes/:routeId",
  routeController.delete
);

export default router;