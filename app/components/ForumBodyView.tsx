import { forumBodyHtmlForView, isProbablyForumHtml } from "@/lib/forum-html";

/**
 * Muestra el cuerpo de un post o comentario: HTML sanitizado si `bodyFormat` es `"html"` (o heurística si no hay columna), si no texto plano.
 */
export default function ForumBodyView({
  body,
  bodyFormat,
}: {
  body: string;
  bodyFormat?: "plain" | "html";
}) {
  const raw = String(body ?? "");
  const asHtml =
    bodyFormat === "html" || (bodyFormat === undefined && isProbablyForumHtml(raw));
  if (asHtml) {
    const safe = forumBodyHtmlForView(raw);
    if (!safe.trim()) {
      return null;
    }
    return <div className="forum-body-html" dangerouslySetInnerHTML={{ __html: safe }} />;
  }
  return (
    <div style={{ whiteSpace: "pre-wrap", fontSize: "inherit", color: "inherit", lineHeight: "inherit" }}>
      {raw}
    </div>
  );
}
