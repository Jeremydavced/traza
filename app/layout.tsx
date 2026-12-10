import type { Metadata, Viewport } from "next";
import { ServiceWorkerSetup } from "@/components/ServiceWorkerSetup";
import "./globals.css";

export const metadata: Metadata = {
  title: "Traza · Mira si tus muebles caben antes de moverlos",
  description:
    "Dibuja tu cuarto a escala y comprueba si tus muebles caben antes de moverlos.",
  applicationName: "Traza",
  appleWebApp: { capable: true, title: "Traza", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icono-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icono-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#047857",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        {children}
        <ServiceWorkerSetup />
      </body>
    </html>
  );
}
