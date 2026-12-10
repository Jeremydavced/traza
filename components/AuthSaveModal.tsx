"use client";

import { CloudCheck, X } from "lucide-react";

interface AuthSaveModalProps {
  open: boolean;
  canSignIn: boolean;
  onClose: () => void;
  onSignIn: () => void;
}

export function AuthSaveModal({ open, canSignIn, onClose, onSignIn }: AuthSaveModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-30 grid place-items-center bg-zinc-950/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <CloudCheck aria-hidden className="text-emerald-700" />
          <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-lg p-1">
            <X size={20} />
          </button>
        </div>
        <h2 id="auth-modal-title" className="mt-3 text-lg font-semibold text-zinc-900">
          ¿Quieres guardar tu plano?
        </h2>
        <p className="mt-1 text-sm text-zinc-600">
          {canSignIn ? "Inicia sesión sin perder tu dibujo actual." : "El acceso a tu cuenta no está disponible ahora. Tu dibujo se queda en este dispositivo."}
        </p>
        {canSignIn && (
          <button type="button" onClick={onSignIn} className="mt-4 w-full rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
            Iniciar sesión o crear cuenta
          </button>
        )}
      </div>
    </div>
  );
}
