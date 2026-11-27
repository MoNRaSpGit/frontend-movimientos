// Fechas, textos y "visto" de Movimientos.
const TIME_ZONE = "America/Montevideo";

// YYYY-MM-DD de una fecha en Montevideo.
export function dayLabelOf(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function todayDayLabel() {
  return dayLabelOf(new Date());
}

export function shiftDay(day: string, offset: number) {
  const date = new Date(`${day}T12:00:00-03:00`);
  date.setUTCDate(date.getUTCDate() + offset);
  return dayLabelOf(date);
}

function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

// "Hoy", "Ayer" o "mié 25/11".
export function dayTitle(day: string) {
  const ago = daysBetween(day, todayDayLabel());
  if (ago === 0) return "Hoy";
  if (ago === 1) return "Ayer";
  const date = new Date(`${day}T12:00:00-03:00`);
  const weekday = new Intl.DateTimeFormat("es-UY", { timeZone: TIME_ZONE, weekday: "short" }).format(date).replace(".", "");
  return `${weekday} ${day.slice(8, 10)}/${day.slice(5, 7)}`;
}

// Cuanto hace del ultimo movimiento: "hoy 07:19", "ayer", "hace 5 días".
export function lastSeenText(iso: string | null | undefined) {
  if (!iso) return "sin registros";
  const date = new Date(iso);
  const ago = daysBetween(dayLabelOf(date), todayDayLabel());
  const time = date.toLocaleTimeString("es-UY", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", hour12: false });
  if (ago <= 0) return `hoy ${time}`;
  if (ago === 1) return `ayer ${time}`;
  return `hace ${ago} días`;
}

// Hace una semana o mas sin nada: se marca para mirarlo.
export function isStale(iso: string | null | undefined) {
  return !!iso && daysBetween(dayLabelOf(new Date(iso)), todayDayLabel()) >= 7;
}

// "Visto" por dia: el globito muestra solo lo nuevo desde la ultima vez que
// se abrio el proyecto. Se guardan los ultimos 30 dias (misma clave de antes).
const SEEN_STORAGE_KEY = "movimientos-seen-by-day";
const SEEN_DAYS_KEPT = 30;

export type SeenState = Record<string, Record<string, number>>;

export function loadSeenState(): SeenState {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(SEEN_STORAGE_KEY) || "{}") as SeenState;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSeenState(state: SeenState) {
  try {
    const trimmed: SeenState = {};
    for (const day of Object.keys(state).sort().slice(-SEEN_DAYS_KEPT)) trimmed[day] = state[day];
    window.localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Sin almacenamiento: solo no se recuerda lo visto.
  }
}
