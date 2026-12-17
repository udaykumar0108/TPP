import { API_BASE_URL } from './config/apiBase'
import type {
  AttendanceStatus,
  NavigationResponse,
  NotificationItem,
  NotificationPreferenceItem,
  Opportunity,
  OpportunityType,
  Page,
  ParticipantSummary,
  Participation,
  ParticipationStatus,
} from "./types";

const API_URL = API_BASE_URL;

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = sessionStorage.getItem("tpp_access_token");
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  navigation: () => request<NavigationResponse>("/api/navigation"),
  unreadCount: () => request<{ count: number }>("/api/notifications/unread-count"),
  opportunities: (filters: { search?: string; type?: OpportunityType | ""; category?: string }) => {
    const query = new URLSearchParams();
    if (filters.search) query.set("search", filters.search);
    if (filters.type) query.set("opportunity_type", filters.type);
    if (filters.category) query.set("category", filters.category);
    return request<Page<Opportunity>>(`/api/opportunities?${query}`);
  },
  opportunity: (id: number) => request<Opportunity>(`/api/opportunities/${id}`),
  register: (id: number) =>
    request<Participation>(`/api/opportunities/${id}/register`, { method: "POST" }),
  myParticipations: () => request<Page<Participation>>("/api/students/me/participations"),
  cancelParticipation: (id: number) =>
    request<Participation>(`/api/participations/${id}/cancel`, { method: "POST" }),
  participants: (search = "") => {
    const query = new URLSearchParams();
    if (search) query.set("search", search);
    return request<Page<ParticipantSummary>>(`/api/providers/me/participants?${query}`);
  },
  reviewParticipation: (id: number, status: Extract<ParticipationStatus, "APPROVED" | "REJECTED">) =>
    request<Participation>(`/api/participations/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  recordAttendance: (id: number, attendance: AttendanceStatus) =>
    request<Participation>(`/api/participations/${id}/attendance`, {
      method: "POST",
      body: JSON.stringify({ attendance }),
    }),
  completeParticipation: (id: number, certificate_reference?: string) =>
    request<Participation>(`/api/participations/${id}/complete`, {
      method: "POST",
      ...(certificate_reference ? { body: JSON.stringify({ certificate_reference }) } : {}),
    }),
  notifications: () => request<Page<NotificationItem>>("/api/notifications"),
  markRead: (id: number) =>
    request<NotificationItem>(`/api/notifications/${id}/read`, { method: "PATCH" }).then((item) => {
      window.dispatchEvent(new Event("tpp:notifications-updated"));
      return item;
    }),
  markAllRead: () =>
    request<{ updated: number }>("/api/notifications/read-all", { method: "PATCH" }).then((result) => {
      window.dispatchEvent(new Event("tpp:notifications-updated"));
      return result;
    }),
  notificationPreferences: () =>
    request<{ items: NotificationPreferenceItem[] }>("/api/notifications/preferences"),
  saveNotificationPreferences: (preferences: Record<string, boolean>) =>
    request<{ items: NotificationPreferenceItem[] }>("/api/notifications/preferences", {
      method: "PATCH",
      body: JSON.stringify(preferences),
    }),
};
