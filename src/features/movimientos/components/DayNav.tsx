import { dayTitle, shiftDay, todayDayLabel } from "../movimientos.utils";

// Cambiar de dia: flechas grandes y, al tocar el nombre, el calendario.
export function DayNav({ day, onChange }: { day: string; onChange: (day: string) => void }) {
  const today = todayDayLabel();

  return (
    <div className="mov-daynav">
      <button type="button" className="mov-daynav__arrow" onClick={() => onChange(shiftDay(day, -1))} aria-label="Día anterior">
        ‹
      </button>
      <label className="mov-daynav__label">
        <span>{dayTitle(day)}</span>
        <input
          type="date"
          value={day}
          max={today}
          onChange={(event) => event.target.value && onChange(event.target.value)}
          onClick={(event) => event.currentTarget.showPicker?.()}
          aria-label="Elegir fecha"
        />
      </label>
      <button
        type="button"
        className="mov-daynav__arrow"
        onClick={() => onChange(shiftDay(day, 1))}
        disabled={day >= today}
        aria-label="Día siguiente"
      >
        ›
      </button>
    </div>
  );
}
