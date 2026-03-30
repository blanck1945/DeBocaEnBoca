"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "@/lib/auth-client";

export default function NavAuthSection() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  async function handleSignOut() {
    await signOut();
    router.push("/");
    router.refresh();
  }

  if (isPending) {
    return <div style={{ width: 160, height: 36 }} />;
  }

  if (session) {
    const initial = session.user.name?.[0]?.toUpperCase() ?? "U";
    return (
      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
        <Link
          href="/dashboard"
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: "var(--blue-600)",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 700,
            fontSize: "0.875rem",
            flexShrink: 0,
            textDecoration: "none",
          }}
          title={session.user.name ?? ""}
        >
          {initial}
        </Link>
        <button
          onClick={handleSignOut}
          style={{
            padding: "0.5rem 1rem",
            borderRadius: 8,
            fontSize: "0.875rem",
            fontWeight: 500,
            color: "var(--gray-600)",
            background: "transparent",
            border: "1.5px solid var(--gray-200)",
            cursor: "pointer",
            transition: "background 0.15s",
          }}
        >
          Salir
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexShrink: 0 }}>
      <Link
        href="/login"
        style={{
          padding: "0.5rem 1.125rem",
          borderRadius: 8,
          fontSize: "0.9375rem",
          fontWeight: 500,
          color: "var(--blue-600)",
          textDecoration: "none",
          border: "1.5px solid var(--blue-600)",
        }}
      >
        Iniciar sesión
      </Link>
      <Link
        href="/registrar/oficio"
        style={{
          padding: "0.5rem 1.125rem",
          borderRadius: 8,
          fontSize: "0.9375rem",
          fontWeight: 500,
          color: "#fff",
          textDecoration: "none",
          background: "var(--blue-600)",
        }}
      >
        Publicar mi oficio
      </Link>
    </div>
  );
}
