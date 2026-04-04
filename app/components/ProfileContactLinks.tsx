"use client";

function trackContactClick(profileId: number) {
  void fetch(`/api/oficios/${profileId}/contact-click`, {
    method: "POST",
    keepalive: true,
  });
}

export default function ProfileContactLinks({
  profileId,
  whatsapp,
  phone,
  instagram,
}: {
  profileId: number;
  whatsapp: string | null;
  phone: string | null;
  instagram: string | null;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem", minWidth: 150 }}>
      {whatsapp && (
        <a
          href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackContactClick(profileId)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.625rem 1rem",
            background: "#25D366",
            color: "#fff",
            borderRadius: 10,
            textDecoration: "none",
            fontWeight: 600,
            fontSize: "0.9375rem",
          }}
        >
          <span>💬</span> WhatsApp
        </a>
      )}
      {phone && (
        <a
          href={`tel:${phone}`}
          onClick={() => trackContactClick(profileId)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.625rem 1rem",
            background: "var(--blue-50)",
            color: "var(--blue-700)",
            border: "1.5px solid var(--blue-200)",
            borderRadius: 10,
            textDecoration: "none",
            fontWeight: 600,
            fontSize: "0.9375rem",
          }}
        >
          <span>📞</span> Llamar
        </a>
      )}
      {instagram && (
        <a
          href={`https://instagram.com/${instagram.replace("@", "")}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackContactClick(profileId)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.625rem 1rem",
            background: "linear-gradient(135deg, #f09433, #e6683c, #dc2743, #cc2366, #bc1888)",
            color: "#fff",
            borderRadius: 10,
            textDecoration: "none",
            fontWeight: 600,
            fontSize: "0.9375rem",
          }}
        >
          <span>📸</span> Instagram
        </a>
      )}
    </div>
  );
}
