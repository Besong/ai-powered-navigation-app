import axios from "axios";
import { appConfig } from "../config/app.config";
import { getAccessToken } from "../utils/auth-token";

export const apiClient = axios.create({
  baseURL: appConfig.apiBaseUrl,
  timeout: appConfig.apiTimeoutMs,

  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = getAccessToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,

  (error) => {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 401) {
        console.warn("Authentication required or expired.");
      }

      if (error.response?.status === 429) {
        console.warn("API rate limit exceeded.");
      }
    }

    return Promise.reject(error);
  }
);