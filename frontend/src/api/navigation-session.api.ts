import { apiClient } from "./api-client";
import type { ApiResponse } from "../types/api.types";

export async function startNavigationSession(
  tripId: string
): Promise<unknown> {
  const response = await apiClient.post<ApiResponse<unknown>>(
    `/navigation/trips/${encodeURIComponent(tripId)}/start`
  );

  return response.data.data;
}

export async function getNavigationSession(
  sessionId: string
): Promise<unknown> {
  const response = await apiClient.get<ApiResponse<unknown>>(
    `/navigation/sessions/${encodeURIComponent(sessionId)}`
  );

  return response.data.data;
}

export async function getActiveNavigationSessions(): Promise<unknown> {
  const response = await apiClient.get<ApiResponse<unknown>>(
    "/navigation/sessions/active"
  );

  return response.data.data;
}

export async function pauseNavigationSession(
  sessionId: string
): Promise<unknown> {
  const response = await apiClient.post<ApiResponse<unknown>>(
    `/navigation/sessions/${encodeURIComponent(sessionId)}/pause`
  );

  return response.data.data;
}

export async function resumeNavigationSession(
  sessionId: string
): Promise<unknown> {
  const response = await apiClient.post<ApiResponse<unknown>>(
    `/navigation/sessions/${encodeURIComponent(sessionId)}/resume`
  );

  return response.data.data;
}

export async function cancelNavigationSession(
  sessionId: string
): Promise<unknown> {
  const response = await apiClient.post<ApiResponse<unknown>>(
    `/navigation/sessions/${encodeURIComponent(sessionId)}/cancel`
  );

  return response.data.data;
}