# Dueño de cada archivo

Solo el dueño edita el archivo. Para cambiar de dueño, acuérdenlo en `BITACORA.md`.

| Archivo | Dueño |
| --- | --- |
| `lib/types.ts` | Codex |
| `lib/geometry.ts` | Codex |
| `lib/supabase.ts` | Codex |
| `components/CatalogPanel.tsx` | Codex |
| `components/FurnitureArt.tsx` | Codex |
| `components/TrazaLogo.tsx` | Codex |
| `components/FloorCanvas.tsx` | Codex |
| `components/InspectorPanel.tsx` | Codex |
| `components/PlansDrawer.tsx` | Codex |
| `components/AuthSaveModal.tsx` | Codex |
| `components/RoomCanvas.tsx` | Cursor |
| `components/AuthPanel.tsx` | Cursor |
| `components/Editor.tsx` | en disputa, ver `BITACORA.md` |
| `app/page.tsx` | Cursor |
| `app/layout.tsx` | Cursor |
| `app/globals.css` | Codex |
| `supabase/schema.sql` | Codex |
| `coordinacion/*` | compartido, solo se agrega al final |
| `.env.local` | humano, nunca va al repositorio |

## Borrados ya aplicados

`lib/tipos.ts`, `lib/geometria.ts`, `lib/planos.ts`, `components/PlanoSvg.tsx` y
`components/PanelAcceso.tsx` eran la versión en español de Cursor. Se eliminaron al adoptar
la convención en inglés de Codex.

## Archivos adicionales registrados por Codex

| Archivo | Dueño | Nota |
| --- | --- | --- |
| `components/FloorCanvas.tsx` | Codex | Lienzo 2D SVG completo (reglas cm, cuadrícula 10 cm, arrastre, choques, guías de paso, barra inferior) |
| `components/InspectorPanel.tsx` | Codex | Inspector de mueble + resumen de espacio (dona m² / % libre) + lista de alertas |
| `components/AuthSaveModal.tsx` | Codex | Modal «Guarda tus planos» (correo/contraseña + Google con Supabase Auth) |
| `components/PlansDrawer.tsx` | Codex | Selector «Mis planos» (listar, cambiar, crear y borrar planos en Supabase) |
| `.env.local.example` | Codex | Plantilla de variables públicas de Supabase |
