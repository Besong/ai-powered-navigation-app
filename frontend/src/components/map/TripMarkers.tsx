import {
  AdvancedMarker,
} from "@vis.gl/react-google-maps";

import {
  Fuel,
  Coffee,
  Flag,
  MapPin,
} from "lucide-react";

import type {
  ProposedTripPlan,
} from "../../types/planning.types";

interface TripMarkersProps {
  plan: ProposedTripPlan;
}

export default function TripMarkers({
  plan,
}: TripMarkersProps) {
  return (
    <>
      <AdvancedMarker
        position={{
          lat: plan.origin.latitude,
          lng: plan.origin.longitude,
        }}
        title={plan.origin.name}
      >
        <div className="h-8 w-8 rounded-full
                        bg-blue-600 border-2
                        border-white shadow-lg
                        flex items-center
                        justify-center text-white">
          <MapPin size={17} />
        </div>
      </AdvancedMarker>

      {plan.stops.map((stop, index) => (
        <AdvancedMarker
          key={`${stop.placeId}-${index}`}
          position={{
            lat: stop.latitude,
            lng: stop.longitude,
          }}
          title={`${index + 1}. ${stop.name}`}
        >
          <div className="flex flex-col
                          items-center gap-1">

            <div className="rounded-md bg-white
                            px-2 py-1 text-xs
                            font-medium text-slate-700
                            shadow-md whitespace-nowrap">
              {index + 1}. {stop.name}
            </div>

            <div className="h-9 w-9 rounded-full
                            bg-amber-600 border-2
                            border-white shadow-lg
                            flex items-center
                            justify-center text-white">

              {stop.category === "fuel_station" ? (
                <Fuel size={18} />
              ) : stop.category === "coffee_shop" ? (
                <Coffee size={18} />
              ) : (
                <span className="text-sm font-bold">
                  {index + 1}
                </span>
              )}

            </div>
          </div>
        </AdvancedMarker>
      ))}

      <AdvancedMarker
        position={{
          lat: plan.destination.latitude,
          lng: plan.destination.longitude,
        }}
        title={plan.destination.name}
      >
        <div className="flex flex-col
                        items-center gap-1">

          <div className="max-w-48 rounded-md
                          bg-white px-2 py-1
                          text-xs font-medium
                          text-slate-700 shadow-md">
            {plan.destination.name}
          </div>

          <div className="h-10 w-10 rounded-full
                          bg-red-600 border-2
                          border-white shadow-lg
                          flex items-center
                          justify-center text-white">
            <Flag size={20} />
          </div>

        </div>
      </AdvancedMarker>
    </>
  );
}