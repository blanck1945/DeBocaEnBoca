import type { Metadata } from "next";
import Link from "next/link";
import NavAuthSection from "@/app/components/NavAuthSection";
import NavDashboardTitle from "@/app/components/NavDashboardTitle";
import FloatingChatWidget from "@/app/components/FloatingChatWidget";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "De boca a boca — Profesionales de CABA",
  description: "De boca a boca — Encontrá plomeros, gasistas, electricistas y más profesionales recomendados por tus vecinos en Buenos Aires.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen flex flex-col">
        <Providers>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <FloatingChatWidget />
        </Providers>
      </body>
    </html>
  );
}

function Navbar() {
  return (
    <header
      style={{
        position: "sticky",
        top: 0,
        zIndex: 50,
        background: "#fff",
        borderBottom: "1px solid var(--gray-200)",
        boxShadow: "0 1px 8px 0 rgba(10,22,40,0.06)",
      }}
    >
      <nav
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "0 1.5rem",
          height: 64,
          display: "flex",
          alignItems: "center",
          gap: "2rem",
        }}
      >
        {/* Logo */}
        <Link
          href="/"
          style={{
            fontFamily: "'Fraunces', Georgia, serif",
            fontWeight: 700,
            fontSize: "1.5rem",
            color: "var(--blue-600)",
            textDecoration: "none",
            letterSpacing: "-0.02em",
            flexShrink: 0,
          }}
        >
          De boca a boca
        </Link>

        <NavDashboardTitle />

        <div style={{ flex: 1 }} />

        {/* Auth */}
        <NavAuthSection />
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer
      style={{
        background: "var(--blue-950)",
        color: "var(--gray-400)",
        padding: "3rem 1.5rem 2rem",
      }}
    >
      <div style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "2rem",
            marginBottom: "2.5rem",
          }}
        >
          <div>
            <div
              style={{
                fontFamily: "'Fraunces', Georgia, serif",
                fontWeight: 700,
                fontSize: "1.375rem",
                color: "#fff",
                marginBottom: "0.5rem",
              }}
            >
              De boca a boca
            </div>
            <p style={{ fontSize: "0.875rem", lineHeight: 1.6 }}>
              El directorio de profesionales de confianza en la Ciudad de Buenos Aires.
            </p>
          </div>

          <div>
            <p style={{ fontWeight: 600, color: "var(--gray-200)", marginBottom: "0.75rem", fontSize: "0.875rem" }}>
              Plataforma
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {[
                { href: "/buscar", label: "Buscar profesionales" },
                { href: "/foro", label: "Foro de la comunidad" },
                { href: "/registrar/oficio", label: "Publicar mi oficio" },
              ].map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  style={{ fontSize: "0.875rem", color: "var(--gray-400)", textDecoration: "none" }}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p style={{ fontWeight: 600, color: "var(--gray-200)", marginBottom: "0.75rem", fontSize: "0.875rem" }}>
              Oficios
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {["Plomería", "Electricidad", "Gasista", "Pintura", "Carpintería"].map((o) => (
                <Link
                  key={o}
                  href={`/buscar?categoria=${o.toLowerCase()}`}
                  style={{ fontSize: "0.875rem", color: "var(--gray-400)", textDecoration: "none" }}
                >
                  {o}
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            borderTop: "1px solid var(--blue-900)",
            paddingTop: "1.5rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.75rem",
            fontSize: "0.8125rem",
          }}
        >
          <span>© 2024 De boca a boca — Ciudad Autónoma de Buenos Aires</span>
          <div style={{ display: "flex", gap: "1.5rem" }}>
            <Link href="/privacidad" style={{ color: "var(--gray-400)", textDecoration: "none" }}>Privacidad</Link>
            <Link href="/terminos" style={{ color: "var(--gray-400)", textDecoration: "none" }}>Términos</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
