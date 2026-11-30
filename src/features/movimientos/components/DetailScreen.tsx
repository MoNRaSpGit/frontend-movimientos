import { useEffect, useState } from "react";
import { fetchDetail } from "../movimientos.client";
import type { MovimientosAppSummary, MovimientosDetailItem } from "../movimientos.types";
import { lastSeenText, todayDayLabel } from "../movimientos.utils";
import { DayNav } from "./DayNav";
import { VisitStats } from "./VisitStats";

const REFRESH_MS = 30_000;

// Mismo criterio que el servidor: la accion sin el "(Rosendo)" del final.
const actionOf = (item: MovimientosDetailItem) => item.label.replace(/ \([^()]*\)$/, "");

// En los filtros alcanza con lo corto: "Entró" en vez de "Visitante · entró".
const filterText = (action: string) => {
  const short = action.replace(/^Visitante · /, "");
  return short.charAt(0).toUpperCase() + short.slice(1);
};

type DetailScreenProps = {
  app: MovimientosAppSummary;
  day: string;
  clientKey: string;
  onChangeDay: (day: string) => void;
  onChangeClient: (clientKey: string) => void;
  onBack: () => void;
};

// Un proyecto: resumen arriba, filtros por cliente y por tipo, y la lista del
// dia con la hora a la izquierda. Se refresca sola.
export function DetailScreen({ app, day, clientKey, onChangeDay, onChangeClient, onBack }: DetailScreenProps) {
  const [items, setItems] = useState<MovimientosDetailItem[] | null>(null);
  const [error, setError] = useState("");
  const [action, setAction] = useState("");
  // Persona abierta (queda abierta aunque la lista se refresque).
  const [openKey, setOpenKey] = useState("");

  useEffect(() => {
    let cancelled = false;
    setItems(null);
    setError("");
    setAction("");
    function load(silent: boolean) {
      fetchDetail(app.key, day, clientKey || undefined)
        .then((result) => {
          if (cancelled) return;
          setItems(result);
          setError("");
        })
        .catch((loadError) => {
          if (!cancelled && !silent) setError(loadError instanceof Error ? loadError.message : "No se pudo cargar el detalle.");
        });
    }
    load(false);
    const intervalId = window.setInterval(() => load(true), REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [app.key, day, clientKey]);

  const counts = new Map<string, number>();
  for (const item of items ?? []) counts.set(actionOf(item), (counts.get(actionOf(item)) ?? 0) + 1);
  // Si el filtro elegido ya no tiene nada, se muestra todo.
  const activeAction = counts.has(action) ? action : "";
  const visible = (items ?? []).filter((item) => !activeAction || actionOf(item) === activeAction);

  return (
    <main className="mov-shell">
      <header className="mov-top mov-top--sticky">
        <div className="mov-top__row">
          <button type="button" className="mov-back" onClick={onBack} aria-label="Volver">
            ‹
          </button>
          <h1>{app.label}</h1>
        </div>
        <DayNav day={day} onChange={onChangeDay} />
        {app.clients ? (
          <div className="mov-tabs" role="group" aria-label="Cliente">
            {[{ key: "", label: "Todos", count: app.count }, ...app.clients].map((client) => (
              <button
                key={client.key || "todos"}
                type="button"
                className={client.key === clientKey ? "mov-tab is-active" : "mov-tab"}
                onClick={() => onChangeClient(client.key)}
              >
                {client.label} <b>{client.count}</b>
              </button>
            ))}
          </div>
        ) : null}
      </header>

      <VisitStats app={app} />

      {counts.size > 1 ? (
        <div className="mov-filters" role="group" aria-label="Tipo de movimiento">
          <button type="button" className={activeAction ? "mov-chip" : "mov-chip is-active"} onClick={() => setAction("")}>
            Todo <b>{items?.length}</b>
          </button>
          {[...counts.entries()].map(([label, count]) => (
            <button
              key={label}
              type="button"
              className={label === activeAction ? "mov-chip is-active" : "mov-chip"}
              onClick={() => setAction(label === activeAction ? "" : label)}
            >
              {filterText(label)} <b>{count}</b>
            </button>
          ))}
        </div>
      ) : null}

      {error ? <p className="mov-error">{error}</p> : null}
      {!error && !items ? <div className="mov-skeleton" aria-label="Cargando" /> : null}
      {!error && items && items.length === 0 ? (
        <p className="mov-empty">
          Sin movimientos {day === todayDayLabel() ? "hoy" : "ese día"}.
          {app.lastAt ? <small>Último: {lastSeenText(app.lastAt)}</small> : null}
        </p>
      ) : null}

      <ul className="mov-timeline">
        {visible.map((item, index) => {
          const key = item.key ?? `${item.time}-${index}`;
          const className = item.kind ? `mov-event mov-event--${item.kind}` : "mov-event";
          const time = <span className="mov-event__time">{item.time.replace(/\s*([ap])\.\s*m\./, " $1m")}</span>;
          const body = (
            <span className="mov-event__body">
              <span className="mov-event__label">{item.label}</span>
              {item.detail ? <span className="mov-event__text">{item.detail}</span> : null}
              {item.steps ? <span className="mov-event__more">{openKey === key ? "Ocultar ▴" : "Ver paso a paso ▾"}</span> : null}
            </span>
          );
          if (item.phone) {
            // Uruguayo (099...) -> 598 99...
            const digits = item.phone.replace(/\D/g, "");
            const international = digits.startsWith("0") ? `598${digits.slice(1)}` : digits;
            return (
              <li key={key} className={className}>
                {time}
                <span className="mov-event__body">
                  <span className="mov-event__label">{item.label}</span>
                  <span className="mov-event__text">{item.detail}</span>
                  <a className="mov-event__reply" href={`https://wa.me/${international}`} target="_blank" rel="noopener">
                    Responder al {item.phone}
                  </a>
                </span>
              </li>
            );
          }
          if (!item.steps) {
            return (
              <li key={key} className={className}>
                {time}
                {body}
              </li>
            );
          }
          return (
            <li key={key} className="mov-person">
              <button type="button" className={className} aria-expanded={openKey === key} onClick={() => setOpenKey(openKey === key ? "" : key)}>
                {time}
                {body}
              </button>
              {openKey === key ? (
                <ol className="mov-steps">
                  {item.steps.map((step, position) => (
                    <li key={position} className={step.strong ? "is-strong" : ""}>
                      <span>{step.time}</span>
                      {step.text}
                    </li>
                  ))}
                </ol>
              ) : null}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
