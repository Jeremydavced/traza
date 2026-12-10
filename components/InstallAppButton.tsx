"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";

/** Evento que Chrome y Edge lanzan cuando la app se puede instalar. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);

  useEffect(() => {
    function capture(event: Event) {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    }

    function clear() {
      setInstallPrompt(null);
    }

    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", clear);
    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", clear);
    };
  }, []);

  if (!installPrompt) return null;

  return (
    <button
      type="button"
      onClick={async () => {
        await installPrompt.prompt();
        setInstallPrompt(null);
      }}
      title="Guarda Traza en tu dispositivo para abrirla sin conexión"
      className="flex items-center gap-1.5 rounded-lg border border-[#DFDCD3] px-3 py-2 text-xs font-medium text-zinc-800 hover:bg-[#FAF9F6]"
    >
      <Download className="h-3.5 w-3.5" />
      Instalar app
    </button>
  );
}
