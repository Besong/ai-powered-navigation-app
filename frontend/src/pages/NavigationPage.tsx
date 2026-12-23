import { useState } from "react";

import AppHeader from
  "../components/common/AppHeader";

import NavigationMap from
  "../components/map/NavigationMap";

import TripPlanningPanel from
  "../components/planning/TripPlanningPanel";

import { useGeolocation } from
  "../hooks/useGeolocation";

export default function NavigationPage() {
  const [request, setRequest] = useState("");

  const [manualOrigin, setManualOrigin] =
    useState("");

  const [notice, setNotice] = useState("");

  const {
    location,
    status,
    error,
    requestLocation,
  } = useGeolocation();

  function handlePlanTrip() {
    if (request.trim().length < 5) {
      return;
    }

    if (!location && !manualOrigin.trim()) {
      return;
    }

    setNotice(
      "Trip input validated. AI planning will be connected in Milestone 8.3."
    );
  }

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

          {notice && (
            <div
              role="status"
              className="mx-5 mt-4 rounded-lg
                         bg-blue-50 p-3 text-xs
                         text-blue-700"
            >
              {notice}
            </div>
          )}

          <TripPlanningPanel
            request={request}
            onRequestChange={(value) => {
              setRequest(value);
              setNotice("");
            }}
            location={location}
            locationStatus={status}
            locationError={error}
            onRequestLocation={requestLocation}
            manualOrigin={manualOrigin}
            onManualOriginChange={(value) => {
              setManualOrigin(value);
              setNotice("");
            }}
            onPlanTrip={handlePlanTrip}
          />

        </div>

        <div className="order-1 md:order-2
                        h-[42dvh] md:h-auto
                        md:flex-1 min-w-0
                        relative">

          <NavigationMap
            location={location}
            onRequestLocation={requestLocation}
          />

        </div>

      </main>

    </div>
  );
}