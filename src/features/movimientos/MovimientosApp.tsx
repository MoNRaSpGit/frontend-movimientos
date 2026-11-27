import { useEffect, useRef, useState } from "react";
import { fetchSummary } from "./movimientos.client";
import type { MovimientosAppSummary } from "./movimientos.types";
import { loadSeenState, saveSeenState, todayDayLabel, type SeenState } from "./movimientos.utils";
import { DetailScreen } from "./components/DetailScreen";
import { HomeScreen } from "./components/HomeScreen";

const REFRESH_MS = 30_000;

// "Visto" por cliente: la clave es app:cliente (ej. "gym:alegym").
const clientSeenKey = (appKey: string, clientKey: string) => `${appKey}:${clientKey}`;

export function MovimientosApp() {
  const [day, setDay] = useState(todayDayLabel);
  // El resumen guarda de que dia es, para no mostrar el de otra fecha.
  const [summary, setSummary] = useState<{ day: string; apps: MovimientosAppSummary[] } | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [seen, setSeen] = useState<SeenState>(loadSeenState);
  const [open, setOpen] = useState<{ appKey: string; clientKey: string } | null>(null);
  const scrollRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    setError("");
    function load(silent: boolean) {
      fetchSummary(day)
        .then((apps) => {
          if (cancelled) return;
          setSummary({ day, apps });
          setError("");
        })
        .catch((loadError) => {
          if (!cancelled && !silent) setError(loadError instanceof Error ? loadError.message : "No se pudo cargar.");
        });
    }
    load(false);
    const intervalId = window.setInterval(() => load(true), REFRESH_MS);
    // Al volver a la app en el celular se actualiza enseguida.
    const onVisible = () => {
      if (document.visibilityState === "visible") load(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [day, reload]);

  // El boton "atras" del celular vuelve a la portada en vez de salir.
  useEffect(() => {
    const onPop = () => setOpen(null);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const isOpen = open !== null;
  useEffect(() => {
    window.scrollTo(0, isOpen ? 0 : scrollRef.current);
  }, [isOpen]);

  const apps = summary?.day === day ? summary.apps : null;

  // Lo que se esta mirando queda como visto (tambien lo que llega mientras tanto).
  useEffect(() => {
    if (!open || !apps) return;
    const app = apps.find((entry) => entry.key === open.appKey);
    if (!app) return;
    const entries: Record<string, number> = app.clients
      ? Object.fromEntries(
          app.clients
            .filter((client) => !open.clientKey || client.key === open.clientKey)
            .map((client) => [clientSeenKey(app.key, client.key), client.count])
        )
      : { [app.key]: app.count };
    setSeen((current) => {
      const next = { ...current, [day]: { ...(current[day] ?? {}), ...entries } };
      saveSeenState(next);
      return next;
    });
  }, [open, apps, day]);

  function seenCount(key: string) {
    return seen[day]?.[key] ?? 0;
  }

  function newCount(app: MovimientosAppSummary) {
    if (app.clients) {
      return app.clients.reduce((sum, client) => sum + Math.max(0, client.count - seenCount(clientSeenKey(app.key, client.key))), 0);
    }
    return Math.max(0, app.count - seenCount(app.key));
  }

  function handleOpen(app: MovimientosAppSummary, clientKey = "") {
    scrollRef.current = window.scrollY;
    window.history.pushState({ detail: true }, "");
    setOpen({ appKey: app.key, clientKey });
  }

  // Para el detalle sirve la ultima lista aunque se este cambiando de dia (en
  // ese rato no se muestran numeros del dia anterior).
  const knownApp = open ? summary?.apps.find((app) => app.key === open.appKey) : undefined;

  if (open && knownApp) {
    const app: MovimientosAppSummary = apps
      ? knownApp
      : {
          ...knownApp,
          count: 0,
          clients: knownApp.clients?.map((client) => ({ ...client, count: 0 })),
          visitStats: undefined,
          referrals: undefined,
          stats: undefined,
          ranking: undefined
        };
    return (
      <DetailScreen
        app={app}
        day={day}
        clientKey={open.clientKey}
        onChangeDay={setDay}
        onChangeClient={(clientKey) => setOpen({ appKey: open.appKey, clientKey })}
        onBack={() => window.history.back()}
      />
    );
  }

  return (
    <HomeScreen
      day={day}
      apps={apps}
      error={error}
      newCount={newCount}
      onChangeDay={setDay}
      onOpen={handleOpen}
      onRetry={() => setReload((value) => value + 1)}
    />
  );
}
