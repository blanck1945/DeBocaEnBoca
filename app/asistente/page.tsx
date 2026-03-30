import ChatInterface from "./ChatInterface";

export default function AsistentePage() {
  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "2rem 1.25rem" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h1
          className="font-display"
          style={{
            fontSize: "clamp(1.5rem, 4vw, 2rem)",
            fontWeight: 700,
            color: "var(--blue-950)",
            marginBottom: "0.375rem",
          }}
        >
          Asistente de búsqueda
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--gray-500)" }}>
          Describí lo que necesitás en tus propias palabras y te ayudo a encontrar al profesional ideal en CABA.
        </p>
      </div>
      <ChatInterface />
    </div>
  );
}
