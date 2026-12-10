"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import PanelAcceso from "@/components/PanelAcceso";
import PlanoSvg from "@/components/PlanoSvg";
import { CATALOGO, type ItemCatalogo } from "@/lib/catalogo";
import { aCuadricula, ajustar, areaLibre, medidas, revisar } from "@/lib/geometria";
import { cargarPlano, guardarPlano } from "@/lib/planos";
import { obtenerSupabase, supabaseConfigurado } from "@/lib/supabase";
import { PLANO_INICIAL, type Mueble, type Plano } from "@/lib/tipos";

const CLAVE_BORRADOR = "cabe:borrador";

type EstadoGuardado =
  | { tipo: "quieto" }
  | { tipo: "guardando" }
  | { tipo: "listo" }
  | { tipo: "error"; mensaje: string };

export default function Editor() {
  const [plano, setPlano] = useState<Plano>(PLANO_INICIAL);
  const [nombre, setNombre] = useState("Mi cuarto");
  const [seleccionado, setSeleccionado] = useState<string | null>(null);
  const [colocando, setColocando] = useState<ItemCatalogo | null>(null);
  const [correoSesion, setCorreoSesion] = useState<string | null>(null);
  const [mostrarAcceso, setMostrarAcceso] = useState(false);
  const [guardado, setGuardado] = useState<EstadoGuardado>({ tipo: "quieto" });

  const problemas = useMemo(() => revisar(plano), [plano]);
  const mueble = plano.muebles.find((m) => m.id === seleccionado) ?? null;

  useEffect(() => {
    const guardadoLocal = localStorage.getItem(CLAVE_BORRADOR);
    if (!guardadoLocal) return;
    try {
      setPlano(JSON.parse(guardadoLocal) as Plano);
    } catch {
      localStorage.removeItem(CLAVE_BORRADOR);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(plano));
  }, [plano]);

  useEffect(() => {
    const supabase = obtenerSupabase();
    if (!supabase) return;

    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setCorreoSesion(sesion?.user.email ?? null);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setCorreoSesion(session?.user.email ?? null);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!correoSesion) return;
    cargarPlano()
      .then((remoto) => {
        if (!remoto) return;
        setPlano((actual) => (actual.muebles.length === 0 ? remoto.plano : actual));
        setNombre(remoto.nombre);
      })
      .catch(() => undefined);
  }, [correoSesion]);

  const colocarEn = useCallback(
    (x: number, y: number) => {
      if (!colocando) return;
      const nuevo: Mueble = {
        id: crypto.randomUUID(),
        nombre: colocando.nombre,
        ancho: colocando.ancho,
        largo: colocando.largo,
        x: aCuadricula(ajustar(x - colocando.ancho / 2, 0, plano.ancho - colocando.ancho)),
        y: aCuadricula(ajustar(y - colocando.largo / 2, 0, plano.largo - colocando.largo)),
        rotado: false,
      };
      setPlano((actual) => ({ ...actual, muebles: [...actual.muebles, nuevo] }));
      setSeleccionado(nuevo.id);
      setColocando(null);
    },
    [colocando, plano.ancho, plano.largo],
  );

  const mover = useCallback((id: string, x: number, y: number) => {
    setPlano((actual) => ({
      ...actual,
      muebles: actual.muebles.map((m) => (m.id === id ? { ...m, x, y } : m)),
    }));
  }, []);

  function rotar() {
    if (!seleccionado) return;
    setPlano((actual) => ({
      ...actual,
      muebles: actual.muebles.map((m) =>
        m.id === seleccionado ? { ...m, rotado: !m.rotado } : m,
      ),
    }));
  }

  function quitar() {
    if (!seleccionado) return;
    setPlano((actual) => ({
      ...actual,
      muebles: actual.muebles.filter((m) => m.id !== seleccionado),
    }));
    setSeleccionado(null);
  }

  function cambiarCuarto(campo: "ancho" | "largo", valor: number) {
    setPlano((actual) => ({ ...actual, [campo]: ajustar(valor, 50, 2000) }));
  }

  async function guardar() {
    if (!correoSesion) {
      setMostrarAcceso(true);
      return;
    }
    setGuardado({ tipo: "guardando" });
    try {
      await guardarPlano(plano, nombre);
      setGuardado({ tipo: "listo" });
    } catch (error) {
      setGuardado({
        tipo: "error",
        mensaje: error instanceof Error ? error.message : "No se pudo guardar.",
      });
    }
  }

  async function salir() {
    await obtenerSupabase()?.auth.signOut();
    setCorreoSesion(null);
    setGuardado({ tipo: "quieto" });
  }

  const conProblemas = plano.muebles.filter((m) => problemas.has(m.id));

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <h1 className="text-xl font-bold tracking-tight">
            ¿Cabe?
            <span className="ml-2 text-sm font-normal text-zinc-500">
              Prueba tus muebles antes de moverlos
            </span>
          </h1>
          <div className="ml-auto flex items-center gap-2 text-sm">
            {correoSesion ? (
              <>
                <span className="hidden text-zinc-500 sm:inline">{correoSesion}</span>
                <button
                  type="button"
                  onClick={salir}
                  className="rounded-lg px-2 py-1 text-zinc-600 hover:bg-zinc-100"
                >
                  Salir
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setMostrarAcceso(true)}
                className="rounded-lg px-2 py-1 text-emerald-800 hover:bg-emerald-50"
              >
                Iniciar sesión
              </button>
            )}
            <button
              type="button"
              onClick={guardar}
              className="rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800"
            >
              Guardar plano
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-4 py-4 lg:flex-row">
        <section className="flex min-h-[55vh] flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-zinc-200 bg-white p-3">
            <label className="text-sm">
              <span className="text-zinc-600">Ancho del cuarto (cm)</span>
              <input
                type="number"
                inputMode="numeric"
                value={plano.ancho}
                onChange={(evento) => cambiarCuarto("ancho", Number(evento.target.value))}
                className="mt-1 w-28 rounded-xl border border-zinc-300 px-3 py-1.5"
              />
            </label>
            <label className="text-sm">
              <span className="text-zinc-600">Largo del cuarto (cm)</span>
              <input
                type="number"
                inputMode="numeric"
                value={plano.largo}
                onChange={(evento) => cambiarCuarto("largo", Number(evento.target.value))}
                className="mt-1 w-28 rounded-xl border border-zinc-300 px-3 py-1.5"
              />
            </label>
            <p className="ml-auto text-sm text-zinc-500">
              Espacio libre: {areaLibre(plano).toFixed(2)} m²
            </p>
          </div>

          <div className="relative flex-1 rounded-2xl border border-zinc-200 bg-white p-2">
            <PlanoSvg
              plano={plano}
              problemas={problemas}
              seleccionado={seleccionado}
              colocando={colocando !== null}
              onSeleccionar={setSeleccionado}
              onMover={mover}
              onColocarEn={colocarEn}
            />
            {colocando && (
              <p className="absolute left-4 top-4 rounded-lg bg-emerald-700 px-3 py-1.5 text-sm text-white">
                Toca el plano para poner {colocando.nombre}
              </p>
            )}
          </div>

          <div aria-live="polite" className="space-y-2">
            {conProblemas.length === 0 ? (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                {plano.muebles.length === 0
                  ? "Elige un mueble del catálogo y tócalo en el plano."
                  : "Todo cabe sin choques."}
              </p>
            ) : (
              conProblemas.map((m) => (
                <p
                  key={m.id}
                  className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800"
                >
                  {problemas.get(m.id) === "fuera"
                    ? `${m.nombre} se sale del cuarto.`
                    : `${m.nombre} choca con otro mueble.`}
                </p>
              ))
            )}

            {guardado.tipo === "guardando" && (
              <p className="text-sm text-zinc-500">Guardando…</p>
            )}
            {guardado.tipo === "listo" && (
              <p className="text-sm text-emerald-700">Plano guardado en tu cuenta.</p>
            )}
            {guardado.tipo === "error" && (
              <p className="text-sm text-red-700">
                {guardado.mensaje}{" "}
                <button type="button" onClick={guardar} className="underline">
                  Reintentar
                </button>
              </p>
            )}
            {!supabaseConfigurado && (
              <p className="text-sm text-amber-700">
                Guardar está desactivado: falta configurar Supabase.
              </p>
            )}
          </div>
        </section>

        <aside className="w-full lg:w-72 lg:shrink-0">
          <div className="rounded-2xl border border-zinc-200 bg-white p-3">
            <h2 className="text-sm font-semibold text-zinc-700">Catálogo</h2>
            <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-1">
              {CATALOGO.map((item) => (
                <button
                  key={item.nombre}
                  type="button"
                  onClick={() => setColocando(item)}
                  className={`rounded-xl border px-3 py-2 text-left text-sm ${
                    colocando?.nombre === item.nombre
                      ? "border-emerald-700 bg-emerald-50"
                      : "border-zinc-200 hover:bg-zinc-50"
                  }`}
                >
                  <span className="block font-medium">{item.nombre}</span>
                  <span className="text-xs text-zinc-500">
                    {item.ancho} × {item.largo} cm
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-zinc-200 bg-white p-3">
            <h2 className="text-sm font-semibold text-zinc-700">Mueble elegido</h2>
            {mueble ? (
              <>
                <p className="mt-1 text-sm">
                  {mueble.nombre} · {medidas(mueble).ancho} × {medidas(mueble).largo} cm
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={rotar}
                    className="flex-1 rounded-xl border border-zinc-300 px-3 py-2 text-sm hover:bg-zinc-50"
                  >
                    Girar 90°
                  </button>
                  <button
                    type="button"
                    onClick={quitar}
                    className="flex-1 rounded-xl border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50"
                  >
                    Quitar
                  </button>
                </div>
              </>
            ) : (
              <p className="mt-1 text-sm text-zinc-500">
                Toca un mueble del plano para moverlo, girarlo o quitarlo.
              </p>
            )}
          </div>
        </aside>
      </main>

      {mostrarAcceso && <PanelAcceso onCerrar={() => setMostrarAcceso(false)} />}
    </div>
  );
}
