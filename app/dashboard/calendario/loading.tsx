export default function CalendarioLoading() {
  return (
    <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
      <div
        style={{
          flex: "1 1 300px",
          height: 340,
          borderRadius: 16,
          background: "linear-gradient(90deg, var(--gray-200) 25%, var(--gray-100) 50%, var(--gray-200) 75%)",
          backgroundSize: "200% 100%",
          animation: "shimmer 1.2s ease-in-out infinite",
        }}
      />
      <div
        style={{
          flex: "1 1 280px",
          height: 220,
          borderRadius: 16,
          background: "linear-gradient(90deg, var(--gray-200) 25%, var(--gray-100) 50%, var(--gray-200) 75%)",
          backgroundSize: "200% 100%",
          animation: "shimmer 1.2s ease-in-out infinite",
          animationDelay: "0.1s",
        }}
      />
      <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
    </div>
  );
}
