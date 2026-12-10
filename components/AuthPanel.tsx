"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase";

interface AuthPanelProps {
  onClose: () => void;
}

export function AuthPanel({ onClose }: AuthPanelProps) {
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Falta configurar Supabase en este despliegue.");
      return;
    }

    setLoading(true);
    setError(null);
    setNotice(null);

    if (mode === "signIn") {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) setError(signInError.message);
      else onClose();
    } else {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (signUpError) setError(signUpError.message);
      else if (data.session) onClose();
      else setNotice("Revisa tu correo para confirmar la cuenta y vuelve a entrar.");
    }

    setLoading(false);
  }

  async function handleGoogle() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Falta configurar Supabase en este despliegue.");
      return;
    }
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (oauthError) setError(oauthError.message);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div className="w-full rounded-t-2xl border border-[#E5E2DA] bg-white p-5 shadow-xl sm:max-w-sm sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-zinc-900">
              ¿Quieres guardar tu plano?
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Inicia sesión y tu cuarto te espera en cualquier dispositivo. Tu dibujo no se pierde.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          className="mt-4 w-full rounded-xl border border-[#DFDCD3] bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:border-zinc-400 hover:bg-[#FAF9F6]"
        >
          Continuar con Google
        </button>

        <div className="my-4 flex items-center gap-3 text-xs text-zinc-400">
          <span className="h-px flex-1 bg-[#E5E2DA]" />
          <span>o con tu correo</span>
          <span className="h-px flex-1 bg-[#E5E2DA]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block text-sm">
            <span className="text-zinc-600">Correo</span>
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              className="mt-1 w-full rounded-lg border border-[#E2DFD7] bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </label>
          <label className="block text-sm">
            <span className="text-zinc-600">Contraseña</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={mode === "signIn" ? "current-password" : "new-password"}
              className="mt-1 w-full rounded-lg border border-[#E2DFD7] bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}
          {notice && <p className="text-sm text-emerald-700">{notice}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            {mode === "signIn" ? "Iniciar sesión" : "Crear cuenta"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setMode(mode === "signIn" ? "signUp" : "signIn");
            setError(null);
            setNotice(null);
          }}
          className="mt-3 w-full text-center text-sm text-emerald-700 underline"
        >
          {mode === "signIn" ? "No tengo cuenta, quiero crear una" : "Ya tengo cuenta"}
        </button>
      </div>
    </div>
  );
}
