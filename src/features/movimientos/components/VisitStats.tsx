import type { MovimientosAppSummary } from "../movimientos.types";

// Lo que paso entre nuestras webs: llegadas desde la otra (celeste) y las
// que terminaron en WhatsApp (magenta, posible venta).
export function Referrals({ app }: { app: MovimientosAppSummary }) {
  const referrals = app.referrals;
  if (!referrals) return null;
  const origin = app.key === "logiclab" ? "QQ Digital" : "Logic Lab";

  return (
    <>
      {referrals.visits > 0 ? (
        <span className="mov-arrival">
          ➜ <b>{referrals.visits}</b> {referrals.visits === 1 ? "llegó" : "llegaron"} desde {origin}
        </span>
      ) : null}
      {referrals.whatsapp > 0 ? (
        <span className="mov-referral">
          ⭐ Posible venta {app.key === "logiclab" ? "desde QQ Digital" : "tuya"}: <b>{referrals.whatsapp}</b> a WhatsApp
        </span>
      ) : null}
    </>
  );
}

// Numeros del dia: tiendas (QQ y Ropa) y la web de Logic Lab.
export function VisitStats({ app }: { app: MovimientosAppSummary }) {
  const stats = app.visitStats;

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
      <Referrals app={app} />
      {app.ranking?.length ? (
        <table className="mov-ranking">
          <thead>
            <tr>
              <th>Por rubro</th>
              <th>Eligió</th>
              <th>Video</th>
              <th>Precios</th>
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
