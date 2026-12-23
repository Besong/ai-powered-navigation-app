import { useEffect } from "react";
import { useMap } from "@vis.gl/react-google-maps";
import { decode } from "@googlemaps/polyline-codec";


interface RoutePolylineProps {
  encodedPolyline: string;
}

export default function RoutePolyline({
  encodedPolyline,
}: RoutePolylineProps) {
  const map = useMap();

  useEffect(() => {
    if (!map || !encodedPolyline) {
      return;
    }

    let path: google.maps.LatLngLiteral[];

    try {
      path = decode(encodedPolyline, 5).map(
        ([latitude, longitude]) => ({
          lat: latitude,
          lng: longitude,
        })
      );
    } catch {
      console.error("Unable to decode route geometry.");
      return;
    }

    if (
      path.length < 2 ||
      path.some(
        (point) =>
          !Number.isFinite(point.lat) ||
          !Number.isFinite(point.lng) ||
          Math.abs(point.lat) > 90 ||
          Math.abs(point.lng) > 180
      )
    ) {
      return;
    }

    const polyline = new google.maps.Polyline({
      path,
      geodesic: false,
      strokeColor: "#2563eb",
      strokeOpacity: 0.95,
      strokeWeight: 6,
      map,
    });

    const bounds = new google.maps.LatLngBounds();

    path.forEach((point) => {
      bounds.extend(point);
    });

    map.fitBounds(bounds, 60);

    return () => {
      polyline.setMap(null);
    };
  }, [map, encodedPolyline]);

  return null;
}