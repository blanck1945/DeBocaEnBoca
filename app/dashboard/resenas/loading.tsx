export default function ResenasLoading() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div
        style={{
          height: 140,
          borderRadius: 16,
          background: "linear-gradient(90deg, var(--gray-200) 25%, var(--gray-100) 50%, var(--gray-200) 75%)",
          backgroundSize: "200% 100%",
          animation: "shimmer 1.2s ease-in-out infinite",
        }}
      />
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            height: 88,
            borderRadius: 12,
            background: "linear-gradient(90deg, var(--gray-200) 25%, var(--gray-100) 50%, var(--gray-200) 75%)",
            backgroundSize: "200% 100%",
            animation: "shimmer 1.2s ease-in-out infinite",
            animationDelay: `${i * 0.08}s`,
          }}
        />
      ))}
      <style>{`@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`}</style>
    </div>
  );
}
