import polylineCodec from "@googlemaps/polyline-codec";

const { decode } = polylineCodec;

import {
  haversineDistance,
  projectPointOntoSegment,
} from "../utils/geospatial.utils.js";

import type {
  GeoCoordinate,
} from "../utils/geospatial.utils.js";

import {
  NavigationSessionError,
} from "./navigation-session.errors.js";

export function decodeRoutePolyline(
  encodedPolyline: string
): GeoCoordinate[] {
  try {
    const decoded = decode(
      encodedPolyline,
      5
    );

    const coordinates = decoded.map(
      ([latitude, longitude]) => ({
        latitude,
        longitude,
      })
    );

    const validCoordinates =
      coordinates.length >= 2 &&
      coordinates.every(
        (coordinate) =>
          Number.isFinite(coordinate.latitude) &&
          Number.isFinite(coordinate.longitude) &&
          coordinate.latitude >= -90 &&
          coordinate.latitude <= 90 &&
          coordinate.longitude >= -180 &&
          coordinate.longitude <= 180
      );

    if (!validCoordinates) {
      throw new Error("Invalid route coordinates");
    }

    return coordinates;

  } catch {
    throw new NavigationSessionError(
      "INVALID_ROUTE_GEOMETRY",
      409,
      "The selected route geometry could not be decoded."
    );
  }
}

export function analyzeRoutePosition(
  location: GeoCoordinate,
  routeCoordinates: GeoCoordinate[],
  previousProgressMeters: number
) {
  let totalGeometryLengthMeters = 0;

  const candidates: Array<{
    distanceMeters: number;
    progressMeters: number;
    segmentIndex: number;
  }> = [];

  for (
    let index = 0;
    index < routeCoordinates.length - 1;
    index++
  ) {
    const start = routeCoordinates[index];
    const end = routeCoordinates[index + 1];

    if (!start || !end) {
      continue;
    }

    const segmentLengthMeters =
      haversineDistance(start, end);

    const projection =
      projectPointOntoSegment(
        location,
        start,
        end
      );

    candidates.push({
      distanceMeters:
        projection.distanceMeters,

      progressMeters:
        totalGeometryLengthMeters +
        projection.fraction *
          segmentLengthMeters,

      segmentIndex: index,
    });

    totalGeometryLengthMeters +=
      segmentLengthMeters;
  }

  if (
    candidates.length === 0 ||
    totalGeometryLengthMeters <= 0
  ) {
    throw new NavigationSessionError(
      "INVALID_ROUTE_GEOMETRY",
      409,
      "The selected route has no usable segments."
    );
  }

  const nearestDistanceMeters =
    candidates.reduce(
      (minimum, candidate) =>
        Math.min(
          minimum,
          candidate.distanceMeters
        ),
      Infinity
    );

  // Prefer continuity when several route segments
  // are geographically close to the same location.
  const plausibleCandidates =
    candidates.filter(
      (candidate) =>
        candidate.distanceMeters <=
        nearestDistanceMeters + 15
    );

  plausibleCandidates.sort(
    (first, second) =>
      Math.abs(
        first.progressMeters -
        previousProgressMeters
      ) -
      Math.abs(
        second.progressMeters -
        previousProgressMeters
      )
  );

  const selectedCandidate =
    plausibleCandidates[0];

  if (!selectedCandidate) {
    throw new NavigationSessionError(
      "INVALID_ROUTE_GEOMETRY",
      409,
      "The route position could not be determined."
    );
  }

  return {
    distanceFromRouteMeters:
      nearestDistanceMeters,

    projectedProgressMeters:
      selectedCandidate.progressMeters,

    nearestSegmentIndex:
      selectedCandidate.segmentIndex,

    totalGeometryLengthMeters,
  };
}