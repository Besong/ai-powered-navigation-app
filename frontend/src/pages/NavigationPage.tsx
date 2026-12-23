import { useState } from "react";
import { AlertCircle } from "lucide-react";

import AppHeader from
  "../components/common/AppHeader";

import NavigationMap from
  "../components/map/NavigationMap";

import TripPlanningPanel from
  "../components/planning/TripPlanningPanel";

import TripPreview from
  "../components/planning/TripPreview";

import ClarificationPanel from
  "../components/planning/ClarificationPanel";

import { useGeolocation } from
  "../hooks/useGeolocation";

import { useTripPlanning } from
  "../hooks/useTripPlanning";

export default function NavigationPage() {
  const [request, setRequest] = useState("");

  const [manualOrigin, setManualOrigin] =
    useState("");

  const [arrivalDeadline, setArrivalDeadline] =
    useState("");

  const [validationError, setValidationError] =
    useState<string | null>(null);

  const {
    location,
    status: locationStatus,
    error: locationError,
    requestLocation,
  } = useGeolocation();

  const {
    status: planningStatus,
    plan,
    clarification,
    error: planningError,
    isLoading,
    submitPlan,
    clearPlan,
  } = useTripPlanning();

  async function handlePlanTrip(
    requestOverride?: string
  ) {
    setValidationError(null);

    const finalRequest =
      requestOverride ?? request;

    if (
      finalRequest.trim().length < 5 ||
      finalRequest.trim().length > 4000
    ) {
      setValidationError(
        "Enter a trip request between 5 and 4000 characters."
      );
      return;
    }

    let deadlineISO: string | undefined;

    if (arrivalDeadline) {
      const deadline = new Date(arrivalDeadline);

      if (
        Number.isNaN(deadline.getTime()) ||
        deadline.getTime() <= Date.now()
      ) {
        setValidationError(
          "Arrival deadline must be in the future."
        );
        return;
      }

      deadlineISO = deadline.toISOString();
    }

    await submitPlan({
      request: finalRequest,
      location,
      manualOrigin,
      arrivalDeadline: deadlineISO,
    });
  }

  function handleClarification(answer: string) {
    if (!clarification || isLoading) {
      return;
    }

    const updatedRequest =
      `${request}\n\n` +
      `Clarification question: ` +
      `${clarification.clarificationQuestion}\n` +
      `Answer: ${answer}`;

    setRequest(updatedRequest);

    void handlePlanTrip(updatedRequest);
  }

  function handleRequestChange(value: string) {
    setRequest(value);
    setValidationError(null);
    clearPlan();
  }

  function handleOriginChange(value: string) {
    setManualOrigin(value);
    setValidationError(null);
    clearPlan();
  }

  function handleDeadlineChange(value: string) {
    setArrivalDeadline(value);
    setValidationError(null);
    clearPlan();
  }

  function handleRequestLocation() {
    if (isLoading) {
      return;
    }

    clearPlan();
    requestLocation();
  }

  const error =
    validationError ?? planningError;

  return (
    <div className="min-h-dvh md:h-dvh
                    flex flex-col bg-slate-100">

      <AppHeader />

      <main className="flex flex-1 min-h-0
                       flex-col md:flex-row">

        <div className="order-2 md:order-1
                        w-full md:w-[380px]
                        lg:w-[420px] shrink-0
                        bg-white md:overflow-y-auto
                        md:border-r
                        border-slate-200">

          <TripPlanningPanel
            request={request}
            onRequestChange={
              handleRequestChange
            }

            location={location}
            locationStatus={locationStatus}
            locationError={locationError}
            onRequestLocation={
              handleRequestLocation
            }

            manualOrigin={manualOrigin}
            onManualOriginChange={
              handleOriginChange
            }

            arrivalDeadline={arrivalDeadline}
            onArrivalDeadlineChange={
              handleDeadlineChange
            }

            isPlanning={isLoading}
            planningStatus={planningStatus}

            onPlanTrip={() =>
              void handlePlanTrip()
            }
          />

          {error && (
            <div
              role="alert"
              className="mx-5 mb-5 flex
                         items-start gap-2
                         rounded-xl border
                         border-red-200
                         bg-red-50 p-3
                         text-sm text-red-700"
            >
              <AlertCircle
                size={18}
                className="shrink-0"
              />

              <p>{error}</p>
            </div>
          )}

          {clarification && (
            <ClarificationPanel
              key={
                clarification.clarificationQuestion
              }
              question={
                clarification.clarificationQuestion
              }
              onAnswer={handleClarification}
              isLoading={isLoading}
            />
          )}

          {plan && (
            <TripPreview plan={plan} />
          )}

        </div>

        <div className="order-1 md:order-2
                        h-[42dvh] md:h-auto
                        md:flex-1 min-w-0
                        relative">

          <NavigationMap
            location={location}
            onRequestLocation={
              handleRequestLocation
            }
            plan={plan}
          />

        </div>

      </main>

    </div>
  );
}