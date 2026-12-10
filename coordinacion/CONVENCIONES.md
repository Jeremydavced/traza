# Convenciones del proyecto

## Nombres

- **Código en inglés**: tipos, funciones, props, estados y nombres de archivo (`RoomPlan`, `onSelectItem`, `RoomCanvas.tsx`).
- **Texto visible en español**, con `lang="es"` en `<html>`. Los mensajes son texto HTML o SVG seleccionable,
  nunca texto incrustado en imágenes, para que la traducción de Chrome funcione.
- Componentes con **export nombrado** (`export function RoomCanvas`), no `export default`.

## Unidades

- Todo el modelo está en **centímetros**. La cuadrícula es de 10 cm (`GRID_STEP_CM`).
- El `viewBox` del SVG usa centímetros como unidad, así el dibujo se adapta a la pantalla sin cambiar medidas.
- `x`, `y` son la esquina superior izquierda del mueble **ya girado**.
- Tocarse por el borde no es choque: la comparación de solapamiento es estricta.

## Estilo

- Tailwind v4. Fondo `#FAF9F6`, bordes `#E5E2DA`, acento `emerald-600`.
- Íconos de `lucide-react`.
- Sin fuentes de Google: `system-ui` en `globals.css` para que el build no dependa de la red.

## Contrato de Supabase

Variables de entorno (las pone el humano en `.env.local` y en Vercel):

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Tabla `public.planos`, tal como la leen `lib/supabase.ts` y `supabase/schema.sql`:

| Columna | Tipo | Nota |
| --- | --- | --- |
| `id` | `uuid` | clave primaria |
| `user_id` | `uuid` | referencia a `auth.users`, igual a `auth.uid()` |
| `nombre` | `text` | nombre del plano |
| `ancho_cm` | `integer` | ancho del cuarto |
| `largo_cm` | `integer` | largo del cuarto |
| `muebles` | `jsonb` | arreglo de `FurnitureItem` |
| `updated_at` | `timestamptz` | lo actualiza un trigger |

Reglas: RLS activo, cada cuenta solo ve y escribe sus filas, nunca se usa una clave privilegiada
en el navegador y los secretos no entran al repositorio.

## Acceso

Supabase Auth con correo y contraseña más Google. El editor funciona sin sesión; al tocar
**Guardar plano** sin sesión se abre el acceso y el dibujo no se pierde (queda en `localStorage`).
