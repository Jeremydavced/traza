"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-1 items-center justify-center bg-[#FAF9F6] p-6">
      <div className="max-w-sm rounded-2xl border border-[#E5E2DA] bg-white p-6 text-center">
        <h1 className="text-lg font-semibold tracking-tight text-zinc-900">
          Algo se interrumpió
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Tu plano sigue guardado en este dispositivo. Vuelve a abrir el editor y continúa donde
          lo dejaste.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-4 w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          Volver al editor
        </button>
      </div>
    </div>
  );
}
