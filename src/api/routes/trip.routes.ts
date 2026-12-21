import { Router } from "express";
import { tripController } from "../../controllers/trip.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";

const router = Router();

router.use(requireAuth);

router.post("/", tripController.create);
router.get("/", tripController.getAll);
router.get("/:tripId", tripController.getById);
router.patch("/:tripId/status", tripController.updateStatus);
router.delete("/:tripId", tripController.delete);

export default router;