import { randomUUID } from "node:crypto";

import type {
  VerifiedPlace,
} from "../agent/navigation-tool.registry.js";

import type {
  computeRoute,
} from "./compute-route.service.js";

import type {
  TripIntent,
} from "../agent/trip-intent.schemas.js";

type ComputedRoute = Awaited<
  ReturnType<typeof computeRoute>
>["routes"][number];

export interface ConfirmableTripPlan {
  status: "READY" | "DEADLINE_UNACHIEVABLE";

  message: string;

  travelMode: TripIntent["travelMode"];

  origin: VerifiedPlace;

  destination: VerifiedPlace;

  stops: Array<
    VerifiedPlace & {
      estimatedDurationMinutes: number;
    }
  >;

  route: ComputedRoute;

  totalStopDurationMinutes: number;

  estimatedTotalDurationSeconds: number;

  arrivalDeadline?: string | null;

  unverifiedPreferences?: Array<{
    stopIndex: number;
    preference: string;
    verified: boolean;
  }>;

  requiresPreferenceConfirmation?: boolean;
}

export function isConfirmableTripPlan(
  result: unknown
): result is ConfirmableTripPlan {

  if (!result || typeof result !== "object") {
    return false;
  }

  return (
    "status" in result &&
    (
      result.status === "READY" ||
      result.status === "DEADLINE_UNACHIEVABLE"
    ) &&
    "origin" in result &&
    "destination" in result &&
    "stops" in result &&
    Array.isArray(result.stops) &&
    "route" in result &&
    "travelMode" in result
  );
}

type PendingPlanStatus =
  | "PENDING"
  | "CONFIRMING"
  | "CONFIRMED";

interface PendingTripPlan {
  planId: string;
  userId: string;
  plan: ConfirmableTripPlan;
  createdAt: number;
  expiresAt: number;
  status: PendingPlanStatus;
  tripId?: string;
}

export class TripConfirmationError extends Error {
  constructor(
    public readonly code: string,
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "TripConfirmationError";
  }
}

const PLAN_TTL_MS = 10 * 60 * 1000;

const MAX_PENDING_PLANS = 1000;

const pendingPlans = new Map<
  string,
  PendingTripPlan
>();

/**
 * Prevent expired proposals from accumulating indefinitely
 */
function removeExpiredPlans(): void {
  const now = Date.now();

  for (const [planId, entry] of pendingPlans) {
    if (
      entry.expiresAt <= now &&
      entry.status !== "CONFIRMING"
    ) {
      pendingPlans.delete(planId);
    }
  }
}

/**
 * 
 * Store a validated plan against an authenticated user
 */
export function createPendingTripPlan(
  userId: string,
  plan: ConfirmableTripPlan
) {
  removeExpiredPlans();

  if (pendingPlans.size >= MAX_PENDING_PLANS) {
    throw new TripConfirmationError(
      "PENDING_PLAN_CAPACITY_REACHED",
      503,
      "Temporary trip planning storage is full."
    );
  }

  const planId = randomUUID();
  const createdAt = Date.now();
  const expiresAt = createdAt + PLAN_TTL_MS;

  pendingPlans.set(planId, {
    planId,
    userId,
    plan: structuredClone(plan),
    createdAt,
    expiresAt,
    status: "PENDING",
  });

  return {
    planId,
    requiresConfirmation: true,
    expiresAt: new Date(expiresAt).toISOString(),
  };
}

/**
 * 
 * Verify ownership, expiration and confirmation status
 */
export function acquirePendingTripPlan(
  planId: string,
  userId: string
): ConfirmableTripPlan {
  const entry = pendingPlans.get(planId);

  // Do not reveal whether another user's plan exists.
  if (!entry || entry.userId !== userId) {
    throw new TripConfirmationError(
      "PLAN_NOT_FOUND",
      404,
      "The requested trip plan was not found."
    );
  }

  if (entry.status === "CONFIRMED") {
    throw new TripConfirmationError(
      "PLAN_ALREADY_CONFIRMED",
      409,
      "This trip plan has already been confirmed."
    );
  }

  if (entry.status === "CONFIRMING") {
    throw new TripConfirmationError(
      "PLAN_CONFIRMATION_IN_PROGRESS",
      409,
      "This trip plan is currently being confirmed."
    );
  }

  if (entry.expiresAt <= Date.now()) {
    pendingPlans.delete(planId);

    throw new TripConfirmationError(
      "PLAN_EXPIRED",
      410,
      "The trip plan has expired. Generate a new plan."
    );
  }

  entry.status = "CONFIRMING";

  return structuredClone(entry.plan);
}

/**
 * 
 * Prevent the same plan from being saved twice
 */
export function markTripPlanConfirmed(
  planId: string,
  tripId: string
): void {
  const entry = pendingPlans.get(planId);

  if (entry?.status === "CONFIRMING") {
    entry.status = "CONFIRMED";
    entry.tripId = tripId;
  }
}

/**
 * 
 * Allow confirmation to be retried after a known persistence failure
 */
export function releasePendingTripPlan(
  planId: string
): void {
  const entry = pendingPlans.get(planId);

  if (entry?.status === "CONFIRMING") {
    entry.status = "PENDING";
  }
}