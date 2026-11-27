import type { MovimientosAppSummary } from "../movimientos.types";

// Las tiendas (QQ y Ropa): visitas del dia y, en QQ, lo que llega desde la
// web de Logic Lab.
export function VisitStats({ app }: { app: MovimientosAppSummary }) {
  const stats = app.visitStats;
  const referrals = app.referrals;

  return (
    <>
      {stats ? (
        <span className="mov-stats">
          {(
            [
              [stats.visits, "visitas"],
              [stats.views, "vistos"],
              [stats.carts, "carrito"],
              [stats.whatsapp, "WhatsApp"]
            ] as const
          ).map(([value, label]) => (
            <span key={label} className={value > 0 ? "mov-stats__item" : "mov-stats__item is-zero"}>
              <b>{value}</b>
              <small>{label}</small>
            </span>
          ))}
        </span>
      ) : null}
      {referrals && (referrals.visits > 0 || referrals.whatsapp > 0) ? (
        <span className="mov-referral">
          ⭐ Desde {app.key === "logiclab" ? "Qq" : "Logic Lab"}: <b>{referrals.visits}</b> {referrals.visits === 1 ? "visita" : "visitas"} · <b>{referrals.whatsapp}</b> a WhatsApp
        </span>
      ) : null}
    </>
  );
}
