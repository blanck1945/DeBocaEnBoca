import ReviewResponseForm from "@/app/components/ReviewResponseForm";
import ReviewMediationButton from "@/app/components/ReviewMediationButton";

export type ProfessionalReviewCardData = {
  id: number;
  rating: number;
  comment: string | null;
  jobDescription: string | null;
  timeTaken: string | null;
  photos: string | null;
  scorePuntualidad: number | null;
  scoreCalidad: number | null;
  scoreLimpieza: number | null;
  createdAt: Date;
  authorName: string | null;
  guestName: string | null;
  professionalResponse: string | null;
  respondedAt: Date | null;
};

function timeAgo(date: Date): string {
  const secs = Math.floor((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return "hace un momento";
  if (secs < 3600) return `hace ${Math.floor(secs / 60)} min`;
  if (secs < 86400) return `hace ${Math.floor(secs / 3600)} h`;
  if (secs < 2592000) return `hace ${Math.floor(secs / 86400)} días`;
  return date.toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });
}

type Props = {
  review: ProfessionalReviewCardData;
  professionalFirstName: string | null;
  isProfileOwner: boolean;
  mediationEnabled: boolean;
  hasOpenMediationCase: boolean;
};

export default function ProfessionalReviewCard({
  review: r,
  professionalFirstName,
  isProfileOwner,
  mediationEnabled,
  hasOpenMediationCase,
}: Props) {
  const parsedPhotos: string[] = r.photos ? JSON.parse(r.photos) : [];
  const subScores = [
    { label: "Puntualidad", val: r.scorePuntualidad },
    { label: "Calidad", val: r.scoreCalidad },
    { label: "Limpieza", val: r.scoreLimpieza },
  ].filter((s) => s.val);

  return (
    <div
      style={{
        padding: "1.25rem",
        background: "#fff",
        border: "1.5px solid var(--gray-200)",
        borderRadius: 12,
        boxShadow: "0 1px 4px rgba(0,0,0,0.03)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.625rem" }}>
        <div>
          <p style={{ fontWeight: 600, fontSize: "0.9375rem", color: "var(--gray-800)" }}>
            {r.authorName ?? r.guestName ?? "Anónimo"}
          </p>
          <p style={{ fontSize: "0.8125rem", color: "var(--gray-400)" }}>{timeAgo(r.createdAt)}</p>
        </div>
        <div style={{ textAlign: "right" }}>
          <span style={{ color: "var(--amber-500)" }}>
            {"★".repeat(r.rating)}
            {"☆".repeat(5 - r.rating)}
          </span>
          {r.timeTaken && (
            <p style={{ fontSize: "0.75rem", color: "var(--gray-400)", marginTop: "0.25rem" }}>⏱ {r.timeTaken}</p>
          )}
        </div>
      </div>
      {r.jobDescription && (
        <p style={{ fontSize: "0.875rem", color: "var(--blue-700)", fontWeight: 600, marginBottom: "0.5rem" }}>{r.jobDescription}</p>
      )}
      {r.comment && (
        <p
          style={{
            color: "var(--gray-700)",
            fontSize: "0.9375rem",
            lineHeight: 1.6,
            marginBottom: subScores.length || parsedPhotos.length ? "0.75rem" : 0,
          }}
        >
          {r.comment}
        </p>
      )}
      {subScores.length > 0 && (
        <div style={{ display: "flex", gap: "0.625rem", flexWrap: "wrap", marginBottom: parsedPhotos.length ? "0.75rem" : 0 }}>
          {subScores.map(({ label, val }) => (
            <span
              key={label}
              style={{
                fontSize: "0.75rem",
                padding: "0.2rem 0.625rem",
                background: "var(--blue-50)",
                color: "var(--blue-700)",
                borderRadius: 100,
                fontWeight: 500,
              }}
            >
              {label}: {"★".repeat(val!)}
              {"☆".repeat(5 - val!)}
            </span>
          ))}
        </div>
      )}
      {parsedPhotos.length > 0 && (
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {parsedPhotos.map((src, i) => (
            <img
              key={i}
              src={src}
              alt={`Foto ${i + 1}`}
              style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8, border: "1.5px solid var(--gray-200)" }}
            />
          ))}
        </div>
      )}

      {r.professionalResponse && (
        <div
          style={{
            marginTop: "0.875rem",
            padding: "0.875rem 1rem",
            background: "var(--blue-50, #eff6ff)",
            borderLeft: "3px solid var(--blue-400, #60a5fa)",
            borderRadius: "0 8px 8px 0",
          }}
        >
          <p
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              color: "var(--blue-600)",
              marginBottom: "0.375rem",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
            }}
          >
            Respuesta de {professionalFirstName ?? "el profesional"}
            {r.respondedAt && (
              <span
                style={{
                  fontWeight: 400,
                  textTransform: "none",
                  letterSpacing: 0,
                  color: "var(--gray-400)",
                  marginLeft: "0.5rem",
                }}
              >
                · {timeAgo(r.respondedAt)}
              </span>
            )}
          </p>
          <p style={{ fontSize: "0.9375rem", color: "var(--blue-900)", lineHeight: 1.6, margin: 0 }}>{r.professionalResponse}</p>
        </div>
      )}

      {isProfileOwner && !r.professionalResponse && <ReviewResponseForm reviewId={r.id} />}
      {isProfileOwner && mediationEnabled && (
        <ReviewMediationButton reviewId={r.id} hasOpenCase={hasOpenMediationCase} />
      )}
    </div>
  );
}
