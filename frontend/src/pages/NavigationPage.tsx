
import { useRef, useState } from "react";

import { AlertCircle } from "lucide-react";

import AppHeader from "../components/common/AppHeader";

import NavigationMap from "../components/map/NavigationMap";

import TripPlanningPanel from "../components/planning/TripPlanningPanel";

import TripPreview from "../components/planning/TripPreview";

import ClarificationPanel from "../components/planning/ClarificationPanel";

import TripConfirmationActions from "../components/planning/TripConfirmationActions";

import { useGeolocation } from "../hooks/useGeolocation";

import { useTripPlanning } from "../hooks/useTripPlanning";

import { useTripConfirmation } from "../hooks/useTripConfirmation";

import { useNavigationSession } from "../hooks/useNavigationSession";

import { NavigationSessionPanel } from "../components/navigation/NavigationSessionPanel";

import type { NavigationSession } from "../types/navigation.types";

import {
  startNavigationSession,
} from "../api/navigation-session.api";

import {
  getApiErrorMessage,
} from "../utils/api-error";


// ======================================================
// Navigation session response validation
// ======================================================

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function extractStartedSessionId(
  value: unknown,
  expectedTripId: string
): string {
  const candidate =
    isRecord(value) && isRecord(value.session)
      ? value.session
      : value;

  if (
    !isRecord(candidate) ||
    typeof candidate.id !== "string" ||
    !candidate.id.trim() ||
    candidate.tripId !== expectedTripId ||
    candidate.status !== "ACTIVE"
  ) {
    throw new Error(
      "The navigation service returned an invalid session."
    );
  }

  return candidate.id;
}

function extractStartedSession(
  response: unknown
): NavigationSession {
  if (
    typeof response !== "object" ||
    response === null
  ) {
    throw new Error(
      "Invalid navigation session response."
    );
  }

  const session =
    "data" in response
      ? response.data
      : response;

  if (
    typeof session !== "object" ||
    session === null ||
    !("id" in session) ||
    typeof session.id !== "string" ||
    !("status" in session) ||
    session.status !== "ACTIVE"
  ) {
    throw new Error(
      "Invalid active navigation session."
    );
  }

  return session as NavigationSession;
}

// ======================================================
// Navigation page
// ======================================================

