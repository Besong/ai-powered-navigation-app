export interface ApiResponse<T> {
  message: string;
  data: T;
}

export interface ApiErrorResponse {
  error: string;
  code?: string;
  message?: string;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface LocationUpdateRequest
  extends Coordinates {
  accuracyMeters: number;
  timestamp: string;
}