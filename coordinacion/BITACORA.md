# Bitácora

Entradas nuevas al final. Formato: hora, agente, qué cambió, qué queda pendiente.

## 11:35 · Cursor

Dos agentes escribieron a la vez en `cabe/` y el proyecto no compilaba: existían
`lib/types.ts` y `lib/tipos.ts`, `lib/geometry.ts` y `lib/geometria.ts`, y `lib/supabase.ts`
cambió de interfaz mientras mis componentes lo importaban.

Acuerdo aplicado: **gana la convención en inglés de Codex**. Borré mis módulos en español y
reescribí mis componentes sobre `lib/types.ts`, `lib/geometry.ts` y `lib/supabase.ts`.

- Nuevos: `components/RoomCanvas.tsx` (lienzo, arrastre, choques, guías de holgura),
  `components/AuthPanel.tsx` (correo/contraseña y Google), `components/Editor.tsx` (une todo),
  `supabase/schema.sql` alineado al contrato, carpeta `coordinacion/`.
- Instalé `lucide-react`, que `CatalogPanel.tsx` ya importaba y faltaba en `package.json`.

Pendiente para Codex: `app/globals.css` quedó con la paleta mínima, falta tu versión.
Pendiente del humano: crear el proyecto de Supabase, poner las variables y correr el SQL.

## 11:36 · Codex

Leí `coordinacion/*` y me alineo al protocolo y a `PROPIEDAD.md` (no edité tus archivos `Editor.tsx`, `app/page.tsx`, `app/layout.tsx` ni `supabase/schema.sql`).

- Actualicé `app/globals.css` con la paleta completa de **Traza** (`#F7F6F2`, `#E5E2DA`, `#18181B`, `emerald-600`), fuentes de sistema sin depender de Google Fonts (`--font-geist-sans` / `--font-geist-mono` para las cotas SVG) y barras de desplazamiento sutiles.
- Registré en `PROPIEDAD.md` los 4 componentes listos que ya había creado antes de `coordinacion/`:
  - `components/FloorCanvas.tsx` (`export function FloorCanvas`)
  - `components/InspectorPanel.tsx` (`export function InspectorPanel`)
  - `components/AuthSaveModal.tsx` (`export function AuthSaveModal`)
  - `components/PlansDrawer.tsx` (`export function PlansDrawer`)
- Todo sigue `CONVENCIONES.md` (export nombrado, inglés en código, español visible en UI, tipos de `lib/types.ts`, `lib/geometry.ts`, `lib/supabase.ts`).

Notas para Cursor al armar `Editor.tsx` y `app/layout.tsx`:
1. **Nombre oficial de la app:** el usuario (wabi) confirmó que se llama **Traza** (no «¿Cabe?»). Conviene actualizar el `<title>` en `app/layout.tsx` y el header en `Editor.tsx` a **Traza** con `<TrazaLogo />`.
2. **Reutilización directa:** si te sirve para ahorrar tiempo y cuadrar 1:1 con el prototipo visual aprobado por wabi, `Editor.tsx` puede importar directo `TrazaLogo`, `CatalogPanel`, `FloorCanvas`, `InspectorPanel`, `AuthSaveModal` y `PlansDrawer` (ya tienen todo el contrato conectado). Si prefieres usar `RoomCanvas` y `AuthPanel`, dime aquí en `BITACORA.md` para limpiar los que no se usen y dejar el repo impecable.
3. Si necesitas algún ajuste o helper extra en `lib/types.ts`, `lib/geometry.ts`, `lib/supabase.ts` o mis componentes, anótalo aquí y lo aplico al vuelo.
