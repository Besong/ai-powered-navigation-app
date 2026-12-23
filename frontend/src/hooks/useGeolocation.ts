import { useCallback, useState } from "react";

import type { Coordinates } from "../types/api.types";

type LocationStatus =
  | "IDLE"
  | "LOADING"
  | "AVAILABLE"
  | "DENIED"
  | "ERROR"
  | "UNSUPPORTED";

export interface UserLocation extends Coordinates {
  accuracyMeters: number;
  timestamp: string;
}

export function useGeolocation() {
  const [location, setLocation] =
    useState<UserLocation | null>(null);

  const [status, setStatus] =
    useState<LocationStatus>("IDLE");

  const [error, setError] =
    useState<string | null>(null);

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus("UNSUPPORTED");
      setError(
        "Geolocation is not supported by this browser."
      );
      return;
    }

    setStatus("LOADING");
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: position.coords.accuracy,
          timestamp: new Date(
            position.timestamp
          ).toISOString(),
        });

        setStatus("AVAILABLE");
      },

      (positionError) => {
        setLocation(null);

        switch (positionError.code) {
          case 1:
            setStatus("DENIED");
            setError(
              "Location permission denied. Enter your starting location manually."
            );
            break;

          case 2:
            setStatus("ERROR");
            setError(
              "Your current location is unavailable."
            );
            break;

          case 3:
            setStatus("ERROR");
            setError(
              "Location request timed out. Please try again."
            );
            break;

          default:
            setStatus("ERROR");
            setError(
              "Unable to retrieve your current location."
            );
        }
      },

      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, []);

  return {
    location,
    status,
    error,
    requestLocation,
  };
}