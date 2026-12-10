import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Traza · Mira si tus muebles caben antes de moverlos",
  description:
    "Dibuja tu cuarto a escala y comprueba si tus muebles caben antes de moverlos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
