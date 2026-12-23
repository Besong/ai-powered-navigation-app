import { useEffect } from "react";

import {
  APIProvider,
  Map,
  AdvancedMarker,
  useMap,
} from "@vis.gl/react-google-maps";

import {
  LocateFixed,
  MapPin,
  AlertCircle,
} from "lucide-react";

import { appConfig } from "../../config/app.config";

import type {
  Coordinates,
} from "../../types/api.types";

import RoutePolyline from "./RoutePolyline";
import TripMarkers from "./TripMarkers";

import type {
  ProposedTripPlan,
} from "../../types/planning.types";

interface NavigationMapProps {
  location: Coordinates | null;
  onRequestLocation: () => void;
  plan?: ProposedTripPlan | null;
}

interface MapContentProps {
  location: Coordinates | null;
}

function MapContent({
  location,
}: MapContentProps) {
  const map = useMap();

  useEffect(() => {
    if (!map || !location) {
      return;
    }

    map.panTo({
      lat: location.latitude,
      lng: location.longitude,
    });

    map.setZoom(15);
  }, [map, location]);

  if (!location) {
    return null;
  }

  return (
    <AdvancedMarker
      position={{
        lat: location.latitude,
        lng: location.longitude,
      }}
      title="Your current location"
    >
      <div className="relative flex items-center
                      justify-center">

        <div className="absolute h-12 w-12
                        rounded-full bg-blue-500/20" />

        <div className="relative h-5 w-5
                        rounded-full bg-blue-600
                        border-[3px] border-white
                        shadow-lg" />
      </div>
    </AdvancedMarker>
  );
}

export default function NavigationMap({
  location,
  onRequestLocation,
  plan = null
}: NavigationMapProps) {

  const selectedRoute = plan?.route;

  if (!appConfig.googleMapsApiKey) {
    return (
      <div className="h-full min-h-80
                      flex items-center
                      justify-center bg-slate-100 p-6">

        <div className="max-w-sm text-center">
          <AlertCircle
            size={36}
            className="mx-auto mb-3 text-amber-500"
          />

          <h2 className="font-semibold text-slate-800">
            Google Maps is not configured
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Add your browser API key to the
            frontend environment configuration.
          </p>
        </div>

      </div>
    );
  }

  return (
    <div className="relative h-full min-h-80">

      <APIProvider
        apiKey={appConfig.googleMapsApiKey}
      >
        <Map
          defaultCenter={appConfig.defaultMapCenter}
          defaultZoom={appConfig.defaultMapZoom}
          mapId={appConfig.googleMapId}
          gestureHandling="greedy"
          disableDefaultUI={false}
          streetViewControl={false}
          mapTypeControl={false}
          fullscreenControl={false}
          style={{
            width: "100%",
            height: "100%",
          }}
        >
          {!plan && (
  <MapContent location={location} />
      )}

      {plan && (
        <TripMarkers plan={plan} />
      )}

      {selectedRoute?.encodedPolyline && (
        <RoutePolyline
          encodedPolyline={
            selectedRoute.encodedPolyline
          }
        />
      )}
        </Map>
      </APIProvider>

      <button
        onClick={onRequestLocation}
        aria-label="Find my current location"
        title="Find my current location"
        className="absolute right-4 top-4 z-10
                   rounded-lg bg-white p-3
                   text-slate-700 shadow-md
                   hover:bg-slate-100"
      >
        <LocateFixed size={22} />
      </button>

      {!location && !plan && (
        <div className="absolute left-4 top-4
                        max-w-[75%] rounded-lg
                        bg-white px-3 py-2 shadow-md
                        flex items-center gap-2">

          <MapPin
            size={16}
            className="text-slate-500"
          />

          <span className="text-xs text-slate-600">
            Default map location: Edmonton
          </span>
        </div>
      )}

    </div>
  );
}