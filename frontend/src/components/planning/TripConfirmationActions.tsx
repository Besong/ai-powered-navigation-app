import { useState } from "react";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  LoaderCircle,
  Navigation,
  ShieldCheck,
} from "lucide-react";

import { usePlanExpiration } from "../../hooks/usePlanExpiration";

import type {
  ProposedTripPlan,
} from "../../types/planning.types";

import type {
  Trip,
  TripConfirmationStatus,
} from "../../types/navigation.types";

interface TripConfirmationActionsProps {
  plan: ProposedTripPlan;
  confirmedTrip: Trip | null;
  confirmationStatus: TripConfirmationStatus;
  confirmationError: string | null;
  isConfirming: boolean;
  isStarting: boolean;
  navigationStarted: boolean;
  startError: string | null;
  onConfirm: () => void;
  onStartNavigation: () => void;
}

export default function TripConfirmationActions({
  plan,
  confirmedTrip,
  confirmationStatus,
  confirmationError,
  isConfirming,
  isStarting,
  navigationStarted,
  startError,
  onConfirm,
  onStartNavigation,
}: TripConfirmationActionsProps) {
  const [deadlineAcknowledged, setDeadlineAcknowledged] =
    useState(false);

  const [preferencesAcknowledged, setPreferencesAcknowledged] =
    useState(false);

  const isConfirmed = confirmedTrip?.id === plan.planId;

  const {
    formattedRemainingTime,
    isExpired,
  } = usePlanExpiration(
    isConfirmed ? null : plan.expiresAt
  );

  const deadlineWarning =
    plan.status === "DEADLINE_UNACHIEVABLE";

  const preferenceWarning =
    plan.requiresPreferenceConfirmation === true ||
    (plan.unverifiedPreferences?.length ?? 0) > 0;

  const planExpired =
    isExpired || confirmationStatus === "EXPIRED";

  const canConfirm =
    !isConfirmed &&
    !planExpired &&
    !isConfirming &&
    !isStarting &&
    Boolean(plan.planId) &&
    plan.requiresConfirmation === true &&
    (!deadlineWarning || deadlineAcknowledged) &&
    (!preferenceWarning || preferencesAcknowledged);

  if (isConfirmed) {
    return (
      <section className="mt-5 space-y-3 border-t border-slate-200 pt-4">
        <div
          role="status"
          className="flex items-start gap-3 rounded-lg bg-green-50 p-3 text-green-800"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />

          <div>
            <p className="font-semibold">
              Trip confirmed successfully
            </p>

            <p className="mt-1 text-sm">
              Your approved itinerary has been saved.
            </p>
          </div>
        </div>

        {startError && (
          <div
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {startError}
          </div>
        )}

        <button
          type="button"
          disabled={isStarting || navigationStarted}
          onClick={onStartNavigation}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isStarting ? (
            <>
              <LoaderCircle className="h-5 w-5 animate-spin" />
              Starting navigation...
            </>
          ) : navigationStarted ? (
            <>
              <CheckCircle2 className="h-5 w-5" />
              Navigation started
            </>
          ) : (
            <>
              <Navigation className="h-5 w-5" />
              Start navigation
            </>
          )}
        </button>
      </section>
    );
  }

  return (
    <section className="mt-5 space-y-3 border-t border-slate-200 pt-4">
      <div
        className={`flex items-center gap-2 text-sm ${
          planExpired
            ? "text-red-700"
            : "text-slate-600"
        }`}
      >
        <Clock className="h-4 w-4" />

        {planExpired
          ? "This proposed itinerary has expired."
          : `Plan expires in ${formattedRemainingTime}`}
      </div>

      {planExpired && (
        <div
          role="alert"
          className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800"
        >
          Generate a new itinerary before confirming your trip.
        </div>
      )}

      {deadlineWarning && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
          <div className="mb-2 flex items-center gap-2 font-medium text-amber-800">
            <AlertTriangle className="h-4 w-4" />
            Arrival deadline warning
          </div>

          <label className="flex items-start gap-2 text-sm text-amber-900">
            <input
              type="checkbox"
              checked={deadlineAcknowledged}
              disabled={isConfirming || planExpired}
              onChange={(event) =>
                setDeadlineAcknowledged(
                  event.target.checked
                )
              }
              className="mt-1"
            />

            <span>
              I understand that the estimated arrival is
              later than my requested deadline.
            </span>
          </label>
        </div>
      )}

      {preferenceWarning && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
          <div className="mb-2 flex items-center gap-2 font-medium text-amber-800">
            <AlertTriangle className="h-4 w-4" />
            Unverified preferences
          </div>

          <label className="flex items-start gap-2 text-sm text-amber-900">
            <input
              type="checkbox"
              checked={preferencesAcknowledged}
              disabled={isConfirming || planExpired}
              onChange={(event) =>
                setPreferencesAcknowledged(
                  event.target.checked
                )
              }
              className="mt-1"
            />

            <span>
              I understand that some requested preferences
              could not be verified.
            </span>
          </label>
        </div>
      )}

      {confirmationError && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {confirmationError}
        </div>
      )}

      <button
        type="button"
        disabled={!canConfirm}
        onClick={onConfirm}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isConfirming ? (
          <>
            <LoaderCircle className="h-5 w-5 animate-spin" />
            Confirming trip...
          </>
        ) : (
          <>
            <ShieldCheck className="h-5 w-5" />
            Confirm trip
          </>
        )}
      </button>

      <p className="text-center text-xs text-slate-500">
        Your itinerary will only be saved after
        explicit confirmation.
      </p>
    </section>
  );
}