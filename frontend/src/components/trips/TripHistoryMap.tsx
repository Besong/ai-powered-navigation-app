import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  APIProvider,
  Map,
  AdvancedMarker,
  InfoWindow,
  useMap,
} from "@vis.gl/react-google-maps";

import {
  AlertCircle,
  MapPin,
  Flag,
} from "lucide-react";

import {
  decode,
} from "@googlemaps/polyline-codec";

import {
  appConfig,
} from "../../config/app.config";

import type {
  TripHistoryDetails,
  TripWaypointDetails,
} from "../../types/trip-history.types";

import {
  getSelectedTripRoute,
  formatWaypointType,
  formatTripDuration,
} from "../../utils/trip-history.utils";

import RoutePolyline from "../map/RoutePolyline";


// ------------------------------------
// COMPONENT TYPES
// ------------------------------------

interface TripHistoryMapProps {
  trip: TripHistoryDetails;
}

interface HistoryMarkersProps {
  waypoints: TripWaypointDetails[];
}

interface MapBoundsProps {
  waypoints: TripWaypointDetails[];
  encodedPolyline: string | null;
}


// ------------------------------------
// COORDINATE VALIDATION
// ------------------------------------

function isValidCoordinate(
  latitude: number,
  longitude: number
): boolean {

  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
  );
}


// ------------------------------------
// ROUTE GEOMETRY VALIDATION
// ------------------------------------

function getValidPolyline(
  encodedPolyline?: string | null
): string | null {

  if (!encodedPolyline) {
    return null;
  }

  try {

    const points = decode(encodedPolyline, 5);

    if (
      points.length < 2 ||
      points.some(
        ([latitude, longitude]) =>
          !isValidCoordinate(
            latitude,
            longitude
          )
      )
    ) {
      return null;
    }

    return encodedPolyline;

  } catch {
    return null;
  }
}


// ------------------------------------
// MAP BOUNDS
// ------------------------------------

function HistoryMapBounds({
  waypoints,
  encodedPolyline,
}: MapBoundsProps) {

  const map = useMap();

  useEffect(() => {

    if (!map || encodedPolyline) {
      return;
    }

    if (waypoints.length === 0) {
      return;
    }

    if (waypoints.length === 1) {

      map.setCenter({
        lat: waypoints[0].latitude,
        lng: waypoints[0].longitude,
      });

      map.setZoom(15);

      return;
    }

    const bounds =
      new google.maps.LatLngBounds();

    waypoints.forEach((waypoint) => {

      bounds.extend({
        lat: waypoint.latitude,
        lng: waypoint.longitude,
      });

    });

    map.fitBounds(bounds, 60);

  }, [map, waypoints, encodedPolyline]);

  return null;
}


// ------------------------------------
// HISTORICAL WAYPOINT MARKERS
// ------------------------------------

function HistoryMarkers({
  waypoints,
}: HistoryMarkersProps) {

  const [
    selectedWaypointId,
    setSelectedWaypointId,
  ] = useState<string | null>(null);

  const selectedWaypoint = waypoints.find(
    (waypoint) =>
      waypoint.id === selectedWaypointId
  );

  return (
    <>

      {waypoints.map((waypoint) => (

        <AdvancedMarker
          key={waypoint.id}
          position={{
            lat: waypoint.latitude,
            lng: waypoint.longitude,
          }}
          title={waypoint.name}
          onClick={() =>
            setSelectedWaypointId(waypoint.id)
          }
        >

          <div
            className="
              flex flex-col
              items-center gap-1
            "
          >

            {/* Waypoint name */}

            <div
              className="
                max-w-48 rounded-md
                bg-white px-2 py-1
                text-xs font-medium
                text-slate-700 shadow-md
              "
            >
              {waypoint.type === "STOP"
                ? `${waypoint.sequence}. `
                : ""}

              {waypoint.name}
            </div>


            {/* Waypoint marker */}

            <div
              className={`
                flex h-9 w-9
                items-center justify-center
                rounded-full border-2
                border-white text-white
                shadow-lg

                ${
                  waypoint.type === "START"
                    ? "bg-blue-600"
                    : waypoint.type === "DESTINATION"
                      ? "bg-red-600"
                      : "bg-amber-600"
                }
              `}
            >

              {waypoint.type === "START" ? (

                <MapPin size={18} />

              ) : waypoint.type === "DESTINATION" ? (

                <Flag size={18} />

              ) : (

                <span
                  className="
                    text-sm font-bold
                  "
                >
                  {waypoint.sequence}
                </span>

              )}

            </div>

          </div>

        </AdvancedMarker>

      ))}


      {/* Selected waypoint popup */}

      {selectedWaypoint && (

        <InfoWindow
          position={{
            lat: selectedWaypoint.latitude,
            lng: selectedWaypoint.longitude,
          }}
          onCloseClick={() =>
            setSelectedWaypointId(null)
          }
        >

          <div className="max-w-64 p-2">

            <p
              className="
                text-xs font-medium
                text-slate-500
              "
            >
              {formatWaypointType(
                selectedWaypoint.type
              )}
            </p>

            <h3
              className="
                mt-1 text-sm font-semibold
                text-slate-900
              "
            >
              {selectedWaypoint.name}
            </h3>


            {selectedWaypoint.address && (

              <p
                className="
                  mt-2 text-xs
                  text-slate-600
                "
              >
                {selectedWaypoint.address}
              </p>

            )}


            {selectedWaypoint.type === "STOP" && (

              <p
                className="
                  mt-2 text-xs font-medium
                  text-blue-700
                "
              >
                Estimated stop:{" "}

                {formatTripDuration(
                  selectedWaypoint
                    .estimatedDurationMinutes * 60
                )}
              </p>

            )}


            {selectedWaypoint.notes && (

              <p
                className="
                  mt-2 text-xs
                  text-slate-500
                "
              >
                {selectedWaypoint.notes}
              </p>

            )}

          </div>

        </InfoWindow>

      )}

    </>
  );
}


