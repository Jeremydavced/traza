"use client";

import { useEffect } from "react";

/**
 * Registra el service worker que guarda la app para usarla sin conexión.
 * En desarrollo no se registra para no interferir con la recarga en caliente.
 */
export function ServiceWorkerSetup() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  return null;
}
