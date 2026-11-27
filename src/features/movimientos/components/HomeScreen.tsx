import type { MovimientosAppSummary } from "../movimientos.types";
import { isStale, lastSeenText, todayDayLabel } from "../movimientos.utils";
import { DayNav } from "./DayNav";
import { VisitStats } from "./VisitStats";

const MAX_CHIPS = 4;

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
  const byRecent = (a: MovimientosAppSummary, b: MovimientosAppSummary) => (b.lastAt ?? "").localeCompare(a.lastAt ?? "");
  const active = (apps ?? []).filter((app) => app.count > 0).sort(byRecent);
  const quiet = (apps ?? []).filter((app) => app.count === 0).sort(byRecent);
  const total = active.reduce((sum, app) => sum + app.count, 0);

  return (
    <main className="mov-shell">
      <header className="mov-top">
        <h1>Movimientos</h1>
        <DayNav day={day} onChange={onChangeDay} />
        {apps ? (
          <p className="mov-muted">
            {total === 0
              ? "Todavía no hubo movimientos."
              : `${total} ${total === 1 ? "movimiento" : "movimientos"} en ${active.length} ${active.length === 1 ? "proyecto" : "proyectos"}`}
          </p>
        ) : null}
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

      {active.length ? (
        <ul className="mov-cards">
          {active.map((app) => {
            const fresh = newCount(app);
            const chips = app.breakdown ?? [];
            const busyClients = (app.clients ?? []).filter((client) => client.count > 0);
            return (
              <li key={app.key} className={fresh > 0 ? "mov-card has-new" : "mov-card"}>
                <button type="button" className="mov-card__main" onClick={() => onOpen(app)}>
                  <span className="mov-card__head">
                    <span className="mov-card__name">{app.label}</span>
                    {fresh > 0 ? <span className="mov-badge">{fresh} {fresh === 1 ? "nuevo" : "nuevos"}</span> : null}
                    <span className="mov-card__count">{app.count}</span>
                  </span>
                  {isToday && app.lastAt ? <span className="mov-card__last">Último: {lastSeenText(app.lastAt)}</span> : null}
                  <VisitStats app={app} />
                  {/* En las tiendas, lo de los visitantes ya esta en los numeros de arriba. */}
                  <span className="mov-chips">
                    {chips
                      .filter((chip) => !app.visitStats || !chip.label.startsWith("Visitante"))
                      .slice(0, MAX_CHIPS)
                      .map((chip) => (
                        <span key={chip.label} className={chip.kind ? `mov-chip mov-chip--${chip.kind}` : "mov-chip"}>
                          {chip.label} <b>{chip.count}</b>
                        </span>
                      ))}
                  </span>
                </button>
                {busyClients.length ? (
                  <div className="mov-card__clients">
                    {busyClients.map((client) => (
                      <button key={client.key} type="button" onClick={() => onOpen(app, client.key)}>
                        {client.label} <b>{client.count}</b>
                      </button>
                    ))}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}

      {quiet.length ? (
        <section>
          <h2 className="mov-section">Sin movimientos {isToday ? "hoy" : "ese día"}</h2>
          <ul className="mov-quiet">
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