// ------------------------------------
// TRIP HISTORY MAP
// ------------------------------------

export function TripHistoryMap({
  trip,
}: TripHistoryMapProps) {

  const selectedRoute =
    getSelectedTripRoute(trip);


  const validWaypoints = useMemo(
    () =>

      trip.waypoints
        .filter((waypoint) =>
          isValidCoordinate(
            waypoint.latitude,
            waypoint.longitude
          )
        )
        .sort(
          (first, second) =>
            first.sequence - second.sequence
        ),

    [trip.waypoints]
  );


  const encodedPolyline = useMemo(
    () =>
      getValidPolyline(
        selectedRoute?.encodedPolyline
      ),

    [selectedRoute?.encodedPolyline]
  );


  // ------------------------------------
  // MAP CONFIGURATION FALLBACK
  // ------------------------------------

  if (!appConfig.googleMapsApiKey) {

    return (
      <div
        className="
          flex min-h-80 items-center
          justify-center rounded-xl
          bg-slate-100 p-6
        "
      >

        <div className="max-w-sm text-center">

          <AlertCircle
            size={36}
            className="
              mx-auto mb-3 text-amber-500
            "
          />

          <h3
            className="
              font-semibold text-slate-800
            "
          >
            Google Maps is not configured
          </h3>

          <p
            className="
              mt-2 text-sm text-slate-500
            "
          >
            Add your browser API key to the
            frontend environment configuration.
          </p>

        </div>

      </div>
    );
  }


  // ------------------------------------
  // MISSING MAP DATA FALLBACK
  // ------------------------------------

  if (
    validWaypoints.length === 0 &&
    !encodedPolyline
  ) {

    return (
      <div
        className="
          flex min-h-80 items-center
          justify-center rounded-xl
          bg-slate-100 p-6
        "
      >

        <div className="max-w-sm text-center">

          <MapPin
            size={36}
            className="
              mx-auto mb-3 text-slate-400
            "
          />

          <h3
            className="
              font-semibold text-slate-800
            "
          >
            Route visualization unavailable
          </h3>

          <p
            className="
              mt-2 text-sm text-slate-500
            "
          >
            This trip does not contain valid
            saved route or waypoint coordinates.
          </p>

        </div>

      </div>
    );
  }


  // ------------------------------------
  // DEFAULT MAP CENTER
  // ------------------------------------

  const firstWaypoint = validWaypoints[0];

  const mapCenter = firstWaypoint
    ? {
        lat: firstWaypoint.latitude,
        lng: firstWaypoint.longitude,
      }
    : appConfig.defaultMapCenter;


  // ------------------------------------
  // MAP RENDERING
  // ------------------------------------

  return (
    <div>

      <div
        className="
          relative h-96 w-full
          overflow-hidden rounded-xl
          border border-slate-200
          sm:h-[450px]
        "
      >

        <APIProvider
          apiKey={appConfig.googleMapsApiKey}
        >

          <Map
            defaultCenter={mapCenter}
            defaultZoom={appConfig.defaultMapZoom}
            mapId={appConfig.googleMapId}
            gestureHandling="cooperative"
            disableDefaultUI={false}
            streetViewControl={false}
            mapTypeControl={false}
            fullscreenControl={true}
            style={{
              width: "100%",
              height: "100%",
            }}
          >

            {/* Persisted waypoint markers */}

            <HistoryMarkers
              key={trip.id}
              waypoints={validWaypoints}
            />


            {/* Reuse existing route visualization */}

            {encodedPolyline && (

              <RoutePolyline
                encodedPolyline={encodedPolyline}
              />

            )}


            {/* Fit waypoint bounds when no route exists */}

            <HistoryMapBounds
              waypoints={validWaypoints}
              encodedPolyline={encodedPolyline}
            />

          </Map>

        </APIProvider>

      </div>


      {/* Missing route geometry notification */}

      {!encodedPolyline && (

        <p
          className="
            mt-2 text-xs text-amber-700
          "
        >
          Saved route geometry is unavailable.
          Only stored waypoint locations are displayed.
        </p>

      )}


      {/* Invalid waypoint notification */}

      {validWaypoints.length <
        trip.waypoints.length && (

          <p
            className="
              mt-2 text-xs text-amber-700
            "
          >
            Some waypoint markers could not be
            displayed because their coordinates
            are invalid.
          </p>

        )}


      {/* Map legend */}

      <div
        className="
          mt-4 flex flex-wrap
          items-center gap-x-5 gap-y-2
          text-xs text-slate-600
        "
      >

        <div className="flex items-center gap-2">

          <span
            className="
              h-3 w-3 rounded-full
              bg-blue-600
            "
          />

          Starting location

        </div>


        <div className="flex items-center gap-2">

          <span
            className="
              h-3 w-3 rounded-full
              bg-amber-600
            "
          />

          Intermediate stop

        </div>


        <div className="flex items-center gap-2">

          <span
            className="
              h-3 w-3 rounded-full
              bg-red-600
            "
          />

          Destination

        </div>


        {encodedPolyline && (

          <div className="flex items-center gap-2">

            <span
              className="
                h-1 w-6 rounded-full
                bg-blue-600
              "
            />

            Saved route

          </div>

        )}

      </div>

    </div>
  );
}