"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";

const editorChrome: React.CSSProperties = {
  border: "1.5px solid var(--gray-200)",
  borderRadius: 10,
  background: "#fff",
  overflow: "hidden",
};

const toolbarStyle: React.CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "0.35rem",
  padding: "0.5rem 0.6rem",
  borderBottom: "1px solid var(--gray-200)",
  background: "var(--gray-50)",
};

const btnStyle: React.CSSProperties = {
  padding: "0.35rem 0.55rem",
  fontSize: "0.8125rem",
  fontWeight: 600,
  border: "1px solid var(--gray-300)",
  borderRadius: 6,
  background: "#fff",
  color: "var(--gray-800)",
  cursor: "pointer",
};

const contentWrapStyle: React.CSSProperties = {
  fontSize: "0.9375rem",
  fontFamily: "'DM Sans', sans-serif",
  color: "var(--gray-900)",
  lineHeight: 1.6,
};

type Props = {
  /** Contenido HTML inicial; al cambiar `resetKey` en el padre se remonta el editor. */
  defaultValue?: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: number;
  /** Menos altura mínima (comentarios). */
  compact?: boolean;
};

export default function ForumRichTextEditor({
  defaultValue = "",
  onChange,
  placeholder = "Escribí aquí…",
  minHeight,
  compact = false,
}: Props) {
  const mh = minHeight ?? (compact ? 120 : 200);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        HTMLAttributes: {
          rel: "noopener noreferrer",
          target: "_blank",
        },
      }),
      Placeholder.configure({ placeholder }),
    ],
    content: defaultValue?.trim() ? defaultValue : "<p></p>",
    editorProps: {
      attributes: {
        class: "forum-rich-text__editor",
        style: `min-height: ${Math.max(80, mh - 32)}px`,
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
  });

  if (!editor) {
    return (
      <div style={{ ...editorChrome, padding: "1rem", color: "var(--gray-400)" }}>
        Cargando editor…
      </div>
    );
  }

  const isActive = (name: string, attrs?: Record<string, unknown>) => editor.isActive(name, attrs);

  return (
    <div style={editorChrome}>
      <div style={toolbarStyle} role="toolbar" aria-label="Formato de texto">
        <button
          type="button"
          style={{
            ...btnStyle,
            background: isActive("bold") ? "var(--blue-100)" : "#fff",
          }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          B
        </button>
        <button
          type="button"
          style={{
            ...btnStyle,
            fontStyle: "italic",
            background: isActive("italic") ? "var(--blue-100)" : "#fff",
          }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          I
        </button>
        <button
          type="button"
          style={{
            ...btnStyle,
            background: isActive("heading", { level: 2 }) ? "var(--blue-100)" : "#fff",
          }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          H2
        </button>
        <button
          type="button"
          style={{
            ...btnStyle,
            background: isActive("bulletList") ? "var(--blue-100)" : "#fff",
          }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          •
        </button>
        <button
          type="button"
          style={{
            ...btnStyle,
            background: isActive("orderedList") ? "var(--blue-100)" : "#fff",
          }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          1.
        </button>
        <button
          type="button"
          style={{
            ...btnStyle,
            background: isActive("blockquote") ? "var(--blue-100)" : "#fff",
          }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          “”
        </button>
        <button
          type="button"
          style={btnStyle}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            const prev = window.prompt("URL del enlace (https://…)");
            if (prev === null) return;
            const url = prev.trim();
            if (url === "") {
              editor.chain().focus().extendMarkRange("link").unsetLink().run();
              return;
            }
            const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;
            editor.chain().focus().extendMarkRange("link").setLink({ href: normalized }).run();
          }}
        >
          Enlace
        </button>
        <button
          type="button"
          style={btnStyle}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().undo().run()}
        >
          Deshacer
        </button>
        <button
          type="button"
          style={btnStyle}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor.chain().focus().redo().run()}
        >
          Rehacer
        </button>
      </div>
      <div className="forum-rich-text__wrap" style={{ ...contentWrapStyle, minHeight: mh, padding: "0.75rem 1rem" }}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
