import type { MovimientosAppSummary } from "../movimientos.types";

// Las tiendas (QQ y Ropa): visitas del dia y, en QQ, lo que llega desde la
// web de Logic Lab.
export function VisitStats({ app }: { app: MovimientosAppSummary }) {
  const stats = app.visitStats;
  const referrals = app.referrals;

  const tiles: (readonly [number, string])[] = stats
    ? [
        [stats.visits, "visitas"],
        [stats.views, "vistos"],
        [stats.carts, "carrito"],
        [stats.whatsapp, "WhatsApp"]
      ]
    : (app.stats ?? []).map((stat) => [stat.value, stat.label]);

  return (
    <>
      {tiles.length ? (
        <span className="mov-stats">
          {tiles.map(([value, label]) => (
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
      {app.ranking?.length ? (
        <table className="mov-ranking">
          <thead>
            <tr>
              <th>Por rubro</th>
              <th>Video</th>
              <th>Entero</th>
              <th>Cotizó</th>
              <th>WA</th>
            </tr>
          </thead>
          <tbody>
            {app.ranking.map((row) => (
              <tr key={row.label}>
                <th>{row.label}</th>
                {[row.videos, row.completed, row.quotes, row.whatsapp].map((value, index) => (
                  <td key={index} className={value ? "" : "is-zero"}>
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </>
  );
}