export default function NavigationPage() {

  // ----------------------------------------------------
  // Planning form state
  // ----------------------------------------------------

  const [request, setRequest] = useState("");

  const [manualOrigin, setManualOrigin] =
    useState("");

  const [arrivalDeadline, setArrivalDeadline] =
    useState("");

  const [validationError, setValidationError] =
    useState<string | null>(null);


  // ----------------------------------------------------
  // Navigation start state
  // ----------------------------------------------------

  const startInFlight = useRef(false);

  const confirmationInFlight = useRef(false);

  const [isStarting, setIsStarting] =
    useState(false);

  const [navigationSessionId, setNavigationSessionId] =
    useState<string | null>(null);

  const [startError, setStartError] =
    useState<string | null>(null);


  // ----------------------------------------------------
  // Geolocation hook
  // ----------------------------------------------------

  const {
    location,
    status: locationStatus,
    error: locationError,
    requestLocation,
  } = useGeolocation();


  // ----------------------------------------------------
  // Trip planning hook
  // ----------------------------------------------------

  const {
    status: planningStatus,
    plan,
    clarification,
    error: planningError,
    isLoading,
    submitPlan,
    clearPlan,
  } = useTripPlanning();


  // ----------------------------------------------------
  // Trip confirmation hook
  // ----------------------------------------------------

  const {
    status: confirmationStatus,
    confirmedTrip,
    error: confirmationError,
    isConfirming,
    confirmTrip,
    clearConfirmation,
  } = useTripConfirmation();

  // ----------------------------------------------------
  // Derived lifecycle state
  // ----------------------------------------------------

  const navigationStarted =
    navigationSessionId !== null;

  const isInteractionLocked =
    isConfirming ||
    isStarting ||
    confirmedTrip !== null ||
    navigationStarted;

  
  const navigation = useNavigationSession<NavigationSession>();

  function isInteractionBlocked() {
    return (
      isInteractionLocked ||
      confirmationInFlight.current ||
      startInFlight.current
    );
  }


  // ----------------------------------------------------
  // Trip planning handler
  // ----------------------------------------------------

  async function handlePlanTrip(
    requestOverride?: string
  ) {
    if (isInteractionBlocked() || isLoading) {
      return;
    }

    clearConfirmation();
    setStartError(null);
    setValidationError(null);

    const finalRequest =
      (requestOverride ?? request).trim();

    if (
      finalRequest.length < 5 ||
      finalRequest.length > 4000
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


  // ----------------------------------------------------
  // Clarification handler
  // ----------------------------------------------------

  function handleClarification(answer: string) {
    if (
      !clarification ||
      isLoading ||
      isInteractionBlocked()
    ) {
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


  // ----------------------------------------------------
  // Journey request change handler
  // ----------------------------------------------------

  function handleRequestChange(value: string) {
    if (isInteractionBlocked() || isLoading) {
      return;
    }

    setRequest(value);
    setValidationError(null);

    clearPlan();
    clearConfirmation();

    setStartError(null);
  }


  // ----------------------------------------------------
  // Manual origin change handler
  // ----------------------------------------------------

  function handleOriginChange(value: string) {
    if (isInteractionBlocked() || isLoading) {
      return;
    }

    setManualOrigin(value);
    setValidationError(null);

    clearPlan();
    clearConfirmation();

    setStartError(null);
  }


  // ----------------------------------------------------
  // Arrival deadline change handler
  // ----------------------------------------------------

  function handleDeadlineChange(value: string) {
    if (isInteractionBlocked() || isLoading) {
      return;
    }

    setArrivalDeadline(value);
    setValidationError(null);

    clearPlan();
    clearConfirmation();

    setStartError(null);
  }


  // ----------------------------------------------------
  // Current location handler
  // ----------------------------------------------------

  function handleRequestLocation() {
    if (
      isLoading ||
      isInteractionBlocked() ||
      locationStatus === "LOADING"
    ) {
      return;
    }

    setValidationError(null);

    clearPlan();
    clearConfirmation();

    setStartError(null);

    requestLocation();
  }


  // ----------------------------------------------------
  // Explicit trip confirmation handler
  // ----------------------------------------------------

  async function handleConfirmTrip() {
    if (
      !plan ||
      isLoading ||
      isInteractionBlocked()
    ) {
      return;
    }

    confirmationInFlight.current = true;

    setStartError(null);

    try {
      await confirmTrip(plan);
    } finally {
      confirmationInFlight.current = false;
    }
  }


  // ----------------------------------------------------
  // Start navigation handler
  // ----------------------------------------------------

  async function handleStartNavigation() {
  if (
    !confirmedTrip ||
    isConfirming ||
    confirmationInFlight.current ||
    isLoading ||
    isStarting ||
    startInFlight.current ||
    navigationStarted
  ) {
    return;
  }

  startInFlight.current = true;

  setIsStarting(true);
  setStartError(null);

  try {
    const response = await startNavigationSession(
      confirmedTrip.id
    );

    console.log("Start navigation response:", response);

    const sessionId = extractStartedSessionId(
      response,
      confirmedTrip.id
    );

    const session = extractStartedSession(response);

    if (session.id !== sessionId) {
      throw new Error(
        "Navigation session ID mismatch."
      );
    }

    navigation.initializeSession(session);

    setNavigationSessionId(sessionId);

  } catch (error: unknown) {
    setStartError(
      getApiErrorMessage(
        error,
        "Unable to start navigation. Please try again."
      )
    );

  } finally {
    startInFlight.current = false;
    setIsStarting(false);
  }
}


  // ----------------------------------------------------
  // Planning and validation errors
  // ----------------------------------------------------

  const error =
    validationError ?? planningError;


  // ----------------------------------------------------
  // Page rendering
  // ----------------------------------------------------

  return (
    <div
      className="min-h-dvh md:h-dvh
                 flex flex-col bg-slate-100"
    >

      <AppHeader />

      <main
        className="flex flex-1 min-h-0
                   flex-col md:flex-row"
      >

        {/* Planning sidebar */}

        <div
          className="order-2 md:order-1
                     w-full md:w-[380px]
                     lg:w-[420px] shrink-0
                     bg-white md:overflow-y-auto
                     md:border-r
                     border-slate-200"
        >

          {/* Trip planning form */}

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

            isInteractionLocked={
              isInteractionLocked
            }

            onPlanTrip={() =>
              void handlePlanTrip()
            }
          />


          {/* Planning error message */}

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


          {/* AI clarification panel */}

          {clarification && (
            <ClarificationPanel
              key={
                clarification.clarificationQuestion
              }

              question={
                clarification.clarificationQuestion
              }

              onAnswer={handleClarification}

              isLoading={
                isLoading || isInteractionLocked
              }
            />
          )}


          {/* Proposed itinerary and confirmation controls */}

          {plan && (
            <TripPreview
              plan={plan}

              actions={
                <TripConfirmationActions
                  key={plan.planId}

                  plan={plan}

                  confirmedTrip={confirmedTrip}

                  confirmationStatus={
                    confirmationStatus
                  }

                  confirmationError={
                    confirmationError
                  }

                  isConfirming={isConfirming}

                  isStarting={isStarting}

                  navigationStarted={
                    navigationStarted
                  }

                  startError={startError}

                  onConfirm={() => {
                    void handleConfirmTrip();
                  }}

                  onStartNavigation={() => {
                    void handleStartNavigation();
                  }}
                />
              }
            />
          )}

          {navigation.session && (
            <NavigationSessionPanel
              session={navigation.session}
              action={navigation.action}
              error={navigation.error}
              onPause={navigation.pauseSession}
              onResume={navigation.resumeSession}
              onCancel={navigation.cancelSession}
              onRefresh={navigation.refreshSession}
            />
          )}

        </div>


        {/* Interactive navigation map */}

        <div
          className="order-1 md:order-2
                     h-[42dvh] md:h-auto
                     md:flex-1 min-w-0
                     relative"
        >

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
