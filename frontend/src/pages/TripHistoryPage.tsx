import {
  useEffect,
  useState,
} from "react";

import AppHeader from
  "../components/common/AppHeader";


import {
  useTripHistory,
  canDeleteTrip
} from "../hooks/useTripHistory";

import {
  TripHistoryCard,
} from "../components/trips/TripHistoryCard";


import {
  TripDetailsPanel,
} from "../components/trips/TripDetailsPanel";

import {
  DeleteTripDialog,
} from "../components/trips/DeleteTripDialog";

import {
  getTripDestination,
} from "../utils/trip-history.utils";

import type {
  TripHistoryItem,
  TripHistoryDetails,
} from "../types/trip-history.types";


export function TripHistoryPage() {

  const {
  trips,
  selectedTrip,
  error,
  hasLoaded,
  isLoading,
  isFetchingHistory,
  isFetchingDetails,
  isDeleting,
  isEmpty,
  fetchTrips,
  fetchTripDetails,
  deleteTrip,
  clearSelectedTrip,
  clearError,
} = useTripHistory();


  const [
    requestedTripId,
    setRequestedTripId,
  ] = useState<string | null>(null);

  const [
    tripToDelete,
    setTripToDelete,
  ] = useState<
    TripHistoryItem | TripHistoryDetails | null
  >(null);


  const [
    successMessage,
    setSuccessMessage,
  ] = useState<string | null>(null);


  // ------------------------------------
  // INITIAL TRIP HISTORY RETRIEVAL
  // ------------------------------------

  useEffect(() => {
    void fetchTrips();
  }, [fetchTrips]);

  useEffect(() => {

  if (!successMessage) {
    return;
  }

  const timeoutId = window.setTimeout(
    () => {
      setSuccessMessage(null);
    },
    5000
  );

  return () => {
    window.clearTimeout(timeoutId);
  };

}, [successMessage]);



  // ------------------------------------
  // TRIP STATISTICS
  // ------------------------------------

  const totalTrips = trips.length;

  const activeTrips = trips.filter(
    (trip) => trip.status === "ACTIVE"
  ).length;

  const completedTrips = trips.filter(
    (trip) => trip.status === "COMPLETED"
  ).length;


  // ------------------------------------
  // VIEW TRIP DETAILS
  // ------------------------------------

  async function handleViewDetails(
    tripId: string
  ) {

    if (isLoading) {
      return;
    }

    setRequestedTripId(tripId);

    try {
      await fetchTripDetails(tripId);
    } finally {
      setRequestedTripId(null);
    }
  }


  // ------------------------------------
// REQUEST TRIP DELETION
// ------------------------------------

function handleRequestDelete(
  tripId: string
) {

  if (isLoading || tripToDelete) {
    return;
  }

  const trip =
    selectedTrip?.id === tripId
      ? selectedTrip
      : trips.find(
          (item) => item.id === tripId
        );

  if (!trip || !canDeleteTrip(trip)) {
    return;
  }

  clearError();

  setSuccessMessage(null);

  setTripToDelete(trip);
}


// ------------------------------------
// CANCEL TRIP DELETION
// ------------------------------------

function handleCancelDelete() {

  if (isDeleting) {
    return;
  }

  setTripToDelete(null);

  clearError();
}


// ------------------------------------
// CONFIRM TRIP DELETION
// ------------------------------------

async function handleConfirmDelete() {

  if (!tripToDelete || isLoading) {
    return;
  }

  const destination =
    getTripDestination(tripToDelete);

  const deleted = await deleteTrip(
    tripToDelete.id
  );

  if (!deleted) {
    return;
  }

  setTripToDelete(null);

  setSuccessMessage(
    `Trip to ${destination} deleted successfully.`
  );
}

  // ------------------------------------
  // PAGE RENDERING
  // ------------------------------------

  return (

    <div
      className="
        min-h-dvh flex flex-col
        bg-gray-50
      "
    >

      <AppHeader />


      <main
        className="
          flex-1 bg-gray-50
          px-4 py-8 sm:px-6
        "
      >

        <div className="mx-auto max-w-6xl">

          {/* Page header */}

          <header
            className="
              mb-8 flex flex-wrap
              items-center justify-between gap-4
            "
          >

            <div>
              <h1
                className="
                  text-3xl font-bold
                  text-gray-900
                "
              >
                Trip History
              </h1>

              <p className="mt-2 text-gray-600">
                View and manage your previous trips.
              </p>
            </div>


            <button
              type="button"
              disabled={isLoading}
              onClick={() => void fetchTrips()}
              className="
                rounded-lg border border-gray-300
                bg-white px-4 py-2
                text-sm font-medium text-gray-700
                hover:bg-gray-100
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {isFetchingHistory
                ? "Refreshing..."
                : "Refresh history"}
            </button>

          </header>


          {/* Success notification */}

          {successMessage && (

            <div
              role="status"
              className="
                mb-6 rounded-lg
                border border-green-200
                bg-green-50 p-4
              "
            >

              <div
                className="
                  flex items-start
                  justify-between gap-4
                "
              >

                <div>

                  <p
                    className="
                      font-semibold text-green-800
                    "
                  >
                    Trip deleted successfully
                  </p>

                  <p
                    className="
                      mt-1 text-sm text-green-700
                    "
                  >
                    {successMessage}
                  </p>

                </div>


                <button
                  type="button"
                  onClick={() =>
                    setSuccessMessage(null)
                  }
                  className="
                    text-sm font-medium
                    text-green-700 hover:underline
                  "
                >
                  Dismiss
                </button>

              </div>

            </div>

          )}


          {/* Error state */}

          {error && !tripToDelete && (

            <div
              role="alert"
              className="
                mb-6 rounded-lg border
                border-red-200 bg-red-50 p-4
              "
            >

              <div
                className="
                  flex items-start
                  justify-between gap-4
                "
              >

                <div>

                  <p
                    className="
                      font-semibold text-red-800
                    "
                  >
                    Unable to complete request
                  </p>

                  <p
                    className="
                      mt-1 text-sm text-red-700
                    "
                  >
                    {error}
                  </p>

                </div>


                <button
                  type="button"
                  onClick={clearError}
                  className="
                    text-sm font-medium
                    text-red-700 hover:underline
                  "
                >
                  Dismiss
                </button>

              </div>


              {!hasLoaded && (

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void fetchTrips()}
                  className="
                    mt-3 rounded-md bg-red-700
                    px-3 py-2 text-sm text-white
                    disabled:opacity-50
                  "
                >
                  Try again
                </button>

              )}

            </div>

          )}


          {/* Trip statistics */}

          {hasLoaded && (

            <section
              aria-label="Trip statistics"
              className="
                mb-8 grid grid-cols-1 gap-4
                sm:grid-cols-3
              "
            >

              <div
                className="
                  rounded-xl border
                  border-gray-200 bg-white p-5
                "
              >

                <p className="text-sm text-gray-500">
                  Total trips
                </p>

                <p
                  className="
                    mt-2 text-3xl
                    font-bold text-gray-900
                  "
                >
                  {totalTrips}
                </p>

              </div>


              <div
                className="
                  rounded-xl border
                  border-gray-200 bg-white p-5
                "
              >

                <p className="text-sm text-gray-500">
                  Active trips
                </p>

                <p
                  className="
                    mt-2 text-3xl
                    font-bold text-green-700
                  "
                >
                  {activeTrips}
                </p>

              </div>


              <div
                className="
                  rounded-xl border
                  border-gray-200 bg-white p-5
                "
              >

                <p className="text-sm text-gray-500">
                  Completed trips
                </p>

                <p
                  className="
                    mt-2 text-3xl
                    font-bold text-blue-700
                  "
                >
                  {completedTrips}
                </p>

              </div>

            </section>

          )}


          {/* Initial loading state */}

          {!hasLoaded && !error && (

            <section
              aria-busy="true"
              aria-label="Loading trip history"
              className="
                rounded-xl border
                border-gray-200 bg-white
                p-12 text-center
              "
            >

              <div
                className="
                  mx-auto mb-4 h-8 w-8
                  animate-spin rounded-full
                  border-4 border-blue-200
                  border-t-blue-600
                "
              />

              <p
                role="status"
                className="text-gray-600"
              >
                Loading trip history...
              </p>

            </section>

          )}


          {/* Empty history state */}

          {isEmpty && (

            <section
              className="
                rounded-xl border
                border-gray-200 bg-white
                p-12 text-center
              "
            >

              <h2
                className="
                  text-xl font-semibold
                  text-gray-900
                "
              >
                No trips found
              </h2>

              <p
                className="
                  mx-auto mt-2 max-w-md
                  text-sm text-gray-500
                "
              >
                Your confirmed trips will appear
                here once you start planning
                your journeys.
              </p>

            </section>

          )}


          {/* Trip history list */}

          {trips.length > 0 && (

            <section
              aria-label="Previous trips"
              className="
                grid grid-cols-1 gap-5
                lg:grid-cols-2
              "
            >

              {trips.map((trip) => (

                <TripHistoryCard
                  key={trip.id}
                  trip={trip}

                  disabled={
                    isLoading || !!tripToDelete
                  }

                  isViewingDetails={
                    isFetchingDetails &&
                    requestedTripId === trip.id
                  }

                  isDeleting={
                    isDeleting &&
                    tripToDelete?.id === trip.id
                  }

                  onViewDetails={handleViewDetails}

                  onDelete={handleRequestDelete}
                />

              ))}

            </section>

          )}


          {/* Individual trip details */}

          {selectedTrip && (

            <TripDetailsPanel
              key={selectedTrip.id}
              trip={selectedTrip}

              disabled={
                isLoading || !!tripToDelete
              }

              isDeleting={
                isDeleting &&
                tripToDelete?.id === selectedTrip.id
              }

              onClose={clearSelectedTrip}

              onDelete={handleRequestDelete}
            />

          )}


          {/* Trip deletion confirmation */}

          {tripToDelete && (

            <DeleteTripDialog
              key={tripToDelete.id}
              trip={tripToDelete}
              isDeleting={isDeleting}
              error={error}
              onConfirm={handleConfirmDelete}
              onCancel={handleCancelDelete}
            />

          )}

        </div>

      </main>

    </div>

  );
}

export default TripHistoryPage;