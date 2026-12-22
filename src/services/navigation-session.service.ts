/**
 * Determines which transitions are permitted.
 */
import {
  NavigationSessionStatus,
} from "../../generated/prisma/client.js";

import {
  navigationSessionRepository,
} from "../database/repositories/navigation-session.repository.js";

import {
  NavigationSessionError,
} from "./navigation-session.errors.js";

// Start navigation.
export async function startNavigation(
  userId: string,
  tripId: string
) {
  return navigationSessionRepository.start(
    tripId,
    userId
  );
}

// Retrieve a navigation session.
export async function getNavigationSession(
  userId: string,
  sessionId: string
) {
  const session =
    await navigationSessionRepository.findById(
      sessionId,
      userId
    );

  if (!session) {
    throw new NavigationSessionError(
      "SESSION_NOT_FOUND",
      404,
      "The navigation session was not found."
    );
  }

  return session;
}

// Retrieve ongoing navigation sessions.
export async function getActiveNavigationSessions(
  userId: string
) {
  return navigationSessionRepository.findActiveByUser(
    userId
  );
}

// Pause an active navigation session.
export async function pauseNavigation(
  userId: string,
  sessionId: string
) {
  return navigationSessionRepository.transitionStatus(
    sessionId,
    userId,
    [NavigationSessionStatus.ACTIVE],
    NavigationSessionStatus.PAUSED
  );
}

// Resume a paused navigation session.
export async function resumeNavigation(
  userId: string,
  sessionId: string
) {
  return navigationSessionRepository.transitionStatus(
    sessionId,
    userId,
    [NavigationSessionStatus.PAUSED],
    NavigationSessionStatus.ACTIVE
  );
}

// Cancel an active or paused navigation session.
export async function cancelNavigation(
  userId: string,
  sessionId: string
) {
  return navigationSessionRepository.transitionStatus(
    sessionId,
    userId,
    [
      NavigationSessionStatus.ACTIVE,
      NavigationSessionStatus.PAUSED,
    ],
    NavigationSessionStatus.CANCELLED
  );
}