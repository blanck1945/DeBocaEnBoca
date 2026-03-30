import Link from "next/link";

export default function PrivacidadDniPage() {
  return (
    <div
      style={{
        minHeight: "80vh",
        background: "var(--gray-50)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "3rem 1.5rem",
      }}
    >
      <div style={{ width: "100%", maxWidth: 520 }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🪪</div>
          <h1
            style={{
              fontFamily: "'Fraunces', Georgia, serif",
              fontWeight: 700,
              fontSize: "1.75rem",
              color: "var(--blue-950)",
              marginBottom: "0.5rem",
            }}
          >
            ¿Para qué usamos tu DNI?
          </h1>
          <p style={{ color: "var(--gray-500)", fontSize: "0.9375rem" }}>
            Solo una cosa: confirmar que sos una persona real.
          </p>
        </div>

        <div
          style={{
            background: "#fff",
            border: "1.5px solid var(--gray-200)",
            borderRadius: 16,
            padding: "2rem",
            boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
            display: "flex",
            flexDirection: "column",
            gap: "1.5rem",
          }}
        >
          {[
            {
              icon: "✅",
              title: "Solo verificamos tu identidad",
              body: "Las fotos del DNI las usa únicamente el equipo de De Boca en Boca para confirmar que la persona detrás del perfil existe. Nada más.",
            },
            {
              icon: "🔒",
              title: "Nadie más las ve",
              body: "Tus fotos no se muestran en tu perfil público ni se comparten con terceros, usuarios ni otras empresas. Punto.",
            },
            {
              icon: "🗑️",
              title: "Si pedís la baja, borramos todo",
              body: "Si en algún momento querés eliminar tu cuenta, borramos las fotos de tu DNI de nuestra base de datos de forma permanente. Sin vueltas.",
            },
            {
              icon: "📵",
              title: "No las usamos para nada más",
              body: "No hacemos reconocimiento facial, no las cruzamos con otras bases de datos ni las usamos con ningún fin comercial.",
            },
          ].map((item) => (
            <div key={item.title} style={{ display: "flex", gap: "1rem", alignItems: "flex-start" }}>
              <div
                style={{
                  fontSize: "1.375rem",
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: "var(--gray-50)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {item.icon}
              </div>
              <div>
                <p style={{ fontWeight: 700, color: "var(--gray-800)", marginBottom: "0.25rem", fontSize: "0.9375rem" }}>
                  {item.title}
                </p>
                <p style={{ fontSize: "0.875rem", color: "var(--gray-500)", lineHeight: 1.6 }}>
                  {item.body}
                </p>
              </div>
            </div>
          ))}

          <div
            style={{
              padding: "1rem 1.25rem",
              background: "#eff6ff",
              borderRadius: 10,
              border: "1px solid #bfdbfe",
              fontSize: "0.875rem",
              color: "var(--blue-700)",
              lineHeight: 1.6,
            }}
          >
            ¿Tenés alguna duda?{" "}
            <a
              href="mailto:hola@bocaaboca.ar"
              style={{ color: "var(--blue-600)", fontWeight: 600, textDecoration: "none" }}
            >
              Escribinos a hola@bocaaboca.ar
            </a>{" "}
            y te respondemos en el día.
          </div>
        </div>

        <div style={{ textAlign: "center", marginTop: "1.5rem" }}>
          <Link
            href="/registrar/oficio"
            style={{ fontSize: "0.9375rem", color: "var(--blue-600)", fontWeight: 600, textDecoration: "none" }}
          >
            ← Volver al registro
          </Link>
        </div>
      </div>
    </div>
  );
}
