import {
  computeGoogleRoutes,
  type ComputedRoute,
} from "../integrations/google-maps/routes.client.js";

import type { ComputeRouteRequest } from "../validation/compute-route.schemas.js";

export interface ComputeRouteResult {
  origin: ComputeRouteRequest["origin"];
  destination: ComputeRouteRequest["destination"];
  intermediates: ComputeRouteRequest["intermediates"];
  travelMode: ComputeRouteRequest["travelMode"];
  routeCount: number;
  routes: ComputedRoute[];
}

export async function computeRoute(
  input: ComputeRouteRequest,
  signal?: AbortSignal
): Promise<ComputeRouteResult> {
  const routingPreference =
    input.routingPreference ??
    (input.travelMode === "DRIVE" ? "TRAFFIC_AWARE" : undefined);

  const routes = await computeGoogleRoutes({
    origin: input.origin,
    destination: input.destination,
    intermediates: input.intermediates,
    travelMode: input.travelMode,
    routingPreference,
    departureTime: input.departureTime,
    computeAlternativeRoutes: input.computeAlternativeRoutes,
  });

  return {
    origin: input.origin,
    destination: input.destination,
    intermediates: input.intermediates,
    travelMode: input.travelMode,
    routeCount: routes.length,
    routes,
  };
}