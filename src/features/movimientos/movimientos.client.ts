import { API_BASE_URL } from "../../shared/config/api";
import type { MovimientosAppSummary, MovimientosDetailItem } from "./movimientos.types";

function buildUrl(path: string) {
  return `${API_BASE_URL}/api/v1/movimientos${path}`;
}

// (30/11/2026) Movimientos pide clave. La sesion queda en este aparato hasta
// tocar "Cerrar sesion".
const TOKEN_KEY = "movimientos-sesion";
export const SESSION_LOST_EVENT = "movimientos-sin-sesion";

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

function setToken(token: string) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Sin almacenamiento habra que volver a entrar.
  }
}

export async function login(password: string) {
  const response = await fetch(buildUrl("/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password })
  });
  const data = (await response.json().catch(() => ({}))) as { token?: string; message?: string };
  if (!response.ok || !data.token) throw new Error(data.message || "No se pudo entrar.");
  setToken(data.token);
}

export async function logout() {
  const token = getToken();
  setToken("");
  await fetch(buildUrl("/logout"), { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(buildUrl(path), {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${getToken()}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  if (response.status === 401) {
    setToken("");
    window.dispatchEvent(new Event(SESSION_LOST_EVENT));
  }
  if (!response.ok) {
    throw new Error("No se pudo cargar la información.");
  }

  return response.json() as Promise<T>;
}

// Avisos en el celular.
export function fetchPushStatus() {
  return request<{ publicKey: string; unseen: number }>("/push/status");
}

export function savePushSubscription(subscription: PushSubscription) {
  const { endpoint, keys } = subscription.toJSON();
  return request("/push/subscribe", { endpoint, keys });
}

export function removePushSubscription(endpoint: string) {
  return request("/push/unsubscribe", { endpoint });
}

export function sendTestPush() {
  return request<{ devices: number }>("/push/test", {});
}

// date (YYYY-MM-DD): resumen de ese dia; sin date, hoy.
export function fetchSummary(date?: string) {
  return request<MovimientosAppSummary[]>(date ? `/summary?date=${encodeURIComponent(date)}` : "/summary");
}

// client: un cliente de la app (ej. un gimnasio); sin client, todos juntos.
export function fetchDetail(appKey: string, date?: string, client?: string) {
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  if (client) params.set("client", client);
  const query = params.toString() ? `?${params}` : "";
  return request<MovimientosDetailItem[]>(`/${appKey}/detail${query}`);
}
