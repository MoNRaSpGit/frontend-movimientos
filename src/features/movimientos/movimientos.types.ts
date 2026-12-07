// Una app del monorepo (14/10/2026, pedido explicito: "tipo agro, cucu,
// gym, etcetera... y que si hay algun movimiento aparezca una
// notificacion... un 1 ahi nomas, algo simple").
// Sub-tarjeta de un cliente dentro de una app (hoy solo Gym: Ale Gym,
// Pablo M, Otros -- pedido explicito 23/10/2026).
export type MovimientosClientSummary = {
  key: string;
  label: string;
  count: number;
};

export type MovimientosAppSummary = {
  key: string;
  label: string;
  // Si viene, al entrar a la app se elige primero el cliente.
  clients?: MovimientosClientSummary[];
  // Cantidad de movimientos de HOY (altas/ediciones/borrados/ventas,
  // segun lo que tenga sentido para cada app). 0 = sin novedades.
  count: number;
  // Solo QQ: visitas de hoy al catalogo.
  visitsToday?: number;
  visitStats?: { visits: number; views: number; carts: number; whatsapp: number };
  // Solo QQ: derivados desde la web de Logic Lab.
  referrals?: { visits: number; whatsapp: number };
  // Que paso en el dia, agrupado por accion.
  breakdown?: { label: string; count: number; kind?: MovimientosDetailItem["kind"] }[];
  // Ultimo movimiento de siempre (ISO).
  lastAt?: string | null;
  // Totales del dia y por rubro (web de Logic Lab).
  stats?: { label: string; value: number }[];
  ranking?: { label: string; videos: number; completed: number; quotes: number; whatsapp: number }[];
  // El servidor no pudo leer este proyecto.
  unavailable?: boolean;
};

export type MovimientosDetailItem = {
  time: string;
  label: string;
  detail: string;
  // "credito": venta fiada. "referido": posible venta nuestra en Qq. Se resaltan.
  kind?: "credito" | "pago" | "referido" | "llegada" | "accion" | "mensaje";
  // Mensaje de la web: WhatsApp para responder.
  phone?: string;
  // Paso a paso de una persona (web de Logic Lab): se abre al tocar.
  steps?: { time: string; text: string; strong?: boolean }[];
  key?: string;
};

export type MovimientosDetail = {
  key: string;
  label: string;
  items: MovimientosDetailItem[];
};
