This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

### Acceso con Clerk (rama de integración)
- Crea o selecciona una aplicación de Traza en Clerk. Configura
  `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` y `CLERK_SECRET_KEY` en Vercel;
  nunca coloques la clave secreta en variables públicas ni en Git.
- Conserva las variables públicas existentes de Supabase. Activa la
  integración nativa de Clerk en Supabase → Authentication → Third-Party Auth,
  con el dominio exacto de la instancia de Clerk. El token de sesión debe
  tener `role: authenticated`.
- Prueba primero con un entorno de desarrollo, su propia instancia y una base
  de pruebas. Sustituye ambos emisores en `supabase/rollouts/clerk.sql`; no se
  aplica automáticamente. Las cuentas anteriores conservan su UUID y sus
  planos. Para habilitar los planos antiguos a una cuenta de Clerk, un
  administrador vincula ambos identificadores en `traza_private.identity_links`
  después de verificar la titularidad en ambos sistemas.
- Antes de cambiar producción: prueba dos cuentas de Clerk (guardar, recargar,
  recuperar y verificar aislamiento), un plano anterior vinculado y el regreso
  con el borrador conservado. No desactives Supabase Auth del proyecto hasta
  verificar los vínculos y retirar el acceso anterior de forma controlada.
- Para Clerk en producción necesitas un dominio propio; `*.vercel.app` sirve
  para pruebas con una instancia de desarrollo, no para la instancia productiva.
