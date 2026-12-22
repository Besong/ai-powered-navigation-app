export interface GeoCoordinate {
  latitude: number;
  longitude: number;
}

const EARTH_RADIUS_METERS = 6371000;

export function toRadians(
  degrees: number
): number {
  return degrees * Math.PI / 180;
}

export function toDegrees(
  radians: number
): number {
  return radians * 180 / Math.PI;
}

// Calculate the geographical distance between two points.
export function haversineDistance(
  first: GeoCoordinate,
  second: GeoCoordinate
): number {
  const lat1 = toRadians(first.latitude);
  const lat2 = toRadians(second.latitude);

  const deltaLatitude = toRadians(
    second.latitude - first.latitude
  );

  const deltaLongitude = toRadians(
    second.longitude - first.longitude
  );

  const a =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(deltaLongitude / 2) ** 2;

  const boundedA = Math.max(
    0,
    Math.min(1, a)
  );

  const c =
    2 * Math.atan2(
      Math.sqrt(boundedA),
      Math.sqrt(1 - boundedA)
    );

  return EARTH_RADIUS_METERS * c;
}

// Normalize longitude differences.
function normalizeLongitude(
  longitude: number
): number {
  return ((longitude + 540) % 360) - 180;
}

// Project a location onto a route segment.
export function projectPointOntoSegment(
  point: GeoCoordinate,
  start: GeoCoordinate,
  end: GeoCoordinate
) {
  const referenceLatitude = toRadians(
    point.latitude
  );

  const longitudeScale =
    EARTH_RADIUS_METERS *
    Math.cos(referenceLatitude);

  const ax =
    toRadians(
      normalizeLongitude(
        start.longitude - point.longitude
      )
    ) * longitudeScale;

  const ay =
    toRadians(
      start.latitude - point.latitude
    ) * EARTH_RADIUS_METERS;

  const bx =
    toRadians(
      normalizeLongitude(
        end.longitude - point.longitude
      )
    ) * longitudeScale;

  const by =
    toRadians(
      end.latitude - point.latitude
    ) * EARTH_RADIUS_METERS;

  const dx = bx - ax;
  const dy = by - ay;

  const segmentLengthSquared =
    dx * dx + dy * dy;

  const fraction =
    segmentLengthSquared === 0
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            -(ax * dx + ay * dy) /
              segmentLengthSquared
          )
        );

  const projectedX = ax + fraction * dx;
  const projectedY = ay + fraction * dy;

  return {
    distanceMeters: Math.sqrt(
      projectedX ** 2 + projectedY ** 2
    ),

    fraction,
  };
}