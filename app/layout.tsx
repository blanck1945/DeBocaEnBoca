import type { Metadata, Viewport } from "next";
import Link from "next/link";
import NavAuthSection from "@/app/components/NavAuthSection";
import NavDashboardTitle from "@/app/components/NavDashboardTitle";
import FloatingChatWidget from "@/app/components/FloatingChatWidget";
import { BrandLogo } from "@/app/components/BrandLogo";
import { Providers } from "./providers";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

const titleDefault = "De boca a boca — Profesionales de CABA";
const description =
  "Encontrá plomeros, gasistas, electricistas y más profesionales recomendados por vecinos en CABA y Buenos Aires. Directorio de oficios de confianza.";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: titleDefault,
    template: "%s | De boca a boca",
  },
  description,
  applicationName: "De boca a boca",
  keywords: [
    "CABA",
    "Buenos Aires",
    "oficios",
    "plomero",
    "gasista",
    "electricista",
    "pintor",
    "carpintero",
    "recomendaciones",
    "profesionales",
    "directorio",
  ],
  authors: [{ name: "De boca a boca" }],
  creator: "De boca a boca",
  formatDetection: { telephone: false },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: "De boca a boca",
    title: titleDefault,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: titleDefault,
    description,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon", type: "image/svg+xml" },
      { url: "/icon.png", type: "image/png", sizes: "32x32" },
    ],
    apple: "/apple-icon",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f2040",
  width: "device-width",
  initialScale: 1,
};

function SiteJsonLd() {
  const base = getSiteUrl();
  const payload = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: base,
        name: "De boca a boca",
        description,
        inLanguage: "es-AR",
        publisher: { "@id": `${base}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${base}/buscar?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "Organization",
        "@id": `${base}/#organization`,
        name: "De boca a boca",
        url: base,
      },
    ],
  };
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(payload) }} />
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <body className="min-h-screen flex flex-col">
        <SiteJsonLd />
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
        aria-label="Principal"
      >
        <Link
          href="/"
          aria-label="De boca a boca — inicio"
          style={{
            display: "flex",
            alignItems: "center",
            textDecoration: "none",
            flexShrink: 0,
          }}
        >
          <BrandLogo variant="header" style={{ height: 40, width: "auto", display: "block" }} />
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
            <div style={{ marginBottom: "0.5rem" }}>
              <BrandLogo
                variant="footer"
                style={{
                  height: 28,
                  width: "auto",
                  maxWidth: "100%",
                  display: "block",
                  opacity: 0.95,
                }}
              />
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
          <span>© {new Date().getFullYear()} De boca a boca — Ciudad Autónoma de Buenos Aires</span>
          <div style={{ display: "flex", gap: "1.5rem" }}>
            <Link href="/privacidad" style={{ color: "var(--gray-400)", textDecoration: "none" }}>
              Privacidad
            </Link>
            <Link href="/terminos" style={{ color: "var(--gray-400)", textDecoration: "none" }}>
              Términos
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
