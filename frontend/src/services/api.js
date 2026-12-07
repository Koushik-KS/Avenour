import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.trim() || "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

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
  getHealth: () => apiClient.get("/api/health").then((r) => r.data),

  getProfile: (userId = "default-user") =>
    apiClient.get("/api/profile", { params: { user_id: userId } }).then((r) => r.data),

  saveProfile: (payload) =>
    apiClient.put("/api/profile", payload).then((r) => r.data),

  getMeasurements: (userId = "default-user") =>
    apiClient
      .get("/api/profile/measurements", { params: { user_id: userId } })
      .then((r) => r.data),

  getLifestyleRecords: (params = {}) =>
    apiClient
      .get("/api/lifestyle", { params: { user_id: "default-user", ...params } })
      .then((r) => r.data),

  createLifestyleRecord: (payload) =>
    apiClient.post("/api/lifestyle", payload).then((r) => r.data),

  updateLifestyleRecord: (recordId, payload) =>
    apiClient.put(`/api/lifestyle/${recordId}`, payload).then((r) => r.data),

  deleteLifestyleRecord: (recordId) =>
    apiClient.delete(`/api/lifestyle/${recordId}`).then((r) => r.data),

  getDashboard: (params = {}) =>
    apiClient
      .get("/api/dashboard", { params: { user_id: "default-user", ...params } })
      .then((r) => r.data),

  getBodySystems: (userId = "default-user") =>
    apiClient
      .get("/api/body-systems", { params: { user_id: userId } })
      .then((r) => r.data),

  analyzeBodyImpact: (payload) =>
    apiClient.post("/api/body-impact", payload).then((r) => r.data),

  getCauseEffect: (userId = "default-user") =>
    apiClient
      .get("/api/cause-effect", { params: { user_id: userId } })
      .then((r) => r.data),

  getBodyEvolution: (params = {}) =>
    apiClient
      .get("/api/evolution", { params: { user_id: "default-user", ...params } })
      .then((r) => r.data),

  sendAiChat: (payload) =>
    apiClient.post("/api/ai/chat", payload).then((r) => r.data),
};
