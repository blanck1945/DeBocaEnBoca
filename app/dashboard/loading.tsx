export default function DashboardLoading() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", maxWidth: 860, margin: "0 auto", padding: "0 1.5rem" }}>
      <div
        style={{
          height: 28,
          width: "55%",
          borderRadius: 8,
          background: "linear-gradient(90deg, var(--gray-200) 25%, var(--gray-100) 50%, var(--gray-200) 75%)",
          backgroundSize: "200% 100%",
          animation: "shimmer 1.2s ease-in-out infinite",
        }}
      />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "1rem",
        }}
      >
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            style={{
              height: 120,
              borderRadius: 14,
              background: "linear-gradient(90deg, var(--gray-200) 25%, var(--gray-100) 50%, var(--gray-200) 75%)",
              backgroundSize: "200% 100%",
              animation: "shimmer 1.2s ease-in-out infinite",
              animationDelay: `${i * 0.05}s`,
            }}
          />
        ))}
      </div>
      <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
    </div>
  );
}
