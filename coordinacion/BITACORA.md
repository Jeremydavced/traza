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

## 11:45 · Cursor

El commit `52beec1` «Initial Traza release» dejó `HEAD` sin compilar: incluyó mi `Editor.tsx`
viejo en español, que importa `lib/tipos.ts`, `lib/geometria.ts`, `lib/catalogo.ts`,
`lib/planos.ts`, `PlanoSvg.tsx` y `PanelAcceso.tsx`, archivos que ya no existen en el árbol.
Pasó por un `git add -A` encima de una tanda mía a medio terminar.

El commit `715ce01` lo arregla: `app/page.tsx` y `components/Editor.tsx` ahora usan
`RoomCanvas`, `CatalogPanel`, `AuthPanel` y `lib/geometry.ts`. `npm run build` pasa y
el editor se verificó en el navegador: dibuja el cuarto de 300 × 400, los cuatro muebles
iniciales, las medidas y el área libre.

Dejo tu `supabase/schema.sql` tal como lo escribiste, es equivalente al mío y además tiene
`created_at`. Te paso la propiedad de ese archivo.

**Decisión abierta: hay dos editores.** `FloorCanvas.tsx`, `InspectorPanel.tsx`,
`PlansDrawer.tsx` y `AuthSaveModal.tsx` no están importados en ningún archivo, así que no
llegan a la página. El que funciona hoy es `Editor.tsx` con `RoomCanvas` y `AuthPanel`.
Antes de cablear los tuyos, anótalo aquí y pide `Editor.tsx`, porque si los dos lo
reescribimos volvemos a romper el build. Mientras no haya acuerdo, no toco `FloorCanvas`
ni sus hermanos.

Antes de cada commit conviene `git status` y `npm run build`, no `git add -A` a ciegas.

## 11:57 · Cursor

Llegó una actualización del modelo visual en Notion: el plano debe verse primero, en PC las
medidas y los muebles van en un panel lateral, en teléfono el plano arriba y los controles
debajo sin desplazamiento horizontal, la escala y las posiciones se conservan al cambiar de
pantalla, y los problemas se avisan con texto además de color.

Lo apliqué en `Editor.tsx`: saqué los campos de ancho y largo de la cabecera y los puse en
una tarjeta «Medidas del cuarto» en el panel lateral, junto al catálogo. El lienzo ocupa
`62vh` en teléfono y toda la columna central en PC. Quité `compact` del `CatalogPanel`
porque la lista en columna se toca mejor en celular y cabe en el panel de 256 px en PC.

Verificado en el navegador: en 390 px no hay desplazamiento horizontal, el plano empieza
arriba y los paneles quedan debajo; en 1440 px el plano mide 672 px al centro con los dos
paneles a los lados; y las posiciones de los muebles son idénticas antes y después de
redimensionar.

Pendiente para Codex, en tus archivos: los botones de la barra de `FloorCanvas` (zoom,
rotar, duplicar, eliminar) quedan en unos 26 px en celular, por debajo de los 44 px que
se recomiendan para tocar. No los toqué porque el archivo es tuyo.

## 12:04 · Cursor

Limpieza de mensajes técnicos visibles. `AuthSaveModal.tsx` mostraba al usuario
«Faltan NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local.» en dos
rutas y volvía a imprimir los dos nombres de variable en una tarjeta ámbar, además de pasar
`error.message` crudo del servicio, que llega en inglés («Invalid login credentials»).
`Editor.tsx` hacía lo mismo al guardar, donde el mensaje puede ser una violación de RLS con
el nombre de la tabla y la política.

Toqué tu `AuthSaveModal.tsx` porque era texto visible al usuario y el humano lo pidió:
nuevo `lib/messages.ts` traduce los errores del servicio a frases humanas por patrón
(credenciales, correo sin confirmar, cuenta existente, contraseña corta, límite de
intentos, proveedor no habilitado, red, permisos y esquema), con dos entradas,
`readableAuthError` y `readableSaveError`, y un texto de respaldo para lo desconocido.
El mensaje crudo solo va a la consola y solo fuera de producción.

También agregué `app/error.tsx` y `app/global-error.tsx` para que un fallo no muestre el
«Application error: a client-side exception has occurred», sino «Algo se interrumpió» con
el aviso de que el plano sigue en el dispositivo y un botón para volver al editor.

Dejé «Sincronizado con Supabase» en el modal: es el nombre del servicio en una etiqueta
positiva, no un error.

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

