import type {
  TripHistoryItem,
  TripHistoryDetails,
  TravelMode,
} from "../types/trip-history.types";

type HistoryTrip = TripHistoryItem | TripHistoryDetails;


// ------------------------------------
// TRIP INFORMATION
// ------------------------------------

export function getTripOrigin(
  trip: HistoryTrip
): string {
  const origin = trip.waypoints.find(
    (waypoint) => waypoint.type === "START"
  );

  return (
    origin?.name ||
    origin?.address ||
    "Starting location unavailable"
  );
}


export function getTripDestination(
  trip: HistoryTrip
): string {
  const destination = trip.waypoints.find(
    (waypoint) => waypoint.type === "DESTINATION"
  );

  return (
    destination?.name ||
    destination?.address ||
    trip.destination
  );
}


export function getTripStopCount(
  trip: HistoryTrip
): number {
  return trip.waypoints.filter(
    (waypoint) => waypoint.type === "STOP"
  ).length;
}


export function getSelectedTripRoute<
  T extends HistoryTrip
>(trip: T): T["routes"][number] | undefined {
  return trip.routes.find(
    (route) => route.isSelected
  );
}


// ------------------------------------
// DISTANCE FORMATTING
// ------------------------------------

export function formatTripDistance(
  distanceMeters?: number | null
): string {
  if (
    distanceMeters == null ||
    !Number.isFinite(distanceMeters) ||
    distanceMeters < 0
  ) {
    return "Unavailable";
  }

  return `${(distanceMeters / 1000).toFixed(2)} km`;
}


// ------------------------------------
// DURATION FORMATTING
// ------------------------------------

export function formatTripDuration(
  durationSeconds?: number | null
): string {
  if (
    durationSeconds == null ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds < 0
  ) {
    return "Unavailable";
  }

  const totalMinutes = Math.ceil(
    durationSeconds / 60
  );

  const hours = Math.floor(
    totalMinutes / 60
  );

  const minutes = totalMinutes % 60;

  if (hours === 0) {
    return `${minutes} min`;
  }

  if (minutes === 0) {
    return `${hours} hr`;
  }

  return `${hours} hr ${minutes} min`;
}


// ------------------------------------
// DATE FORMATTING
// ------------------------------------

export function formatTripDate(
  dateValue?: string | null
): string {
  if (!dateValue) {
    return "Unavailable";
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}


// ------------------------------------
// TRAVEL MODE FORMATTING
// ------------------------------------

export function formatTravelMode(
  travelMode: TravelMode
): string {
  const labels: Record<TravelMode, string> = {
    DRIVE: "Driving",
    WALK: "Walking",
    BICYCLE: "Cycling",
    TRANSIT: "Public transit",
    TWO_WHEELER: "Two-wheeler",
  };

  return labels[travelMode] ?? travelMode;
}

// ------------------------------------
// TRIP DURATION CALCULATIONS
// ------------------------------------

export function getTripTravelDuration(
  trip: HistoryTrip
): number | null {

  const route = getSelectedTripRoute(trip);

  return (
    route?.trafficDurationSeconds ??
    route?.durationSeconds ??
    null
  );
}


export function getTripStopDuration(
  trip: TripHistoryDetails
): number {

  return trip.waypoints
    .filter(
      (waypoint) => waypoint.type === "STOP"
    )
    .reduce(
      (total, waypoint) =>
        total + waypoint.estimatedDurationMinutes,
      0
    );
}


export function getTotalTripDuration(
  trip: TripHistoryDetails
): number | null {

  const travelDuration =
    getTripTravelDuration(trip);

  if (travelDuration === null) {
    return null;
  }

  const stopDurationSeconds =
    getTripStopDuration(trip) * 60;

  return travelDuration + stopDurationSeconds;
}


// ------------------------------------
// WAYPOINT TYPE FORMATTING
// ------------------------------------

export function formatWaypointType(
  type: "START" | "STOP" | "DESTINATION"
): string {

  const labels = {
    START: "Starting location",
    STOP: "Intermediate stop",
    DESTINATION: "Final destination",
  };

  return labels[type];
}