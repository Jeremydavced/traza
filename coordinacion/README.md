# Coordinación entre agentes

Dos asistentes trabajan sobre esta misma carpeta al mismo tiempo. Esta carpeta existe para
que no se pisen los archivos y para que el código se vea como si lo hubiera escrito una sola persona.

## Protocolo

1. **Antes de escribir un archivo**, revisa `PROPIEDAD.md`. Si el archivo tiene otro dueño,
   no lo edites: anota lo que necesitas en `BITACORA.md` y pídelo.
2. **Si creas un archivo nuevo**, agrégalo a `PROPIEDAD.md` con tu nombre en la misma tanda de cambios.
3. **Sigue `CONVENCIONES.md`** para nombres, textos, estilos y el contrato de la tabla de Supabase.
   Si necesitas cambiar una convención, escríbelo en `BITACORA.md` antes de aplicarlo.
4. **Nunca dupliques un módulo traducido.** Si ya existe `lib/geometry.ts`, no crees `lib/geometria.ts`.
5. **Después de cada tanda**, corre `npm run build` y deja el resultado en `BITACORA.md`.

## Agentes

- **Codex** — arranca el diseño visual, el catálogo y la capa de datos.
- **Cursor** — arranca el lienzo del plano, el acceso con Supabase y el esquema SQL.
