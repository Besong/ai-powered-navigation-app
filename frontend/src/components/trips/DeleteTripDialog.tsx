import {
  useEffect,
  useRef,
} from "react";

import {
  Trash2,
} from "lucide-react";

import type {
  TripHistoryItem,
  TripHistoryDetails,
} from "../../types/trip-history.types";

import {
  getTripDestination,
} from "../../utils/trip-history.utils";


interface DeleteTripDialogProps {
  trip: TripHistoryItem | TripHistoryDetails;

  isDeleting: boolean;

  error?: string | null;

  onConfirm: () => void;

  onCancel: () => void;
}


export function DeleteTripDialog({
  trip,
  isDeleting,
  error = null,
  onConfirm,
  onCancel,
}: DeleteTripDialogProps) {

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const cancelButtonRef =
    useRef<HTMLButtonElement>(null);

  const destination =
    getTripDestination(trip);


  // ------------------------------------
  // OPEN AND CLEAN UP DIALOG
  // ------------------------------------

  useEffect(() => {

    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    cancelButtonRef.current?.focus();

    return () => {

      if (dialog.open) {
        dialog.close();
      }

    };

  }, []);


  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-trip-title"
      aria-describedby="delete-trip-description"
      aria-busy={isDeleting}
      onCancel={(event) => {

        event.preventDefault();

        if (!isDeleting) {
          onCancel();
        }

      }}
      className="
        fixed inset-0 m-auto
        w-[calc(100%-2rem)] max-w-md
        rounded-2xl border border-gray-200
        bg-white p-6 shadow-xl
        backdrop:bg-black/50
      "
    >

      {/* Warning icon */}

      <div
        className="
          mb-4 flex h-12 w-12
          items-center justify-center
          rounded-full bg-red-100
          text-red-600
        "
      >
        <Trash2 size={24} />
      </div>


      {/* Dialog heading */}

      <h2
        id="delete-trip-title"
        className="
          text-xl font-bold text-gray-900
        "
      >
        Delete trip?
      </h2>


      {/* Deletion description */}

      <div
        id="delete-trip-description"
        className="
          mt-3 space-y-3
          text-sm text-gray-600
        "
      >

        <p>
          You are about to permanently
          delete your saved trip to{" "}

          <strong
            className="
              break-words text-gray-900
            "
          >
            {destination}
          </strong>.
        </p>

        <p>
          The saved trip, associated
          waypoints, route information
          and navigation session will
          be removed.
        </p>

        <p
          className="
            font-medium text-red-700
          "
        >
          This action cannot be undone.
        </p>

      </div>


      {/* Deletion error */}

      {error && (

        <div
          role="alert"
          className="
            mt-4 rounded-lg
            border border-red-200
            bg-red-50 p-3
            text-sm text-red-700
          "
        >
          {error}
        </div>

      )}


      {/* Dialog actions */}

      <div
        className="
          mt-6 flex flex-wrap
          justify-end gap-3
        "
      >

        <button
          ref={cancelButtonRef}
          type="button"
          disabled={isDeleting}
          onClick={onCancel}
          className="
            rounded-lg border
            border-gray-300 px-4 py-2
            text-sm font-medium
            text-gray-700 hover:bg-gray-100
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          Cancel
        </button>


        <button
          type="button"
          disabled={isDeleting}
          onClick={onConfirm}
          className="
            inline-flex items-center
            justify-center gap-2
            rounded-lg bg-red-600
            px-4 py-2 text-sm
            font-medium text-white
            hover:bg-red-700
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >

          {isDeleting && (

            <span
              className="
                h-4 w-4 animate-spin
                rounded-full border-2
                border-white/40
                border-t-white
              "
            />

          )}

          {isDeleting
            ? "Deleting..."
            : "Delete trip"}

        </button>

      </div>

    </dialog>
  );
}