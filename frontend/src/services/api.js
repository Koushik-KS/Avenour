import axios from "axios";

function resolveApiBaseUrl() {
  const configured = import.meta.env.VITE_API_URL?.trim() || "http://localhost:8000";
  if (typeof window !== "undefined") {
    try {
      const parsed = new URL(configured);
      if (
        (window.location.hostname === "127.0.0.1" && parsed.hostname === "localhost") ||
        (window.location.hostname === "localhost" && parsed.hostname === "127.0.0.1")
      ) {
        parsed.hostname = window.location.hostname;
        return parsed.toString().replace(/\/$/, "");
      }
    } catch {
      return configured;
    }
  }
  return configured;
}

export const apiClient = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 30000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    const isAuthCheck =
      url.includes("/api/auth/login") ||
      url.includes("/api/auth/register") ||
      url.includes("/api/auth/me");

    if (status === 401 && !isAuthCheck && unauthorizedHandler) {
      unauthorizedHandler();
    }
    return Promise.reject(error);
  }
);

export function extractApiError(error, fallback = "An unexpected error occurred.") {
  if (error?.response?.data?.detail) {
    const detail = error.response.data.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      return detail
        .map((item) => item?.msg || JSON.stringify(item))
        .join("; ");
    }
  }
  if (error?.message) return error.message;
  return fallback;
}

export const avenourApi = {
  getHealth: (params = {}) =>
    apiClient.get("/api/health", { params }).then((r) => r.data),

  // Auth
  register: (payload) =>
    apiClient.post("/api/auth/register", payload).then((r) => r.data),
  login: (payload) =>
    apiClient.post("/api/auth/login", payload).then((r) => r.data),
  logout: () => apiClient.post("/api/auth/logout").then((r) => r.data),
  getMe: () => apiClient.get("/api/auth/me").then((r) => r.data),
  changePassword: (payload) =>
    apiClient.post("/api/auth/change-password", payload).then((r) => r.data),
  deleteAccount: (payload) =>
    apiClient
      .delete("/api/auth/account", { data: payload })
      .then((r) => r.data),

  // Profile & Measurements
  getProfile: () => apiClient.get("/api/profile").then((r) => r.data),
  saveProfile: (payload) =>
    apiClient.put("/api/profile", payload).then((r) => r.data),
  getMeasurements: () =>
    apiClient.get("/api/profile/measurements").then((r) => r.data),
  createMeasurement: (payload) =>
    apiClient.post("/api/profile/measurements", payload).then((r) => r.data),
  updateMeasurement: (measurementId, payload) =>
    apiClient
      .put(`/api/profile/measurements/${measurementId}`, payload)
      .then((r) => r.data),
  deleteMeasurement: (measurementId) =>
    apiClient
      .delete(`/api/profile/measurements/${measurementId}`)
      .then((r) => r.data),

  // Lifestyle Records
  getLifestyleRecords: (params = {}) =>
    apiClient.get("/api/lifestyle", { params }).then((r) => r.data),
  createLifestyleRecord: (payload) =>
    apiClient.post("/api/lifestyle", payload).then((r) => r.data),
  updateLifestyleRecord: (recordId, payload) =>
    apiClient.put(`/api/lifestyle/${recordId}`, payload).then((r) => r.data),
  deleteLifestyleRecord: (recordId) =>
    apiClient.delete(`/api/lifestyle/${recordId}`).then((r) => r.data),
  analyzeFoodImage: (file) => {
    const formData = new FormData();
    formData.append("image", file);
    return apiClient
      .post("/api/lifestyle/nutrition/analyze-image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 60000,
      })
      .then((r) => r.data);
  },

  // Dashboard & Body Systems
  getDashboard: (params = {}) =>
    apiClient.get("/api/dashboard", { params }).then((r) => r.data),
  getBodySystems: () =>
    apiClient.get("/api/body-systems").then((r) => r.data),

  // AI Conversations & Chat
  listConversations: () =>
    apiClient.get("/api/ai/conversations").then((r) => r.data),
  createConversation: (payload = {}) =>
    apiClient.post("/api/ai/conversations", payload).then((r) => r.data),
  getConversation: (conversationId) =>
    apiClient
      .get(`/api/ai/conversations/${conversationId}`)
      .then((r) => r.data),
  sendConversationMessage: (conversationId, payload) =>
    apiClient
      .post(`/api/ai/conversations/${conversationId}/messages`, payload)
      .then((r) => r.data),
  deleteConversation: (conversationId) =>
    apiClient
      .delete(`/api/ai/conversations/${conversationId}`)
      .then((r) => r.data),
  sendAiChat: (payload) =>
    apiClient.post("/api/ai/chat", payload).then((r) => r.data),
  saveCustomGeminiConfig: (apiKey) =>
    apiClient
      .put("/api/ai/config/gemini", { api_key: apiKey })
      .then((r) => r.data),
  testCustomGeminiConfig: (apiKey = null) =>
    apiClient
      .post("/api/ai/config/gemini/test", {
        api_key: apiKey ? apiKey : null,
      })
      .then((r) => r.data),
  clearCustomGeminiConfig: () =>
    apiClient.delete("/api/ai/config/gemini").then((r) => r.data),
};
