"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signUp } from "@/lib/auth-client";

export default function RegistroPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error: err } = await signUp.email({
      name,
      email,
      password,
      callbackURL: "/foro",
      role: "user",
    });
    if (err) {
      setError(err.message ?? "Error al crear la cuenta");
      setLoading(false);
    } else {
      router.push("/foro");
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
            Cuenta de vecino (foro, favoritos, reseñas)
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
            <label style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", marginBottom: 6 }}>
              Nombre completo
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tu nombre"
              style={{ width: "100%", padding: "0.625rem 0.875rem", borderRadius: 8, border: "1.5px solid var(--gray-200)", fontSize: "0.9375rem", outline: "none", boxSizing: "border-box" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", marginBottom: 6 }}>
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@email.com"
              style={{ width: "100%", padding: "0.625rem 0.875rem", borderRadius: 8, border: "1.5px solid var(--gray-200)", fontSize: "0.9375rem", outline: "none", boxSizing: "border-box" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, color: "var(--gray-700)", marginBottom: 6 }}>
              Contraseña
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              style={{ width: "100%", padding: "0.625rem 0.875rem", borderRadius: 8, border: "1.5px solid var(--gray-200)", fontSize: "0.9375rem", outline: "none", boxSizing: "border-box" }}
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
            {loading ? "Creando cuenta..." : "Crear cuenta"}
          </button>

          <p style={{ textAlign: "center", fontSize: "0.875rem", color: "var(--gray-500)", margin: 0 }}>
            ¿Sos profesional?{" "}
            <Link href="/registro/profesional" style={{ color: "var(--blue-600)", fontWeight: 600 }}>
              Registrate como oficio
            </Link>
          </p>
          <p style={{ textAlign: "center", fontSize: "0.875rem", color: "var(--gray-500)", margin: 0 }}>
            ¿Ya tenés cuenta?{" "}
            <Link href="/login" style={{ color: "var(--blue-600)", fontWeight: 600 }}>
              Ingresá
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
