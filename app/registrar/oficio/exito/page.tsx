import Link from "next/link";

export default function ExitoPage() {
  return (
    <div
      style={{
        minHeight: "70vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "3rem 1.5rem",
      }}
    >
      <div style={{ textAlign: "center", maxWidth: 480 }}>
        <div style={{ fontSize: "4rem", marginBottom: "1.5rem" }}>🎉</div>
        <h1
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "2rem",
            color: "var(--blue-950)",
            marginBottom: "1rem",
          }}
        >
          ¡Tu perfil fue enviado!
        </h1>
        <p style={{ color: "var(--gray-600)", fontSize: "1.0625rem", lineHeight: 1.6, marginBottom: "2rem" }}>
          Revisaremos tu información y en las próximas <strong>24–48 horas</strong> tu perfil estará visible para los usuarios de CABA.
        </p>
        <div
          style={{
            padding: "1.25rem",
            background: "var(--blue-50)",
            borderRadius: 12,
            border: "1px solid var(--blue-100)",
            marginBottom: "2rem",
            fontSize: "0.9375rem",
            color: "var(--blue-800)",
            lineHeight: 1.6,
          }}
        >
          Te notificaremos por email cuando tu perfil sea aprobado.
        </div>
        <Link
          href="/"
          style={{
            display: "inline-block",
            padding: "0.875rem 2rem",
            background: "var(--blue-600)",
            color: "#fff",
            borderRadius: 12,
            textDecoration: "none",
            fontWeight: 700,
            fontSize: "1rem",
          }}
        >
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
