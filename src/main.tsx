import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MovimientosGate } from "./features/movimientos/components/MovimientosGate";
import "./styles/global.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MovimientosGate />
  </StrictMode>
);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}
