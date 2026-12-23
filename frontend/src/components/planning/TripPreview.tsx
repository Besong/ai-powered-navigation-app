import {
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Fuel,
  Coffee,
  Flag,
  Clock,
  Route,
} from "lucide-react";

import type {
  ProposedTripPlan,
} from "../../types/planning.types";

import {
  formatDistance,
  formatDuration,
  formatArrivalTime,
} from "../../utils/formatters";

interface TripPreviewProps {
  plan: ProposedTripPlan;
  onConfirm?: () => void;
}

export default function TripPreview({
  plan,
  onConfirm,
}: TripPreviewProps) {

  const selectedRoute = plan.route;

  if (!selectedRoute) {
    return (
      <p className="p-5 text-sm text-red-600">
        No valid route was returned.
      </p>
    );
  }

  const deadlineUnachievable =
    plan.status === "DEADLINE_UNACHIEVABLE";

  const arrivalTime =
    plan.estimatedArrivalAt ??
    plan.deadlineAssessment?.estimatedArrivalAt ??
    new Date(
      Date.now() +
      plan.estimatedTotalDurationSeconds * 1000
    ).toISOString();

  return (
    <section className="border-t border-slate-200
                        bg-white p-5 md:p-6">

      <div className="mb-4 flex items-center gap-2">

        {deadlineUnachievable ? (
          <AlertTriangle
            size={22}
            className="text-amber-600"
          />
        ) : (
          <CheckCircle2
            size={22}
            className="text-green-600"
          />
        )}

        <h2 className="text-lg font-bold
                       text-slate-900">
          Your proposed itinerary
        </h2>

      </div>

      <p className="mb-5 text-sm text-slate-600">
        {plan.message}
      </p>

      {deadlineUnachievable && (
        <div className="mb-5 rounded-xl border
                        border-amber-200
                        bg-amber-50 p-3
                        text-sm text-amber-800">
          Your requested arrival deadline may
          not be achievable with the current
          itinerary.
        </div>
      )}

      {Boolean(plan.unverifiedPreferences?.length) && (
        <div className="mb-5 rounded-xl border
                        border-amber-200
                        bg-amber-50 p-3
                        text-sm text-amber-800">

          <p className="font-semibold">
            Unverified preferences
          </p>

          <ul className="mt-2 list-disc pl-5">
            {plan.unverifiedPreferences?.map(
              (preference, index) => (
                <li key={index}>{preference}</li>
              )
            )}
          </ul>

        </div>
      )}

      <div className="space-y-5">

        {/* Origin */}

        <div className="flex items-start gap-3">

          <div className="rounded-full bg-blue-100
                          p-2 text-blue-600">
            <MapPin size={18} />
          </div>

          <div>
            <p className="text-xs text-slate-500">
              Starting location
            </p>

            <p className="text-sm font-semibold
                          text-slate-800">
              {plan.origin.name}
            </p>

            {plan.origin.address && (
              <p className="text-xs text-slate-500">
                {plan.origin.address}
              </p>
            )}
          </div>

        </div>

        {/* Intermediate stops */}

        {plan.stops.map((stop, index) => (
          <div
            key={`${stop.placeId}-${index}`}
            className="flex items-start gap-3"
          >
            <div className="rounded-full
                            bg-amber-100 p-2
                            text-amber-700">

              {stop.category === "fuel_station" ? (
                <Fuel size={18} />
              ) : stop.category === "coffee_shop" ? (
                <Coffee size={18} />
              ) : (
                <MapPin size={18} />
              )}

            </div>

            <div className="flex-1">
              <p className="text-xs text-slate-500">
                Stop {index + 1}
              </p>

              <p className="text-sm font-semibold
                            text-slate-800">
                {stop.name}
              </p>

              {stop.address && (
                <p className="text-xs text-slate-500">
                  {stop.address}
                </p>
              )}

              <p className="mt-1 text-xs
                            font-medium text-amber-700">
                Estimated stop:{" "}
                {stop.estimatedDurationMinutes} min
              </p>
            </div>

          </div>
        ))}

        {/* Destination */}

        <div className="flex items-start gap-3">

          <div className="rounded-full bg-red-100
                          p-2 text-red-600">
            <Flag size={18} />
          </div>

          <div>
            <p className="text-xs text-slate-500">
              Destination
            </p>

            <p className="text-sm font-semibold
                          text-slate-800">
              {plan.destination.name}
            </p>

            {plan.destination.address && (
              <p className="text-xs text-slate-500">
                {plan.destination.address}
              </p>
            )}
          </div>

        </div>

      </div>

      {/* Journey statistics */}

      <div className="mt-6 grid grid-cols-2
                      gap-3 rounded-xl
                      bg-slate-100 p-4">

        <div>
          <div className="flex items-center gap-1
                          text-xs text-slate-500">
            <Route size={14} />
            Distance
          </div>

          <p className="mt-1 text-lg font-bold
                        text-slate-900">
            {formatDistance(
              selectedRoute.distanceMeters
            )}
          </p>
        </div>

        <div>
          <div className="flex items-center gap-1
                          text-xs text-slate-500">
            <Clock size={14} />
            Total duration
          </div>

          <p className="mt-1 text-lg font-bold
                        text-slate-900">
            {formatDuration(
              plan.estimatedTotalDurationSeconds
            )}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">
            Travel time
          </p>

          <p className="mt-1 text-sm font-semibold">
            {formatDuration(
              selectedRoute.durationSeconds
            )}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">
            Stop duration
          </p>

          <p className="mt-1 text-sm font-semibold">
            {plan.totalStopDurationMinutes} min
          </p>
        </div>

        <div className="col-span-2 border-t
                        border-slate-200 pt-3">

          <p className="text-xs text-slate-500">
            Estimated arrival
          </p>

          <p className="mt-1 text-xl font-bold
                        text-slate-900">
            {formatArrivalTime(arrivalTime)}
          </p>

        </div>

      </div>

      <button
        onClick={onConfirm}
        disabled={!onConfirm || !plan.planId}
        className="mt-5 w-full rounded-xl
                   bg-green-600 px-4 py-3
                   text-sm font-semibold text-white
                   hover:bg-green-700
                   disabled:opacity-50"
      >
        Confirm trip
      </button>

      {!onConfirm && (
        <p className="mt-2 text-center
                      text-xs text-slate-500">
          Trip confirmation will be enabled
          in Milestone 8.4.
        </p>
      )}

    </section>
  );
}