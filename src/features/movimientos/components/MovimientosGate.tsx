import { useEffect, useState, type FormEvent } from "react";
import { getToken, login, logout, SESSION_LOST_EVENT } from "../movimientos.client";
import { MovimientosApp } from "../MovimientosApp";
import { disablePush } from "../movimientos.push";
import { PushNotices } from "./PushNotices";

// Sin sesion se pide la clave; con sesion, la app y "Cerrar sesión" al pie.
export function MovimientosGate() {
  const [isLogged, setIsLogged] = useState(() => getToken() !== "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    const onLost = () => setIsLogged(false);
    window.addEventListener(SESSION_LOST_EVENT, onLost);
    return () => window.removeEventListener(SESSION_LOST_EVENT, onLost);
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!password.trim() || isSending) return;
    setIsSending(true);
    setError("");
    try {
      await login(password.trim());
      setPassword("");
      setIsLogged(true);
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "No se pudo entrar.");
    } finally {
      setIsSending(false);
    }
  }

  if (!isLogged) {
    return (
      <form className="mov-login" onSubmit={handleSubmit}>
        <h1>Movimientos</h1>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Clave"
          aria-label="Clave"
          autoComplete="current-password"
          autoCapitalize="none"
          autoFocus
        />
        {error ? <p className="mov-error">{error}</p> : null}
        <button type="submit" disabled={isSending}>
          {isSending ? "Entrando..." : "Entrar"}
        </button>
      </form>
    );
  }

  return (
    <>
      <MovimientosApp />
      <PushNotices />
      <button
        type="button"
        className="mov-logout"
        onClick={() => {
          // Primero se dan de baja los avisos: hace falta la sesion.
          void disablePush()
            .catch(() => {})
            .then(logout)
            .then(() => setIsLogged(false));
        }}
      >
        Cerrar sesión
      </button>
    </>
  );
}
