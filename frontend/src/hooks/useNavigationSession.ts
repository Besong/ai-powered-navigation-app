import { useCallback, useRef, useState } from "react";

import {
  getNavigationSession,
  pauseNavigationSession,
  resumeNavigationSession,
  cancelNavigationSession,
} from "../api/navigation-session.api";

export type NavigationAction =
  | "IDLE"
  | "FETCHING"
  | "PAUSING"
  | "RESUMING"
  | "CANCELLING";

type SessionOperation = (
  sessionId: string
) => Promise<unknown>;

export function useNavigationSession<
  T extends { id: string; status: string }
>() {
  const [session, setSession] = useState<T | null>(null);

  const [action, setAction] =
    useState<NavigationAction>("IDLE");

  const [error, setError] = useState<string | null>(null);

  const requestInProgress = useRef(false);

  const isLoading = action !== "IDLE";

  const initializeSession = useCallback((newSession: T) => {
    if (requestInProgress.current) return;

    setSession(newSession);
    setError(null);
    setAction("IDLE");
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const clearSession = useCallback(() => {
    if (requestInProgress.current) return;

    setSession(null);
    setError(null);
    setAction("IDLE");
  }, []);

  const executeAction = useCallback(
    async (
      sessionId: string,
      nextAction: NavigationAction,
      operation: SessionOperation
    ): Promise<T | null> => {
      if (requestInProgress.current) {
        return null;
      }

      requestInProgress.current = true;

      setAction(nextAction);
      setError(null);

      try {
        const response = await operation(sessionId);

        const updatedSession = extractSession<T>(response);

        if (updatedSession.id !== sessionId) {
          throw new Error(
            "Unexpected navigation session returned."
          );
        }

        setSession(updatedSession);

        return updatedSession;
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Navigation operation failed."
        );

        return null;
      } finally {
        requestInProgress.current = false;
        setAction("IDLE");
      }
    },
    []
  );

  const fetchSession = useCallback(
    async (sessionId: string) => {
      return executeAction(
        sessionId,
        "FETCHING",
        getNavigationSession
      );
    },
    [executeAction]
  );

  const refreshSession = useCallback(async () => {
    if (!session) return null;

    return fetchSession(session.id);
  }, [session, fetchSession]);

  const pauseSession = useCallback(async () => {
    if (!session || session.status !== "ACTIVE") {
      return null;
    }

    return executeAction(
      session.id,
      "PAUSING",
      pauseNavigationSession
    );
  }, [session, executeAction]);

  const resumeSession = useCallback(async () => {
    if (!session || session.status !== "PAUSED") {
      return null;
    }

    return executeAction(
      session.id,
      "RESUMING",
      resumeNavigationSession
    );
  }, [session, executeAction]);

  const cancelSession = useCallback(async () => {
    if (
      !session ||
      !["ACTIVE", "PAUSED"].includes(session.status)
    ) {
      return null;
    }

    return executeAction(
      session.id,
      "CANCELLING",
      cancelNavigationSession
    );
  }, [session, executeAction]);

  return {
    session,
    action,
    error,
    isLoading,

    isActive: session?.status === "ACTIVE",
    isPaused: session?.status === "PAUSED",
    isCancelled: session?.status === "CANCELLED",
    isCompleted: session?.status === "COMPLETED",

    isFetching: action === "FETCHING",
    isPausing: action === "PAUSING",
    isResuming: action === "RESUMING",
    isCancelling: action === "CANCELLING",

    initializeSession,
    fetchSession,
    refreshSession,
    pauseSession,
    resumeSession,
    cancelSession,
    clearSession,
    clearError,
  };
}

function extractSession<
  T extends { id: string; status: string }
>(response: unknown): T {
  if (!isRecord(response)) {
    throw new Error("Invalid navigation session response.");
  }

  const data = response.data ?? response;

  if (
    !isRecord(data) ||
    typeof data.id !== "string" ||
    typeof data.status !== "string"
  ) {
    throw new Error(
      "Navigation session data is missing or invalid."
    );
  }

  return data as T;
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}