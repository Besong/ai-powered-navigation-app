import {
  Sparkles,
  LocateFixed,
  MapPin,
  AlertCircle,
  LoaderCircle,
  ArrowRight,
} from "lucide-react";

import type {
  UserLocation,
} from "../../hooks/useGeolocation";

interface TripPlanningPanelProps {
  request: string;
  onRequestChange: (value: string) => void;

  location: UserLocation | null;
  locationStatus: string;
  locationError: string | null;
  onRequestLocation: () => void;

  manualOrigin: string;
  onManualOriginChange: (value: string) => void;

  onPlanTrip: () => void;

  isPlanning: boolean;
  planningStatus: string;

  arrivalDeadline: string;
  onArrivalDeadlineChange: (value: string) => void;

  isInteractionLocked?: boolean;

}

const exampleRequests = [
  "Take me to West Edmonton Mall and stop for fuel.",
  "Drive to West Edmonton Mall. Stop for fuel first, then coffee.",
  "Find a coffee shop on my way to the University of Alberta.",
];

export default function TripPlanningPanel({
  request,
  onRequestChange,
  location,
  locationStatus,
  locationError,
  onRequestLocation,
  manualOrigin,
  onManualOriginChange,
  onPlanTrip,
  isPlanning,
  planningStatus,
  arrivalDeadline,
  onArrivalDeadlineChange,
  isInteractionLocked = false
}: TripPlanningPanelProps) {

  const isLocating = locationStatus === "LOADING";

  const isFormLocked =
  isPlanning || isInteractionLocked;

  const canPlan =
    request.trim().length >= 5 &&
    request.trim().length <= 4000 &&
    !isFormLocked;

  return (
    <aside className="w-full bg-white
                      p-5 md:p-6
                      overflow-y-auto">

      <div className="mb-6">
        <h2 className="text-2xl font-bold
                       text-slate-900">
          Plan your journey
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Where would you like to go today?
        </p>
      </div>

      {/* Starting location */}

      <section className="mb-6">

        <h3 className="mb-2 text-sm font-semibold
                       text-slate-700">
          Starting location
        </h3>

        {location ? (
          <div className="rounded-xl border
                          border-blue-200 bg-blue-50 p-3">

            <div className="flex items-center gap-2">

              <MapPin
                size={18}
                className="text-blue-600"
              />

              <span className="text-sm font-medium
                               text-blue-800">
                Current location available
              </span>

            </div>

            <p className="mt-2 text-xs text-slate-600">
              {location.latitude.toFixed(5)},{" "}
              {location.longitude.toFixed(5)}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Accuracy: approximately{" "}
              {Math.round(location.accuracyMeters)} m
            </p>

          </div>
        ) : (
          <button
            onClick={onRequestLocation}
            disabled={isLocating || isFormLocked}
            className="w-full rounded-xl border
                       border-blue-200 bg-blue-50
                       px-4 py-3 text-sm font-medium
                       text-blue-700 flex items-center
                       justify-center gap-2
                       hover:bg-blue-100
                       disabled:opacity-50"
          >
            {isLocating ? (
              <LoaderCircle
                size={18}
                className="animate-spin"
              />
            ) : (
              <LocateFixed size={18} />
            )}

            {isLocating
              ? "Finding your location..."
              : "Use my current location"}
          </button>
        )}

        {locationError && (
          <div className="mt-3 flex items-start
                          gap-2 text-xs text-amber-700">

            <AlertCircle
              size={16}
              className="shrink-0"
            />

            <p>{locationError}</p>
          </div>
        )}

        <label
          htmlFor="manual-origin"
          className="mt-4 mb-2 block text-xs
                     font-medium text-slate-600"
        >
          Or enter a starting address
        </label>

        <input
          id="manual-origin"
          value={manualOrigin}
          disabled={isFormLocked}
          onChange={(event) =>
            onManualOriginChange(event.target.value)
          }
          placeholder="e.g. Downtown Edmonton"
          className="w-full rounded-lg border
                     border-slate-300 px-3 py-2.5
                     text-sm outline-none
                     focus:border-blue-500"
        />

        {manualOrigin.trim() && (
          <p className="mt-1 text-xs text-slate-500">
            Your entered address will override
            the detected location for trip planning.
          </p>
        )}

      </section>

      {/* Natural language input */}

      <section className="mb-6">

        <label
          htmlFor="trip-request"
          className="mb-2 block text-sm font-semibold
                     text-slate-700"
        >
          Describe your trip
        </label>

        <textarea
          id="trip-request"
          disabled={isFormLocked}
          rows={5}
          maxLength={4000}
          value={request}
          onChange={(event) =>
            onRequestChange(event.target.value)
          }
          placeholder="Take me to West Edmonton Mall. Stop for fuel and coffee along the way..."
          className="w-full resize-y rounded-xl
                     border border-slate-300
                     bg-slate-50 p-3 text-sm
                     text-slate-800 outline-none
                     focus:border-blue-500
                     focus:bg-white"
        />

        <p className="mt-1 text-right text-xs
                      text-slate-400">
          {request.length}/4000
        </p>

        <div className="mt-4">

        <label
          htmlFor="arrival-deadline"
          className="mb-2 block text-xs
                    font-medium text-slate-600"
        >
          Arrive before (optional)
        </label>

        <input
          id="arrival-deadline"
          type="datetime-local"
          value={arrivalDeadline}
          disabled={isFormLocked}
          onChange={(event) =>
            onArrivalDeadlineChange(
              event.target.value
            )
          }
          className="w-full rounded-lg border
                    border-slate-300 px-3 py-2.5
                    text-sm outline-none
                    focus:border-blue-500"
        />

      </div>
      {isInteractionLocked && (
        <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
          Your current itinerary is being confirmed or has
          already been confirmed.
        </p>
      )}
        <button
          onClick={onPlanTrip}
          disabled={!canPlan}
          className="mt-3 w-full rounded-xl
                     bg-blue-600 px-4 py-3
                     text-sm font-semibold text-white
                     flex items-center justify-center
                     gap-2 hover:bg-blue-700
                     disabled:opacity-40"
        >
          {isPlanning ? (
        <LoaderCircle
          size={18}
          className="animate-spin"
        />
      ) : (
        <Sparkles size={18} />
      )}

      {planningStatus === "RESOLVING_ORIGIN"
        ? "Resolving starting location..."
        : isPlanning
          ? "Planning your journey..."
          : "Plan trip with AI"}
        </button>

      </section>

      {/* Example requests */}

      <section className="border-t
                          border-slate-200 pt-5">

        <h3 className="mb-3 text-sm font-semibold
                       text-slate-700">
          Try an example
        </h3>

        <div className="space-y-2">

          {exampleRequests.map((example) => (
            <button
              key={example}
              disabled={isPlanning}
              onClick={() =>
                onRequestChange(example)
              }
              className="w-full rounded-lg
                         bg-slate-100 px-3 py-3
                         text-left text-xs
                         text-slate-600
                         flex items-center
                         justify-between gap-3
                         hover:bg-blue-50
                         hover:text-blue-700"
            >
              <span>{example}</span>

              <ArrowRight
                size={15}
                className="shrink-0"
              />
            </button>
          ))}

        </div>
      </section>

    </aside>
  );
}