import { useState } from "react";
import type { MovimientosAppSummary } from "../movimientos.types";
import { isStale, lastSeenText, todayDayLabel } from "../movimientos.utils";
import { DayNav } from "./DayNav";

const MAX_PARTS = 3;

// Que paso, en un solo renglon: clientes (Gym/Agro), visitas (tiendas) o
// las acciones principales.
function summaryParts(app: MovimientosAppSummary): { text: string; kind?: string }[] {
  if (app.visitStats) {
    const { visits, views, carts, whatsapp } = app.visitStats;
    const parts = [
      { text: `${visits} ${visits === 1 ? "visita" : "visitas"}`, value: visits },
      { text: `${views} ${views === 1 ? "visto" : "vistos"}`, value: views },
      { text: `${carts} al carrito`, value: carts },
      { text: `${whatsapp} WhatsApp`, value: whatsapp }
    ].filter((part) => part.value > 0);
    if (parts.length) return parts;
  }
  const stats = (app.stats ?? []).filter((stat) => stat.value > 0);
  if (stats.length) {
    return stats.map((stat) => ({ text: `${stat.value} ${stat.value === 1 ? stat.label.replace(/s$/, "") : stat.label}` }));
  }
  const busy = (app.clients ?? []).filter((client) => client.count > 0);
  if (busy.length) return busy.map((client) => ({ text: `${client.label} ${client.count}` }));
  return (app.breakdown ?? []).slice(0, MAX_PARTS).map((entry) => ({ text: `${entry.label} ${entry.count}`, kind: entry.kind }));
}

type HomeScreenProps = {
  day: string;
  apps: MovimientosAppSummary[] | null;
  error: string;
  newCount: (app: MovimientosAppSummary) => number;
  onChangeDay: (day: string) => void;
  onOpen: (app: MovimientosAppSummary, clientKey?: string) => void;
  onRetry: () => void;
};

// Portada: arriba los proyectos que se movieron (el mas reciente primero),
// con QUE paso; abajo los quietos y hace cuanto.
export function HomeScreen({ day, apps, error, newCount, onChangeDay, onOpen, onRetry }: HomeScreenProps) {
  const isToday = day === todayDayLabel();
  const [showQuiet, setShowQuiet] = useState(false);
  const byRecent = (a: MovimientosAppSummary, b: MovimientosAppSummary) => (b.lastAt ?? "").localeCompare(a.lastAt ?? "");
  const active = (apps ?? []).filter((app) => app.count > 0).sort(byRecent);
  const quiet = (apps ?? []).filter((app) => app.count === 0).sort(byRecent);

  return (
    <main className="mov-shell">
      <header className="mov-top">
        <h1>Movimientos</h1>
        <DayNav day={day} onChange={onChangeDay} />
      </header>

      {error ? (
        <div className="mov-error">
          <p>{error}</p>
          <button type="button" onClick={onRetry}>
            Reintentar
          </button>
        </div>
      ) : null}
      {!error && !apps ? <div className="mov-skeleton" aria-label="Cargando" /> : null}

      {apps && !active.length ? <p className="mov-empty">Todavía no hubo movimientos.</p> : null}

      {active.length ? (
        <ul className="mov-cards">
          {active.map((app) => {
            const fresh = newCount(app);
            const referrals = app.referrals;
            return (
              <li key={app.key}>
                <button type="button" className="mov-card" onClick={() => onOpen(app)}>
                  <span className="mov-card__head">
                    <span className="mov-card__name">{app.label}</span>
                    {fresh > 0 ? <span className="mov-badge">{fresh}</span> : null}
                    {app.lastAt && isToday ? <span className="mov-card__last">{lastSeenText(app.lastAt).replace("hoy ", "")}</span> : null}
                  </span>
                  <span className="mov-card__summary">
                    {summaryParts(app).map((part) => (
                      <span key={part.text} className={part.kind ? `mov-part mov-part--${part.kind}` : "mov-part"}>
                        {part.text}
                      </span>
                    ))}
                  </span>
                  {referrals && referrals.whatsapp > 0 ? (
                    <span className="mov-referral">
                      ⭐ Posible venta tuya: <b>{referrals.whatsapp}</b> a WhatsApp
                    </span>
                  ) : referrals && referrals.visits > 0 ? (
                    <span className="mov-referral">
                      ⭐ <b>{referrals.visits}</b> desde Logic Lab
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {quiet.length ? (
        <section>
          <button type="button" className="mov-section" onClick={() => setShowQuiet((current) => !current)} aria-expanded={showQuiet}>
            Sin movimientos ({quiet.length}) {showQuiet ? "▴" : "▾"}
          </button>
          <ul className="mov-quiet" hidden={!showQuiet}>
            {quiet.map((app) => (
              <li key={app.key}>
                <button type="button" onClick={() => onOpen(app)}>
                  <span>{app.label}</span>
                  <span className={app.unavailable || isStale(app.lastAt) ? "mov-quiet__last is-stale" : "mov-quiet__last"}>
                    {app.unavailable ? "no se pudo cargar" : `último: ${lastSeenText(app.lastAt)}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
