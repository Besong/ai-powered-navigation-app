export type TripStatus =
  | "PLANNED"
  | "ACTIVE"
  | "COMPLETED"
  | "CANCELLED";

export type TravelMode =
  | "DRIVE"
  | "WALK"
  | "BICYCLE"
  | "TRANSIT"
  | "TWO_WHEELER";

export type WaypointType =
  | "START"
  | "STOP"
  | "DESTINATION";

export type NavigationSessionStatus =
  | "ACTIVE"
  | "PAUSED"
  | "COMPLETED"
  | "CANCELLED";

// Common persisted trip fields
export interface TripHistoryBase {
  id: string;
  userId: string;

  destination: string;
  status: TripStatus;
  travelMode: TravelMode;

  arrivalDeadline: string | null;
  startedAt: string | null;
  completedAt: string | null;

  createdAt: string;
  updatedAt: string;
}

// Waypoint information returned by the list endpoint
export interface TripWaypointSummary {
  id: string;
  type: WaypointType;
  name: string;
  address: string | null;
  sequence: number;
}

// Route information returned by the list endpoint
export interface TripRouteSummary {
  id: string;
  distanceMeters: number;
  durationSeconds: number;
  trafficDurationSeconds: number | null;
  isSelected: boolean;
}

// Associated navigation session
export interface TripNavigationSessionSummary {
  id: string;
  status: NavigationSessionStatus;
}

// Trip history list item
export interface TripHistoryItem extends TripHistoryBase {
  waypoints: TripWaypointSummary[];
  routes: TripRouteSummary[];

  navigationSession:
    | TripNavigationSessionSummary
    | null;
}

// Full waypoint information
export interface TripWaypointDetails
  extends TripWaypointSummary {
  tripId: string;

  placeId: string | null;

  latitude: number;
  longitude: number;

  notes: string | null;
  estimatedDurationMinutes: number;

  createdAt: string;
}

// Full route information
export interface TripRouteDetails
  extends TripRouteSummary {
  tripId: string;

  encodedPolyline: string | null;
  provider: string;

  createdAt: string;
}

// Individual trip details
export interface TripHistoryDetails
  extends TripHistoryBase {
  waypoints: TripWaypointDetails[];
  routes: TripRouteDetails[];

  navigationSession:
    | TripNavigationSessionSummary
    | null;
}

// Backend response contracts
export interface TripHistoryResponse {
  data: TripHistoryItem[];
}

export interface TripDetailsResponse {
  data: TripHistoryDetails;
}

export interface DeleteTripResponse {
  message: string;
}