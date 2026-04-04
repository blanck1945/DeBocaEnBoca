"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "@/lib/auth-client";
import { DEV_TEST_CREDENTIALS, DEV_ADMIN_CREDENTIALS } from "@/lib/dev-test-login";

const isDev = process.env.NODE_ENV === "development";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error: err } = await signIn.email({ email, password, callbackURL: "/dashboard" });
    if (err) {
      setError(err.message ?? "Email o contraseña incorrectos");
      setLoading(false);
    } else {
      router.push("/dashboard");
      router.refresh();
    }
  }

  async function handleDevLogin() {
    setLoading(true);
    setError("");
    const { error: err } = await signIn.email({
      email: DEV_TEST_CREDENTIALS.email,
      password: DEV_TEST_CREDENTIALS.password,
      callbackURL: "/dashboard",
    });
    if (err) {
      setError(err.message ?? "Email o contraseña incorrectos");
      setLoading(false);
    } else {
      router.push("/dashboard");
      router.refresh();
    }
  }

  async function handleAdminDevLogin() {
    setLoading(true);
    setError("");
    const { error: err } = await signIn.email({
      email: DEV_ADMIN_CREDENTIALS.email,
      password: DEV_ADMIN_CREDENTIALS.password,
      callbackURL: "/admin",
    });
    if (err) {
      setError(err.message ?? "Email o contraseña incorrectos");
      setLoading(false);
    } else {
      router.push("/admin");
      router.refresh();
    }
  }

  return (
    <div
      style={{
        minHeight: "80vh",
        background: "var(--gray-50)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1.5rem",
      }}
    >
      <div style={{ width: "100%", maxWidth: 400 }}>
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <Link
            href="/"
            style={{
              fontFamily: "'Fraunces', Georgia, serif",
              fontWeight: 700,
              fontSize: "1.75rem",
              color: "var(--blue-600)",
              textDecoration: "none",
              display: "block",
              marginBottom: "0.5rem",
            }}
          >
            De boca a boca
          </Link>
          <p style={{ color: "var(--gray-500)", fontSize: "0.9375rem" }}>
            Ingresá a tu cuenta
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{
            background: "#fff",
            borderRadius: 16,
            padding: "2rem",
            border: "1.5px solid var(--gray-200)",
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          <div>
            <label
              style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", marginBottom: 6 }}
            >
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@email.com"
              style={{
                width: "100%",
                padding: "0.625rem 0.875rem",
                borderRadius: 8,
                border: "1.5px solid var(--gray-200)",
                fontSize: "0.9375rem",
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <label
              style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", marginBottom: 6 }}
            >
              Contraseña
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{
                width: "100%",
                padding: "0.625rem 0.875rem",
                borderRadius: 8,
                border: "1.5px solid var(--gray-200)",
                fontSize: "0.9375rem",
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>

          {error && (
            <p style={{ color: "#dc2626", fontSize: "0.875rem", margin: 0 }}>{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "0.75rem",
              borderRadius: 8,
              background: loading ? "var(--gray-400)" : "var(--blue-600)",
              color: "#fff",
              fontWeight: 700,
              fontSize: "1rem",
              border: "none",
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Ingresando..." : "Ingresar"}
          </button>

          {isDev && (
            <>
              <button
                type="button"
                disabled={loading}
                onClick={handleDevLogin}
                style={{
                  padding: "0.625rem 0.75rem",
                  borderRadius: 8,
                  background: "#fff",
                  color: "var(--gray-700)",
                  fontWeight: 600,
                  fontSize: "0.875rem",
                  border: "1.5px solid var(--gray-300)",
                  cursor: loading ? "not-allowed" : "pointer",
                }}
              >
                Entrar con cuenta de prueba
              </button>
              <p style={{ fontSize: "0.8125rem", color: "var(--gray-500)", margin: 0, lineHeight: 1.5 }}>
                Admin (CRM):{" "}
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleAdminDevLogin}
                  style={{
                    padding: 0,
                    border: "none",
                    background: "none",
                    color: "var(--blue-600)",
                    fontWeight: 600,
                    fontSize: "inherit",
                    cursor: loading ? "not-allowed" : "pointer",
                    textDecoration: "underline",
                  }}
                >
                  iniciar sesión como administrador
                </button>
                <span style={{ display: "block", marginTop: "0.35rem", fontSize: "0.75rem", color: "var(--gray-400)" }}>
                  Requiere <code style={{ fontSize: "0.7rem" }}>npm run db:seed-ten</code> (misma base que la app).
                </span>
              </p>
            </>
          )}

          <p style={{ textAlign: "center", fontSize: "0.875rem", color: "var(--gray-500)", margin: 0 }}>
            ¿No tenés cuenta?{" "}
            <Link href="/registro" style={{ color: "var(--blue-600)", fontWeight: 600 }}>
              Registrate como vecino
            </Link>
            {" · "}
            <Link href="/registro/profesional" style={{ color: "var(--blue-600)", fontWeight: 600 }}>
              como profesional
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
