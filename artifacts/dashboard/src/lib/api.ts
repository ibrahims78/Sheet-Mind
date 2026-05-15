import { getToken } from "@/hooks/useAuth";

const BASE = "/api";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as any).error ?? `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  get:    <T>(path: string)                            => request<T>(path),
  post:   <T>(path: string, data?: unknown)            => request<T>(path, { method: "POST",  body: JSON.stringify(data) }),
  patch:  <T>(path: string, data?: unknown)            => request<T>(path, { method: "PATCH", body: JSON.stringify(data) }),
  put:    <T>(path: string, data?: unknown)            => request<T>(path, { method: "PUT",   body: JSON.stringify(data) }),
  delete: <T>(path: string)                            => request<T>(path, { method: "DELETE" }),
};
