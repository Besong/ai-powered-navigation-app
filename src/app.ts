import express from "express";

import tripRoutes from "./api/routes/trip.routes.js";
import waypointRoutes from "./api/routes/waypoint.routes.js";
import routeRoutes from "./api/routes/route.routes.js";
import placeRoutes from "./api/routes/place.routes.js";
import nearbyPlaceRoutes from "./api/routes/nearby-place.routes.js";
import computeRouteRoutes from "./api/routes/compute-route.routes.js";
import navigationRoutes from "./api/routes/navigation.routes.js";
import {
  generalApiRateLimiter
} from "./middleware/rate-limit.middleware.js";
import { errorMiddleware } from "./middleware/error.middleware.js";

const app = express();

app.use("/api", generalApiRateLimiter);

// Parse JSON request bodies
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Navigation API is running"
  });
});

// API routes
app.use("/api/trips", tripRoutes);
app.use("/api/waypoints", waypointRoutes);
app.use("/api/routes", routeRoutes);
app.use("/api/places", placeRoutes);
app.use("/api/places", nearbyPlaceRoutes);
app.use("/api/routes", computeRouteRoutes);
app.use("/api/navigation", navigationRoutes);

// Error handling must come after the routes
app.use(errorMiddleware);

export default app;