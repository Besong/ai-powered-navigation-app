import { Trash2 } from "lucide-react";

import {
  canDeleteTrip,
} from "../../hooks/useTripHistory";

import type {
  TripHistoryItem,
  TripHistoryDetails,
} from "../../types/trip-history.types";


interface DeleteTripButtonProps {
  trip: TripHistoryItem | TripHistoryDetails;

  disabled?: boolean;

  isDeleting?: boolean;

  onDelete: (tripId: string) => void;
}


export function DeleteTripButton({
  trip,
  disabled = false,
  isDeleting = false,
  onDelete,
}: DeleteTripButtonProps) {

  const deletionAllowed = canDeleteTrip(trip);

  const isDisabled =
    disabled ||
    isDeleting ||
    !deletionAllowed;

  return (
    <div>

      <button
        type="button"
        disabled={isDisabled}
        onClick={() => onDelete(trip.id)}
        title={
          deletionAllowed
            ? "Delete trip"
            : "Cancel or complete navigation before deleting this trip."
        }
        className="
          inline-flex items-center
          justify-center gap-2
          rounded-lg border border-red-200
          bg-white px-4 py-2
          text-sm font-medium text-red-600
          transition-colors hover:bg-red-50
          disabled:cursor-not-allowed
          disabled:opacity-50
        "
      >

        {isDeleting ? (

          <span
            className="
              h-4 w-4 animate-spin
              rounded-full border-2
              border-red-200
              border-t-red-600
            "
          />

        ) : (

          <Trash2 size={16} />

        )}

        {isDeleting ? "Deleting..." : "Delete"}

      </button>

      {!deletionAllowed && (

        <p
          className="
            mt-2 max-w-64
            text-xs text-gray-500
          "
        >
          Cancel or complete navigation
          before deleting this trip.
        </p>

      )}

    </div>
  );
}