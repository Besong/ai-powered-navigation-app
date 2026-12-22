import { rateLimit, ipKeyGenerator } from "express-rate-limit";
import type { Request } from "express";

function readPositiveInteger(
  name: string,
  defaultValue: number
): number {
  const value = Number(
    process.env[name] ?? defaultValue
  );

  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(
      `${name} must be a positive integer.`
    );
  }

  return value;
}

const windowMs = readPositiveInteger(
  "RATE_LIMIT_WINDOW_MS",
  60000
);

function getUserRateLimitKey(req: Request): string {
  const authenticatedRequest = req as Request & {
    user?: {
      id?: string;
      sub?: string;
      userId?: string;
    };
  };

  const userId =
    authenticatedRequest.user?.id ??
    authenticatedRequest.user?.sub ??
    authenticatedRequest.user?.userId;

  if (userId) {
    return `user:${userId}`;
  }

  return `ip:${ipKeyGenerator(req.ip ?? req.socket.remoteAddress ?? "unknown")}`;
}

function createApiRateLimiter(
  maxRequests: number,
  userBased = false
) {
  return rateLimit({
    windowMs,
    limit: maxRequests,

    standardHeaders: "draft-7",
    legacyHeaders: false,

    ...(userBased
      ? { keyGenerator: getUserRateLimitKey }
      : {}),

    handler: (_req, res) => {
      res.status(429).json({
        error: "Too many requests",
        code: "RATE_LIMIT_EXCEEDED",
        message:
          "You have exceeded the allowed request limit. Please try again later."
      });
    }
  });
}

export const generalApiRateLimiter =
  createApiRateLimiter(
    readPositiveInteger(
      "GENERAL_API_RATE_LIMIT",
      120
    )
  );

export const aiPlanningRateLimiter =
  createApiRateLimiter(
    readPositiveInteger(
      "AI_PLANNING_RATE_LIMIT",
      10
    ),
    true
  );

export const geocodingRateLimiter =
  createApiRateLimiter(
    readPositiveInteger(
      "GEOCODING_RATE_LIMIT",
      30
    ),
    true
  );

export const nearbyPlacesRateLimiter =
  createApiRateLimiter(
    readPositiveInteger(
      "NEARBY_PLACES_RATE_LIMIT",
      30
    ),
    true
  );

export const routeComputationRateLimiter =
  createApiRateLimiter(
    readPositiveInteger(
      "ROUTE_COMPUTATION_RATE_LIMIT",
      30
    ),
    true
  );

export const tripConfirmationRateLimiter =
  createApiRateLimiter(
    readPositiveInteger(
      "TRIP_CONFIRMATION_RATE_LIMIT",
      20
    ),
    true
  );

  export const navigationLocationRateLimiter =
  rateLimit({
    windowMs: 60 * 1000,

    limit: readPositiveInteger(
      "NAVIGATION_LOCATION_RATE_LIMIT",
      30
    ),

    standardHeaders: "draft-7",

    legacyHeaders: false,

    keyGenerator: (req) => {
      return req.user?.id
        ? `user:${req.user.id}`
        : ipKeyGenerator(
            req.ip ?? "unknown"
          );
    },

    handler: (_req, res) => {
      return res.status(429).json({
        error: "Too many requests",

        code: "RATE_LIMIT_EXCEEDED",

        message:
          "Too many navigation location updates. Please try again later.",
      });
    },
  });

  export const routeRecalculationRateLimiter =
  rateLimit({
    windowMs: 60 * 1000,

    limit: readPositiveInteger(
      "NAVIGATION_RECALCULATION_RATE_LIMIT",
      5
    ),

    standardHeaders: "draft-7",

    legacyHeaders: false,

    keyGenerator: (req) => {
      return req.user?.id
        ? `user:${req.user.id}`
        : ipKeyGenerator(
            req.ip ?? "unknown"
          );
    },

    handler: (_req, res) => {
      return res.status(429).json({
        error: "Too many requests",

        code: "RATE_LIMIT_EXCEEDED",

        message:
          "Too many route recalculation requests. Please try again later.",
      });
    },
  });
