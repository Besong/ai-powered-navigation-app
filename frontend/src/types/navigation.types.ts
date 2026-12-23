export type TravelMode =
  | "DRIVE"
  | "WALK"
  | "BICYCLE"
  | "TRANSIT"
  | "TWO_WHEELER";

export type TripStatus =
  | "PLANNED"
  | "ACTIVE"
  | "COMPLETED"
  | "CANCELLED";

export type NavigationSessionStatus =
  | "ACTIVE"
  | "PAUSED"
  | "COMPLETED"
  | "CANCELLED";

export type WaypointType =
  | "START"
  | "STOP"
  | "DESTINATION";

export interface Waypoint {
  id: string;
  type: WaypointType;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  sequence: number;
  estimatedDurationMinutes: number;
}

export interface Route {
  id: string;
  encodedPolyline: string | null;
  distanceMeters: number;
  durationSeconds: number;
  trafficDurationSeconds: number | null;
  provider: string;
  isSelected: boolean;
}

export interface Trip {
  id: string;
  destination: string;
  status: TripStatus;
  travelMode: TravelMode;
  arrivalDeadline: string | null;
  createdAt: string;
  waypoints?: Waypoint[];
  routes?: Route[];
}

export interface NavigationSession {
  id: string;
  tripId: string;
  status: NavigationSessionStatus;

  currentWaypointSequence: number;

  currentLatitude: number | null;
  currentLongitude: number | null;
  currentAccuracyMeters: number | null;

  lastLocationAt: string | null;

  remainingDistanceMeters: number | null;
  remainingDurationSeconds: number | null;

  routeProgressMeters: number;
  distanceFromRouteMeters: number | null;

  offRouteCount: number;
  recalculationCount: number;

  lastRecalculationAt: string | null;
  lastRecalculationAttemptAt: string | null;

  startedAt: string;
  pausedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;

  trip?: Trip;
}

export interface ConfirmTripRequest {
  planId: string;
  confirmed: true;
}

export interface NavigationSessionActionState {
  isLoading: boolean;
  error: string | null;
}

export type NavigationSessionAction =
  | "START"
  | "PAUSE"
  | "RESUME"
  | "CANCEL"
  | "RECOVER";

export type TripConfirmationStatus =
  | "IDLE"
  | "CONFIRMING"
  | "CONFIRMED"
  | "EXPIRED"
  | "ERROR";