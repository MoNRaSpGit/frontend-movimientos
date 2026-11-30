import { useEffect, useState } from "react";
import { sendTestPush } from "../movimientos.client";
import { disablePush, enablePush, isPushOn, isPushSupported, refreshSubscription, syncBadge } from "../movimientos.push";

// Activar y probar los avisos. Tambien mantiene al dia el numero del icono.
export function PushNotices() {
  const [isOn, setIsOn] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [note, setNote] = useState("");
  const supported = isPushSupported();

  useEffect(() => {
    if (supported) void isPushOn().then(setIsOn).catch(() => {});
    void refreshSubscription().catch(() => {});
    const sync = () => {
      if (document.visibilityState === "visible") void syncBadge().catch(() => {});
    };
    // Al volver del detalle ya se leyeron los mensajes.
    const afterBack = () => window.setTimeout(sync, 500);
    sync();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("popstate", afterBack);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("popstate", afterBack);
    };
  }, [supported]);

  async function run(action: () => Promise<void>) {
    setIsBusy(true);
    setNote("");
    try {
      await action();
    } catch (error) {
      setNote(error instanceof Error ? error.message : "No se pudo.");
    } finally {
      setIsBusy(false);
    }
  }

  if (!supported) {
    return <p className="mov-push-note">Para recibir avisos, instalá Movimientos en la pantalla de inicio y abrilo desde ahí.</p>;
  }

  return (
    <section className="mov-push">
      {isOn ? (
        <>
          <p>🔔 Avisos activados en este aparato</p>
          <button
            type="button"
            disabled={isBusy}
            onClick={() =>
              void run(async () => {
                await enablePush();
                await sendTestPush();
                setNote("Salí de la app ahora: en unos segundos llegan 5 avisos.");
              })
            }
          >
            Probar avisos (5)
          </button>
          <button
            type="button"
            className="mov-push-off"
            disabled={isBusy}
            onClick={() =>
              void run(async () => {
                await disablePush();
                setIsOn(false);
              })
            }
          >
            Desactivar
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={isBusy}
          onClick={() =>
            void run(async () => {
              await enablePush();
              setIsOn(true);
            })
          }
        >
          {isBusy ? "Activando..." : "🔔 Activar avisos de mensajes"}
        </button>
      )}
      {note ? <p className="mov-push-note" role="status">{note}</p> : null}
    </section>
  );
}
