import type {
  TripHistoryDetails,
} from "../../types/trip-history.types";

import {
  getTripOrigin,
  getTripDestination,
  getSelectedTripRoute,
  getTripTravelDuration,
  getTripStopDuration,
  getTotalTripDuration,
  formatTripDistance,
  formatTripDuration,
  formatTripDate,
  formatTravelMode,
  formatWaypointType,
} from "../../utils/trip-history.utils";

import {
  TripStatusBadge,
} from "./TripStatusBadge";

import {
  TripHistoryMap,
} from "./TripHistoryMap";

import {
  DeleteTripButton,
} from "./DeleteTripButton";

interface TripDetailsPanelProps {
  trip: TripHistoryDetails;

  disabled?: boolean;

  isDeleting?: boolean;

  onClose: () => void;

  onDelete: (tripId: string) => void;
}


export function TripDetailsPanel({
  trip,
  disabled = false,
  isDeleting = false,
  onClose,
  onDelete,
}: TripDetailsPanelProps) {

  const origin = getTripOrigin(trip);

  const destination = getTripDestination(trip);

  const route = getSelectedTripRoute(trip);

  const travelDuration =
    getTripTravelDuration(trip);

  const stopDuration =
    getTripStopDuration(trip);

  const totalDuration =
    getTotalTripDuration(trip);

  const orderedWaypoints = [
    ...trip.waypoints,
  ].sort(
    (first, second) =>
      first.sequence - second.sequence
  );


  return (
    <section
      aria-label="Trip details"
      className="
        mt-8 rounded-xl border
        border-gray-200 bg-white
        p-5 shadow-sm sm:p-6
      "
    >

      {/* Header */}

      <header
        className="
          mb-6 flex flex-wrap
          items-start justify-between gap-4
        "
      >

        <div>
          <p
            className="
              text-xs font-medium uppercase
              tracking-wide text-gray-500
            "
          >
            Trip Details
          </p>

          <h2
            className="
              mt-1 break-words text-2xl
              font-bold text-gray-900
            "
          >
            {destination}
          </h2>

          <div className="mt-2">
            <TripStatusBadge
              status={trip.status}
              sessionStatus={
                trip.navigationSession?.status
              }
            />
          </div>
        </div>


        <div
          className="
            flex flex-wrap
            items-start gap-2
          "
        >

          <DeleteTripButton
            trip={trip}
            disabled={disabled}
            isDeleting={isDeleting}
            onDelete={onDelete}
          />


          <button
            type="button"
            disabled={disabled}
            onClick={onClose}
            className="
              rounded-lg border
              border-gray-300 px-4 py-2
              text-sm font-medium text-gray-700
              hover:bg-gray-100
              disabled:opacity-50
            "
          >
            Close
          </button>

        </div>

      </header>


      {/* General trip information */}

      <div
        className="
          mb-6 grid grid-cols-1 gap-4
          sm:grid-cols-2
        "
      >

        <div>
          <p className="text-sm text-gray-500">
            Starting location
          </p>

          <p className="mt-1 font-medium">
            {origin}
          </p>
        </div>


        <div>
          <p className="text-sm text-gray-500">
            Destination
          </p>

          <p className="mt-1 font-medium">
            {destination}
          </p>
        </div>


        <div>
          <p className="text-sm text-gray-500">
            Travel mode
          </p>

          <p className="mt-1 font-medium">
            {formatTravelMode(trip.travelMode)}
          </p>
        </div>


        <div>
          <p className="text-sm text-gray-500">
            Created
          </p>

          <p className="mt-1 font-medium">
            {formatTripDate(trip.createdAt)}
          </p>
        </div>


        {trip.startedAt && (
          <div>
            <p className="text-sm text-gray-500">
              Navigation started
            </p>

            <p className="mt-1 font-medium">
              {formatTripDate(trip.startedAt)}
            </p>
          </div>
        )}


        {trip.completedAt && (
          <div>
            <p className="text-sm text-gray-500">
              Completed
            </p>

            <p className="mt-1 font-medium">
              {formatTripDate(trip.completedAt)}
            </p>
          </div>
        )}


        {trip.arrivalDeadline && (
          <div>
            <p className="text-sm text-gray-500">
              Arrival deadline
            </p>

            <p className="mt-1 font-medium">
              {formatTripDate(
                trip.arrivalDeadline
              )}
            </p>
          </div>
        )}

      </div>


      {/* Saved route visualization */}

      <div className="mb-6">

        <h3
          className="
            mb-3 text-lg font-semibold
            text-gray-900
          "
        >
          Saved Route
        </h3>

        <TripHistoryMap trip={trip} />

      </div>


      {/* Route metrics */}

      <div
        className="
          mb-8 grid grid-cols-2
          gap-3 lg:grid-cols-4
        "
      >

        <div
          className="
            rounded-lg bg-gray-50 p-4
          "
        >
          <p className="text-xs text-gray-500">
            Route distance
          </p>

          <p
            className="
              mt-2 text-xl font-bold
              text-gray-900
            "
          >
            {formatTripDistance(
              route?.distanceMeters
            )}
          </p>
        </div>


        <div className="rounded-lg bg-gray-50 p-4">
          <p className="text-xs text-gray-500">
            Estimated travel time
          </p>

          <p
            className="
              mt-2 text-xl font-bold
              text-gray-900
            "
          >
            {formatTripDuration(travelDuration)}
          </p>
        </div>


        <div className="rounded-lg bg-gray-50 p-4">
          <p className="text-xs text-gray-500">
            Estimated stop duration
          </p>

          <p
            className="
              mt-2 text-xl font-bold
              text-gray-900
            "
          >
            {formatTripDuration(stopDuration * 60)}
          </p>
        </div>


        <div className="rounded-lg bg-blue-50 p-4">
          <p className="text-xs text-blue-700">
            Total estimated duration
          </p>

          <p
            className="
              mt-2 text-xl font-bold
              text-blue-900
            "
          >
            {formatTripDuration(totalDuration)}
          </p>
        </div>

      </div>


      {/* Trip itinerary */}

      <div className="mb-6">

        <h3
          className="
            mb-4 text-lg font-semibold
            text-gray-900
          "
        >
          Trip Itinerary
        </h3>


        {orderedWaypoints.length === 0 ? (

          <p className="text-sm text-gray-500">
            No waypoint information is available
            for this trip.
          </p>

        ) : (

          <ol className="space-y-4">

            {orderedWaypoints.map(
              (waypoint, index) => (

                <li
                  key={waypoint.id}
                  className="flex gap-4"
                >

                  {/* Waypoint sequence */}

                  <div
                    className="
                      flex shrink-0 flex-col
                      items-center
                    "
                  >

                    <div
                      className={`
                        flex h-9 w-9
                        items-center justify-center
                        rounded-full text-sm
                        font-semibold text-white

                        ${
                          waypoint.type === "START"
                            ? "bg-green-600"
                            : waypoint.type === "DESTINATION"
                              ? "bg-red-600"
                              : "bg-blue-600"
                        }
                      `}
                    >
                      {waypoint.type === "START"
                        ? "S"
                        : waypoint.type === "DESTINATION"
                          ? "D"
                          : waypoint.sequence}
                    </div>

                    {index <
                      orderedWaypoints.length - 1 && (
                        <div
                          className="
                            mt-2 min-h-8 w-px
                            flex-1 bg-gray-300
                          "
                        />
                      )}

                  </div>


                  {/* Waypoint details */}

                  <div
                    className="
                      min-w-0 flex-1
                      rounded-lg border
                      border-gray-200 p-4
                    "
                  >

                    <p className="text-xs text-gray-500">
                      {formatWaypointType(
                        waypoint.type
                      )}
                    </p>

                    <h4
                      className="
                        mt-1 break-words
                        font-semibold text-gray-900
                      "
                    >
                      {waypoint.name}
                    </h4>


                    {waypoint.address && (
                      <p
                        className="
                          mt-1 break-words
                          text-sm text-gray-600
                        "
                      >
                        {waypoint.address}
                      </p>
                    )}


                    {waypoint.type === "STOP" && (
                      <p
                        className="
                          mt-2 text-sm
                          font-medium text-blue-700
                        "
                      >
                        Estimated stop duration:{" "}
                        {formatTripDuration(
                          waypoint.estimatedDurationMinutes
                            * 60
                        )}
                      </p>
                    )}


                    {waypoint.notes && (
                      <p
                        className="
                          mt-2 break-words
                          text-xs text-gray-500
                        "
                      >
                        {waypoint.notes}
                      </p>
                    )}

                  </div>

                </li>

              )
            )}

          </ol>

        )}

      </div>


      {/* Additional route information */}

      {route && (
        <div
          className="
            rounded-lg border
            border-gray-200 bg-gray-50 p-4
          "
        >

          <p
            className="
              text-sm font-semibold text-gray-700
            "
          >
            Route information
          </p>

          <p className="mt-2 text-sm text-gray-500">
            Provider: {route.provider}
          </p>

          <p className="mt-1 text-sm text-gray-500">
            Route saved:{" "}
            {formatTripDate(route.createdAt)}
          </p>

        </div>
      )}

    </section>
  );
}