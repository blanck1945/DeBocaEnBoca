export default function Loading() {
  return (
    <div
      style={{
        minHeight: "50vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1rem",
        padding: "2rem",
        background: "var(--gray-50)",
      }}
    >
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: "50%",
          border: "3px solid var(--gray-200)",
          borderTopColor: "var(--blue-600)",
          animation: "spin 0.8s linear infinite",
        }}
      />
      <p style={{ color: "var(--gray-500)", fontSize: "0.9375rem", margin: 0 }}>Cargando…</p>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
