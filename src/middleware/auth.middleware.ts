import type { Request, Response, NextFunction } from "express";
import { jwtVerify } from "jose";

function unauthorized(res: Response) {
  return res.status(401).json({
    error: "Unauthorized",
    message: "A valid authentication token is required.",
  });
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return unauthorized(res);
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    return unauthorized(res);
  }

  const secret = process.env.JWT_SECRET;
  const issuer = process.env.JWT_ISSUER;
  const audience = process.env.JWT_AUDIENCE;

  if (!secret || !issuer || !audience) {
    return next(new Error("JWT authentication configuration is missing."));
  }

  try {
    const secretKey = new TextEncoder().encode(secret);

    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ["HS256"],
      issuer,
      audience,
    });

    if (typeof payload.sub !== "string" || !payload.sub.trim()) {
      return unauthorized(res);
    }

    req.user = {
      id: payload.sub,
    };

    next();
  } catch {
    return unauthorized(res);
  }
}