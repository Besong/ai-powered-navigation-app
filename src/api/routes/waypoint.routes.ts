import { Router } from "express";
import { waypointController } from "../../controllers/waypoint.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";

const router = Router();

router.use(requireAuth);

router.post("/trips/:tripId/waypoints", waypointController.create);
router.get("/trips/:tripId/waypoints", waypointController.getAll);
router.patch("/waypoints/:waypointId", waypointController.update);
router.delete("/waypoints/:waypointId", waypointController.delete);

export default router;