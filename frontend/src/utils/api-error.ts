import axios from "axios";
import type { ApiErrorResponse } from "../types/api.types";

export function getApiErrorMessage(
  error: unknown,
  fallbackMessage = "An unexpected error occurred."
): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const status = error.response?.status;

    switch (status) {
      case 400:
        return (
          error.response?.data?.message ||
          error.response?.data?.error ||
          "The submitted request is invalid."
        );

      case 401:
        return (
          "Your authentication session has expired. " +
          "Please update your access token in Settings."
        );

      case 403:
        return "You are not authorized to perform this operation.";

      case 404:
        return "The requested resource could not be found.";

      case 409:
        return (
          error.response?.data?.message ||
          error.response?.data?.error ||
          "This operation conflicts with the current trip state."
        );

      case 410:
        return "Your proposed itinerary has expired. Generate a new plan.";

      case 429:
        return "Too many requests. Please wait before trying again.";

      case 500:
      case 502:
      case 503:
      case 504:
        return "The service is temporarily unavailable. Please try again.";
    }

    if (
      error.code === "ECONNABORTED" ||
      error.code === "ETIMEDOUT"
    ) {
      return "The request timed out. Please try again.";
    }

    if (!error.response) {
      return "Unable to connect to the server. Check your connection.";
    }

    return fallbackMessage;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallbackMessage;
}