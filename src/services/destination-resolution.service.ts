/**
 * The service gives the rest of your application a consistent result, 
 * regardless of which Maps provider is eventually used.
 */

import {
  geocodeAddress,
  type GeocodingCandidate,
} from "../integrations/google-maps/geocoding.client.js";

export interface DestinationResolutionResult {
  query: string;
  resolved: boolean;
  requiresSelection: boolean;
  candidates: GeocodingCandidate[];
}

export async function resolveDestination(
  address: string
): Promise<DestinationResolutionResult> {
  const normalizedAddress = address.trim();

  const candidates = await geocodeAddress(normalizedAddress);

  return {
    query: normalizedAddress,
    resolved: candidates.length === 1,
    requiresSelection: candidates.length > 1,
    candidates,
  };
}