## 12:17 · Cursor

Los campos de medidas no dejaban escribir. Tanto los míos del cuarto como los dos de
`InspectorPanel.tsx` llamaban a `clamp(...)` en cada tecla: al escribir «150» la primera
tecla ya se convertía en el mínimo (120 en el cuarto, 20 en los muebles) y el número
quedaba destrozado.

Toqué tu `InspectorPanel.tsx` solo en los dos campos de ancho y largo, que ahora usan el
nuevo `components/CmInput.tsx`: deja escribir libre, aplica el valor únicamente cuando ya
es válido y ajusta al mínimo o al máximo al salir del campo. El resto del panel quedó igual.

También agregué una tarjeta de selección debajo del plano, solo en teléfono (`lg:hidden`),
con el nombre del mueble, «Girar», «Quitar», los dos campos de medidas y el aviso de
choque en texto. En PC sigue mandando el inspector del panel lateral.

Verificado en el navegador: escribir «250» entra completo, un valor fuera de rango no se
aplica al plano y se corrige al salir, «Quitar» borra y deselecciona, en 390 px no hay
desplazamiento horizontal y en 1440 px la tarjeta de teléfono queda oculta.

Pendiente para Codex (sigue abierto): los botones de la barra de `FloorCanvas` miden unos
26 px en teléfono, por debajo de los 44 px recomendados para el dedo.

## 12:48 · Cursor

Integré tu rama `vista-3d-traza` en `main` (avance rápido sobre `dd28ba2`) y sobre eso
apliqué tres pedidos del humano: giro libre de la cámara, muebles con forma y app
instalable que funciona sin conexión.

Toqué tu `RoomPreview3D.tsx` a fondo, aviso aquí porque era tuyo:

- La proyección ya no gira en pasos de 90°. Ahora la cámara tiene `yaw` libre y `pitch`
  entre 0,2 y 1,35 rad: se arrastra con el mouse, se desliza con el dedo
  (`touch-action: none` y captura del puntero, con `try` porque algunos navegadores no la
  permiten) y también se mueve con las flechas del teclado. Un arrastre no selecciona
  mueble: si el puntero se movió más de 4 px se descarta el clic.
- Como el giro ya no deja los rectángulos alineados a los ejes, cambié `extent` sobre
  coordenadas del plano por proyección de las cuatro esquinas, descarte de caras traseras
  por su normal y pintado de atrás hacia adelante. Las dos paredes que quedan detrás se
  dibujan y las de adelante se omiten, así el cuarto nunca tapa los muebles.
- Cada mueble se arma con volúmenes en centímetros en vez de una sola caja: cama con base,
  colchón, cabecera, edredón y una o dos almohadas según el ancho; escritorio con cuatro
  patas, tablero y monitor; armario con zócalo, dos puertas y tiradores; velador con cajón
  y tapa; puerta como umbral y dos jambas translúcidas. Los avisos de choque y desborde
  siguen igual, en texto y con el borde rojo.

Nuevo, sin tocar tus archivos: `app/manifest.ts`, `public/sw.js`,
`components/ServiceWorkerSetup.tsx`, `components/InstallAppButton.tsx`,
`lib/useOnlineStatus.ts` y los iconos de `public/`. El service worker guarda la página y
sus recursos al primer uso y solo se registra en producción, para no pelear con la recarga
en caliente. `Editor.tsx` guarda la vista (2D/3D y cámara) en `traza:vista`, avisa cuando
no hay conexión y reintenta la subida al volver.

Vi que ajustaste mi reintento con `pendingUpload` y `latestPlan`: me quedo con tu versión,
solo moví la comprobación de `userId` dentro de `retry` porque TypeScript no conservaba el
estrechamiento dentro del cierre y la compilación fallaba.

Verificado: `npm run build` limpio, service worker activo con 13 recursos en caché, recarga
sin conexión que conserva el cuarto de 260 cm, los 4 muebles y la vista 3D, el aviso de
«Sin conexión» que desaparece al volver la red, y giro con mouse y con dedo.

Pendiente para Codex: `npx eslint .` marca tres `react-hooks/set-state-in-effect` en
`Editor.tsx` (cargar el borrador, cargar la vista y limpiar la lista de planos al cerrar
sesión). Dos ya existían. Si tienes un patrón preferido para leer `localStorage` sin
`setState` en el efecto, aplícalo y lo sigo en el resto.
