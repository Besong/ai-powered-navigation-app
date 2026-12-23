import type {
  TripHistoryItem,
} from "../../types/trip-history.types";

import {
  getTripOrigin,
  getTripDestination,
  getTripStopCount,
  getSelectedTripRoute,
  formatTripDistance,
  formatTripDuration,
  formatTripDate,
  formatTravelMode,
} from "../../utils/trip-history.utils";

import {
  TripStatusBadge,
} from "./TripStatusBadge";

import {
  DeleteTripButton,
} from "./DeleteTripButton";

interface TripHistoryCardProps {
  trip: TripHistoryItem;

  disabled?: boolean;

  isViewingDetails?: boolean;

  isDeleting?: boolean;

  onViewDetails: (tripId: string) => void;

  onDelete: (tripId: string) => void;
}


export function TripHistoryCard({
  trip,
  disabled = false,
  isViewingDetails = false,
  isDeleting = false,
  onViewDetails,
  onDelete,
}: TripHistoryCardProps) {

  const origin = getTripOrigin(trip);

  const destination = getTripDestination(trip);

  const stopCount = getTripStopCount(trip);

  const route = getSelectedTripRoute(trip);

  const duration =
    route?.trafficDurationSeconds ??
    route?.durationSeconds;

  return (
    <article
      className="
        rounded-xl border border-gray-200
        bg-white p-5 shadow-sm
        transition-shadow hover:shadow-md
      "
    >

      {/* Trip date and status */}

      <div
        className="
          mb-4 flex flex-wrap
          items-center justify-between gap-2
        "
      >
        <p className="text-xs text-gray-500">
          {formatTripDate(trip.createdAt)}
        </p>

        <TripStatusBadge
          status={trip.status}
          sessionStatus={
            trip.navigationSession?.status
          }
        />
      </div>


      {/* Starting location */}

      <div className="mb-3">
        <p
          className="
            text-xs font-medium
            uppercase tracking-wide
            text-gray-500
          "
        >
          Starting location
        </p>

        <p
          className="
            mt-1 break-words
            text-sm text-gray-700
          "
        >
          {origin}
        </p>
      </div>


      {/* Destination */}

      <div className="mb-4">
        <p
          className="
            text-xs font-medium
            uppercase tracking-wide
            text-gray-500
          "
        >
          Destination
        </p>

        <h2
          className="
            mt-1 break-words
            text-lg font-semibold text-gray-900
          "
        >
          {destination}
        </h2>
      </div>


      {/* Route metrics */}

      <div
        className="
          grid grid-cols-1 gap-4
          border-y border-gray-100 py-4
          sm:grid-cols-3
        "
      >

        <div>
          <p className="text-xs text-gray-500">
            Distance
          </p>

          <p
            className="
              mt-1 text-sm
              font-semibold text-gray-900
            "
          >
            {formatTripDistance(
              route?.distanceMeters
            )}
          </p>
        </div>


        <div>
          <p className="text-xs text-gray-500">
            Travel time
          </p>

          <p
            className="
              mt-1 text-sm
              font-semibold text-gray-900
            "
          >
            {formatTripDuration(duration)}
          </p>
        </div>


        <div>
          <p className="text-xs text-gray-500">
            Intermediate stops
          </p>

          <p
            className="
              mt-1 text-sm
              font-semibold text-gray-900
            "
          >
            {stopCount}
          </p>
        </div>

      </div>


      {/* Arrival deadline */}

      {trip.arrivalDeadline && (
        <div
          className="
            mt-4 rounded-lg
            bg-blue-50 p-3
          "
        >
          <p
            className="
              text-xs font-medium text-blue-700
            "
          >
            Arrival deadline
          </p>

          <p className="mt-1 text-sm text-blue-900">
            {formatTripDate(
              trip.arrivalDeadline
            )}
          </p>
        </div>
      )}


      {/* Footer */}

      <div
        className="
          mt-4 flex flex-wrap
          items-start justify-between gap-3
        "
      >

        <span className="text-sm text-gray-500">
          {formatTravelMode(trip.travelMode)}
        </span>


        <div
          className="
            flex flex-wrap
            items-start gap-2
          "
        >

          <button
            type="button"
            disabled={disabled || isViewingDetails}
            onClick={() => onViewDetails(trip.id)}
            className="
              rounded-lg bg-blue-600
              px-4 py-2 text-sm font-medium
              text-white transition-colors
              hover:bg-blue-700
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            {isViewingDetails
              ? "Loading details..."
              : "View details"}
          </button>


          <DeleteTripButton
            trip={trip}
            disabled={disabled}
            isDeleting={isDeleting}
            onDelete={onDelete}
          />

        </div>

      </div>

    </article>
  );
}