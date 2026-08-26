import axios, { AxiosError } from "axios";
import { ApiError } from "@/types/api";
import { useSessionStore } from "@/stores/session.store";

export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const sessionId = useSessionStore.getState().sessionId;
  if (sessionId) {
    config.headers.set("x-session-id", sessionId);
  }
  return config;
});

api.interceptors.response.use(
  (response) => response.data,
  (error: AxiosError<ApiError>) => {
    const normalized: ApiError = error.response?.data ?? {
      success: false,
      message: error.message || "Network error. Please try again.",
      errors: [],
    };

    if (error.response?.status === 401 && typeof window !== "undefined") {
      window.location.href = "/login";
    }

    return Promise.reject(normalized);
  }
);
