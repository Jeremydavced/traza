"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="es">
      <body
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: 0,
          background: "#FAF9F6",
          color: "#16201A",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ maxWidth: "22rem", textAlign: "center", padding: "1.5rem" }}>
          <h1 style={{ fontSize: "1.125rem", margin: 0 }}>Algo se interrumpió</h1>
          <p style={{ fontSize: "0.875rem", color: "#5C6B61" }}>
            Tu plano sigue guardado en este dispositivo. Vuelve a abrir el editor y continúa
            donde lo dejaste.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "1rem",
              width: "100%",
              borderRadius: "0.5rem",
              border: "none",
              background: "#059669",
              color: "#FFFFFF",
              padding: "0.625rem 1rem",
              fontSize: "0.875rem",
              fontWeight: 600,
            }}
          >
            Volver al editor
          </button>
        </div>
      </body>
    </html>
  );
}
