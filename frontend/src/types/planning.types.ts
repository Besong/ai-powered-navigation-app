import type { Coordinates } from "./api.types";
import type { TravelMode } from "./navigation.types";

export interface TripPlanningRequest {
  request: string;
  currentLocation?: Coordinates;
  arrivalDeadline?: string;
}

export interface PlannedPlace extends Coordinates {
  placeId: string | null;
  name: string;
  address: string | null;
  category?: string | null;
}

export interface PlannedStop extends PlannedPlace {
  estimatedDurationMinutes: number;
}

export interface RouteLeg {
  distanceMeters: number;
  durationSeconds: number;
  staticDurationSeconds?: number;
}

export interface ComputedRoute {
  encodedPolyline: string;
  distanceMeters: number;
  durationSeconds: number;
  staticDurationSeconds?: number;
  routeLabels?: string[];
  legs?: RouteLeg[];
  provider: string;
}

export interface DeadlineAssessment {
  feasible: boolean;
  estimatedArrivalAt?: string;
  arrivalDeadline?: string;
  bufferSeconds?: number;
}

export interface ClarificationResponse {
  status: "NEEDS_CLARIFICATION";
  message: string;
  clarificationQuestion: string;
}

export interface ProposedTripPlan {
  status: "READY" | "DEADLINE_UNACHIEVABLE";

  message: string;
  travelMode: TravelMode;

  origin: PlannedPlace;
  destination: PlannedPlace;
  stops: PlannedStop[];

  route: ComputedRoute;

  totalStopDurationMinutes: number;
  estimatedTotalDurationSeconds: number;

  estimatedArrivalAt?: string;
  arrivalDeadline?: string | null;
  deadlineAssessment?: DeadlineAssessment | null;

  unverifiedPreferences?: string[];
  requiresPreferenceConfirmation?: boolean;

  planId: string;
  requiresConfirmation: boolean;
  expiresAt: string;
}

export type TripPlanningResponse =
  | ClarificationResponse
  | ProposedTripPlan;