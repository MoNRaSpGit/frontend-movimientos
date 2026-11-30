// Avisos en el celular y el numero en el icono de la app (30/11/2026).
import { fetchPushStatus, removePushSubscription, savePushSubscription } from "./movimientos.client";

export const isPushSupported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

async function getRegistration() {
  // Sin service worker (en desarrollo) "ready" no termina nunca.
  if (!(await navigator.serviceWorker.getRegistration())) throw new Error("La app todavía se está instalando. Probá de nuevo.");
  return navigator.serviceWorker.ready;
}

async function currentSubscription() {
  if (!isPushSupported()) return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export async function isPushOn() {
  return Notification.permission === "granted" && (await currentSubscription()) !== null;
}

// Tiene que llamarse desde un toque: el celular pide permiso.
export async function enablePush() {
  if ((await Notification.requestPermission()) !== "granted") {
    throw new Error("El celular no dio permiso. Activá las notificaciones de Movimientos en los ajustes.");
  }
  const registration = await getRegistration();
  const { publicKey } = await fetchPushStatus();
  const subscription =
    (await registration.pushManager.getSubscription()) ??
    (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey }));
  await savePushSubscription(subscription);
}

export async function disablePush() {
  const subscription = await currentSubscription();
  if (!subscription) return;
  await removePushSubscription(subscription.endpoint).catch(() => {});
  await subscription.unsubscribe().catch(() => {});
}

// El icono muestra los mensajes sin leer; sin pendientes se limpia todo.
export async function syncBadge() {
  const { unseen } = await fetchPushStatus();
  const badge = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
  if (unseen > 0) {
    await badge.setAppBadge?.(unseen);
    return;
  }
  await badge.clearAppBadge?.();
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration();
  for (const notification of (await registration?.getNotifications()) ?? []) notification.close();
}

// Al abrir la app se vuelve a anotar este aparato, por si el servidor lo olvido.
export async function refreshSubscription() {
  if (!isPushSupported() || Notification.permission !== "granted") return;
  const subscription = await currentSubscription();
  if (subscription) await savePushSubscription(subscription);
}
