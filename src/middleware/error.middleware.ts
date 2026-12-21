import { Request, Response, NextFunction } from "express";

export function errorMiddleware(
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) {
  console.error(error);

  const message = error.message || "Internal server error";

  if (message === "Trip not found" ||
      message === "Waypoint not found" ||
      message === "Route not found") {
    return res.status(404).json({ error: message });
  }

  if (
    message.includes("required") ||
    message.includes("Invalid") ||
    message.includes("future") ||
    message.includes("positive integer")
  ) {
    return res.status(400).json({ error: message });
  }

  return res.status(500).json({
    error: "Internal server error"
  });
}