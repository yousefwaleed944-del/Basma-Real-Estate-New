const API_BASE = (import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:4000`).replace(/\/$/, "");
const TOKEN_KEY = "basma-admin-token";

export type MarketingResource = "campaigns" | "contents" | "assets" | "audiences" | "offers" | "faqs";

export async function marketingRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) throw new Error("انتهت جلسة الإدارة. سجّل الدخول مرة أخرى.");
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const payload = await response.json().catch(() => ({}));
  if (response.status === 401 || response.status === 403) {
    localStorage.removeItem(TOKEN_KEY);
    throw new Error("جلسة الإدارة غير صالحة أو انتهت. سجّل الدخول مرة أخرى.");
  }
  if (!response.ok) throw new Error(payload.message || `تعذر تنفيذ الطلب (${response.status}).`);
  return payload as T;
}
