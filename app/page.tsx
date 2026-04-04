import Link from "next/link";
import SearchForm from "@/app/components/SearchForm";
import LandingGate from "@/app/components/LandingGate";
import HomeHeroStats from "@/app/components/HomeHeroStats";
import { getLandingHeroStats } from "@/lib/landing-hero-stats";

export default async function LandingPage() {
  const heroStats = await getLandingHeroStats();

  return (
    <LandingGate>
      <>
      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section
        style={{
          background: "var(--blue-950)",
          position: "relative",
          overflow: "hidden",
          padding: "5rem 1.5rem 5.5rem",
        }}
      >
        {/* Grain texture overlay */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E")`,
            pointerEvents: "none",
            opacity: 0.4,
          }}
        />
        {/* Warm glow */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            bottom: "-80px",
            left: "50%",
            transform: "translateX(-50%)",
            width: "600px",
            height: "300px",
            background: "radial-gradient(ellipse, rgba(245,158,11,0.12) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />
        {/* Top-right accent */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            top: "-40px",
            right: "-40px",
            width: "400px",
            height: "400px",
            background: "radial-gradient(circle, rgba(30,64,175,0.3) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        <div
          style={{
            maxWidth: 860,
            margin: "0 auto",
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: "1.75rem",
          }}
        >
          {/* Eyebrow */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.5rem",
              background: "rgba(245,158,11,0.12)",
              border: "1px solid rgba(245,158,11,0.25)",
              borderRadius: 100,
              padding: "0.4rem 1.1rem",
              fontSize: "0.8125rem",
              fontWeight: 600,
              color: "var(--amber-300)",
              letterSpacing: "0.05em",
              textTransform: "uppercase",
            }}
          >
            <span style={{ fontSize: "0.875rem" }}>📍</span>
            Ciudad Autónoma de Buenos Aires
          </div>

          {/* Headline */}
          <h1
            className="font-display"
            style={{
              fontSize: "clamp(2.25rem, 6vw, 4rem)",
              fontWeight: 700,
              color: "#fff",
              lineHeight: 1.1,
              letterSpacing: "-0.025em",
              maxWidth: 780,
            }}
          >
            La mejor recomendación{" "}
            <br />
            <span style={{ color: "#fff" }}>siempre es{" "}</span>
            <span style={{ color: "#fff" }}>el </span>
            <span
              style={{
                color: "var(--amber-400)",
                fontStyle: "italic",
              }}
            >
              De boca a boca
            </span>
          </h1>

          <p
            style={{
              fontSize: "1.125rem",
              color: "rgba(255,255,255,0.65)",
              maxWidth: 520,
              lineHeight: 1.7,
            }}
          >
            Plomeros, electricistas, pintores y más — encontrá profesionales recomendados por
            gente real de tu barrio, sin filtros ni publicidad.
          </p>

          <SearchForm />

          {/* Stats: marketing / live / both — ver LANDING_HERO_STATS en .env */}
          <HomeHeroStats data={heroStats} />
        </div>
      </section>

      {/* ── DUAL VALUE PROP ───────────────────────────────────────────────── */}
      <section style={{ background: "var(--gray-50)", padding: "4.5rem 1.5rem" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "1.5rem",
            }}
          >
            {/* Card: Usuario */}
            <div
              style={{
                background: "#fff",
                border: "2px solid var(--blue-100)",
                borderRadius: 20,
                padding: "2.5rem",
                display: "flex",
                flexDirection: "column",
                gap: "1.5rem",
              }}
            >
              <div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 52,
                    height: 52,
                    background: "var(--blue-50)",
                    borderRadius: 14,
                    fontSize: "1.5rem",
                    marginBottom: "1rem",
                  }}
                >
                  🔍
                </div>
                <h2
                  className="font-display"
                  style={{
                    fontSize: "1.625rem",
                    fontWeight: 700,
                    color: "var(--blue-950)",
                    marginBottom: "0.5rem",
                  }}
                >
                  Busco un profesional
                </h2>
                <p style={{ color: "var(--gray-500)", lineHeight: 1.6 }}>
                  Encontrá al profesional ideal para lo que necesitás, respaldado por la experiencia real de tus vecinos.
                </p>
              </div>

              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.875rem" }}>
                {[
                  ["🗺️", "Buscá por oficio y barrio en CABA"],
                  ["⭐", "Leé reseñas de personas reales, no bots"],
                  ["📞", "Contacto directo: sin intermediarios ni comisiones"],
                  ["💬", "Preguntá en el foro de la comunidad"],
                ].map(([icon, text]) => (
                  <li key={text} style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                    <span style={{ fontSize: "1.125rem", flexShrink: 0, marginTop: "1px" }}>{icon}</span>
                    <span style={{ color: "var(--gray-700)", fontSize: "0.9375rem", lineHeight: 1.5 }}>{text}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/buscar"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.875rem 1.75rem",
                  background: "var(--blue-600)",
                  color: "#fff",
                  borderRadius: 12,
                  textDecoration: "none",
                  fontWeight: 700,
                  fontSize: "1rem",
                  alignSelf: "flex-start",
                  marginTop: "auto",
                }}
              >
                Buscar ahora →
              </Link>
            </div>

            {/* Card: Profesional */}
            <div
              style={{
                background: "var(--blue-950)",
                border: "2px solid rgba(245,158,11,0.2)",
                borderRadius: 20,
                padding: "2.5rem",
                display: "flex",
                flexDirection: "column",
                gap: "1.5rem",
                position: "relative",
                overflow: "hidden",
              }}
            >
              {/* Glow */}
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  top: "-60px",
                  right: "-60px",
                  width: "250px",
                  height: "250px",
                  background: "radial-gradient(circle, rgba(245,158,11,0.12) 0%, transparent 70%)",
                  pointerEvents: "none",
                }}
              />

              <div style={{ position: "relative" }}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 52,
                    height: 52,
                    background: "rgba(245,158,11,0.15)",
                    border: "1px solid rgba(245,158,11,0.2)",
                    borderRadius: 14,
                    fontSize: "1.5rem",
                    marginBottom: "1rem",
                  }}
                >
                  🛠️
                </div>
                <h2
                  className="font-display"
                  style={{
                    fontSize: "1.625rem",
                    fontWeight: 700,
                    color: "#fff",
                    marginBottom: "0.5rem",
                  }}
                >
                  Ofrezco mis servicios
                </h2>
                <p style={{ color: "rgba(255,255,255,0.6)", lineHeight: 1.6 }}>
                  No cobramos nada, no intermediamos, no nos quedamos con ningún porcentaje de tu trabajo. Solo te damos el lugar para que el valor de lo que hacés sea conocido por quienes lo necesitan.
                </p>
              </div>

              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.875rem", position: "relative" }}>
                {[
                  ["🆓", "Perfil gratuito, sin suscripciones"],
                  ["🏘️", "Llegá a clientes de tu propio barrio"],
                  ["🏆", "Construí tu reputación con reseñas verificadas"],
                  ["💰", "Cero comisiones — el cliente te contacta directo"],
                ].map(([icon, text]) => (
                  <li key={text} style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                    <span style={{ fontSize: "1.125rem", flexShrink: 0, marginTop: "1px" }}>{icon}</span>
                    <span style={{ color: "rgba(255,255,255,0.75)", fontSize: "0.9375rem", lineHeight: 1.5 }}>{text}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/registrar/oficio"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  padding: "0.875rem 1.75rem",
                  background: "var(--amber-500)",
                  color: "var(--blue-950)",
                  borderRadius: 12,
                  textDecoration: "none",
                  fontWeight: 700,
                  fontSize: "1rem",
                  alignSelf: "flex-start",
                  marginTop: "auto",
                  position: "relative",
                }}
              >
                Publicar mi oficio →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── FORO DE LA COMUNIDAD ─────────────────────────────────────────── */}
      <section
        style={{
          background: "#fff",
          padding: "4.5rem 1.5rem",
          borderTop: "1px solid var(--gray-200)",
        }}
      >
        <div
          style={{
            maxWidth: 860,
            margin: "0 auto",
            display: "flex",
            flexDirection: "column",
            gap: "1.75rem",
            alignItems: "center",
            textAlign: "center",
          }}
        >
          <div>
            <p
              style={{
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "var(--blue-600)",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                marginBottom: "0.75rem",
              }}
            >
              Comunidad
            </p>
            <h2
              className="font-display"
              style={{
                fontSize: "clamp(1.75rem, 4vw, 2.25rem)",
                fontWeight: 700,
                color: "var(--blue-950)",
                lineHeight: 1.2,
                marginBottom: "0.75rem",
              }}
            >
              Foro de la comunidad
            </h2>
            <p style={{ color: "var(--gray-500)", lineHeight: 1.65, fontSize: "1.0625rem", maxWidth: 560, margin: "0 auto" }}>
              Consultas, recomendaciones y experiencias de vecinos de CABA. Un espacio para preguntar antes de contratar y compartir cómo te fue.
            </p>
          </div>

          <ul
            style={{
              listStyle: "none",
              margin: 0,
              padding: 0,
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
              textAlign: "left",
              maxWidth: 520,
              width: "100%",
            }}
          >
            {[
              ["💬", "Pedí opiniones y referencias de profesionales sin salir del barrio."],
              ["🤝", "Contá tu experiencia y ayudá a otros vecinos a decidir con confianza."],
              ["📍", "Todo en un solo lugar, conectado con el directorio de oficios."],
            ].map(([icon, text]) => (
              <li key={text} style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
                <span style={{ fontSize: "1.125rem", flexShrink: 0, marginTop: "1px" }}>{icon}</span>
                <span style={{ color: "var(--gray-700)", fontSize: "0.9375rem", lineHeight: 1.55 }}>{text}</span>
              </li>
            ))}
          </ul>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "0.75rem",
              justifyContent: "center",
              alignItems: "center",
              marginTop: "0.25rem",
            }}
          >
            <Link
              href="/foro"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.875rem 1.75rem",
                background: "var(--blue-600)",
                color: "#fff",
                borderRadius: 12,
                textDecoration: "none",
                fontWeight: 700,
                fontSize: "1rem",
              }}
            >
              Ir al foro →
            </Link>
            <Link
              href="/foro/nuevo"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.875rem 1.5rem",
                background: "transparent",
                color: "var(--blue-600)",
                borderRadius: 12,
                textDecoration: "none",
                fontWeight: 600,
                fontSize: "0.9375rem",
                border: "1.5px solid var(--blue-200)",
              }}
            >
              Publicar una consulta
            </Link>
          </div>
        </div>
      </section>

      {/* ── CÓMO FUNCIONA ─────────────────────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "4.5rem 1.5rem" }}>
        <div style={{ maxWidth: 860, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "3rem" }}>
            <p
              style={{
                fontSize: "0.8125rem",
                fontWeight: 700,
                color: "var(--blue-600)",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                marginBottom: "0.75rem",
              }}
            >
              Simple y directo
            </p>
            <h2
              className="font-display"
              style={{
                fontSize: "clamp(1.75rem, 4vw, 2.5rem)",
                fontWeight: 700,
                color: "var(--blue-950)",
                lineHeight: 1.2,
              }}
            >
              Tres pasos para encontrar
              <br />
              <em style={{ fontStyle: "italic", color: "var(--blue-600)" }}>al mejor del barrio</em>
            </h2>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "0",
              position: "relative",
            }}
          >
            {[
              {
                num: "01",
                icon: "🗺️",
                title: "Buscá",
                desc: "Elegí el oficio que necesitás y tu barrio en CABA. En segundos ves todos los profesionales disponibles.",
              },
              {
                num: "02",
                icon: "💬",
                title: "Leé lo que dicen",
                desc: "Cada reseña viene de un vecino real que contrató al profesional. Sin reseñas falsas, sin publicidad paga.",
              },
              {
                num: "03",
                icon: "📲",
                title: "Contactá directo",
                desc: "Un clic al WhatsApp o teléfono y listo. Sin formularios, sin turnos, sin comisiones ocultas.",
              },
            ].map((step, i) => (
              <div
                key={step.num}
                style={{
                  padding: "2rem",
                  borderLeft: i > 0 ? "1px solid var(--gray-100)" : "none",
                  display: "flex",
                  flexDirection: "column",
                  gap: "1rem",
                  alignItems: "flex-start",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <span
                    className="font-display"
                    style={{
                      fontSize: "2.5rem",
                      fontWeight: 700,
                      color: "var(--gray-100)",
                      lineHeight: 1,
                    }}
                  >
                    {step.num}
                  </span>
                  <span style={{ fontSize: "2rem" }}>{step.icon}</span>
                </div>
                <h3
                  style={{
                    fontWeight: 700,
                    fontSize: "1.125rem",
                    color: "var(--blue-950)",
                  }}
                >
                  {step.title}
                </h3>
                <p style={{ color: "var(--gray-500)", lineHeight: 1.65, fontSize: "0.9375rem" }}>
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SOCIAL PROOF ──────────────────────────────────────────────────── */}
      <section
        style={{
          background: "var(--gray-50)",
          padding: "4.5rem 1.5rem",
          borderTop: "1px solid var(--gray-200)",
        }}
      >
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
            <h2
              className="font-display"
              style={{
                fontSize: "clamp(1.5rem, 3.5vw, 2.25rem)",
                fontWeight: 700,
                color: "var(--blue-950)",
                lineHeight: 1.25,
                maxWidth: 560,
                margin: "0 auto",
              }}
            >
              "La palabra de tu vecino vale más que cualquier publicidad"
            </h2>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "1.25rem",
            }}
          >
            {[
              {
                author: "Valentina Moreno",
                initials: "VM",
                neighborhood: "Caballito",
                trade: "Plomería",
                rating: 5,
                text: "Llamé a Carlos a las 9 de la noche por una pérdida de agua. A los 40 minutos estaba en casa. Resolvió todo, cobró lo justo y me explicó qué pasó. Por eso lo recomendé a tres vecinos más.",
                date: "hace 3 días",
              },
              {
                author: "Matías Gutiérrez",
                initials: "MG",
                neighborhood: "Palermo",
                trade: "Electricidad",
                rating: 5,
                text: "Llevaba meses buscando un electricista que no me cobrara el triple. Juan me lo recomendó mi vecina del cuarto piso, vine acá para corroborarlo y las 12 reseñas decían lo mismo. Excelente.",
                date: "hace 1 semana",
              },
              {
                author: "Sofía Lacroze",
                initials: "SL",
                neighborhood: "Villa Crespo",
                trade: "Pintura",
                rating: 5,
                text: "Pintó todo el departamento en dos días. Puntual, prolija y dejó todo limpio. La encontré acá porque mi amiga la había recomendado el mes pasado. Eso para mí vale más que cualquier publicidad.",
                date: "hace 2 semanas",
              },
            ].map((review) => (
              <article
                key={review.author}
                style={{
                  background: "#fff",
                  borderRadius: 16,
                  padding: "1.75rem",
                  border: "1.5px solid var(--gray-200)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "1.25rem",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                }}
              >
                {/* Stars */}
                <div style={{ color: "var(--amber-500)", fontSize: "1rem", letterSpacing: 2 }}>
                  {"★".repeat(review.rating)}
                </div>

                {/* Quote */}
                <p
                  style={{
                    color: "var(--gray-700)",
                    fontSize: "0.9375rem",
                    lineHeight: 1.7,
                    fontStyle: "italic",
                    flex: 1,
                  }}
                >
                  "{review.text}"
                </p>

                {/* Author */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    paddingTop: "1rem",
                    borderTop: "1px solid var(--gray-100)",
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: "50%",
                      background: "var(--blue-600)",
                      color: "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                      fontSize: "0.75rem",
                      flexShrink: 0,
                    }}
                  >
                    {review.initials}
                  </div>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: "0.875rem", color: "var(--gray-800)" }}>
                      {review.author}
                    </p>
                    <p style={{ fontSize: "0.8125rem", color: "var(--gray-400)" }}>
                      {review.trade} · {review.neighborhood} · {review.date}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES DEEP DIVE ────────────────────────────────────────────── */}
      <section style={{ background: "#fff", padding: "4.5rem 1.5rem" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <h2
            className="font-display"
            style={{
              textAlign: "center",
              fontSize: "clamp(1.5rem, 3vw, 2rem)",
              fontWeight: 700,
              color: "var(--blue-950)",
              marginBottom: "3rem",
            }}
          >
            Todo lo que necesitás, en un solo lugar
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))",
              gap: "3rem",
            }}
          >
            {/* Para usuarios */}
            <div>
              <p
                style={{
                  fontWeight: 700,
                  fontSize: "0.8125rem",
                  color: "var(--blue-600)",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  marginBottom: "1.25rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: "var(--blue-600)",
                    display: "inline-block",
                  }}
                />
                Para quien busca
              </p>
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                {[
                  ["🔍", "Búsqueda por oficio y barrio", "Filtrá por categorías y zona: barrios de CABA o localidades de la Provincia."],
                  ["⭐", "Reseñas verificadas de vecinos", "Solo personas reales que contrataron al profesional pueden opinar."],
                  ["📞", "Contacto directo sin intermediarios", "WhatsApp, teléfono o Instagram — elegís vos cómo comunicarte."],
                  ["💬", "Foro de consultas comunitario", "Preguntale a la comunidad antes de decidir. Miles de vecinos responden."],
                  ["🏘️", "Solo profesionales de CABA", "Todos verificados y con dirección en la Ciudad."],
                ].map(([icon, title, desc]) => (
                  <li key={title} style={{ display: "flex", gap: "0.875rem", alignItems: "flex-start" }}>
                    <span
                      style={{
                        fontSize: "1.25rem",
                        flexShrink: 0,
                        width: 40,
                        height: 40,
                        background: "var(--blue-50)",
                        borderRadius: 10,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {icon}
                    </span>
                    <div>
                      <p style={{ fontWeight: 700, fontSize: "0.9375rem", color: "var(--blue-950)", marginBottom: "0.2rem" }}>
                        {title}
                      </p>
                      <p style={{ fontSize: "0.875rem", color: "var(--gray-500)", lineHeight: 1.5 }}>{desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Para profesionales */}
            <div>
              <p
                style={{
                  fontWeight: 700,
                  fontSize: "0.8125rem",
                  color: "var(--amber-500)",
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  marginBottom: "1.25rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: "var(--amber-500)",
                    display: "inline-block",
                  }}
                />
                Para quien ofrece
              </p>
              <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                {[
                  ["🆓", "Perfil 100% gratuito", "Publicá tu perfil sin pagar ni un peso. Sin planes, sin suscripción."],
                  ["🏆", "Tu reputación, tu mayor activo", "Cada trabajo bien hecho se convierte en una reseña que atrae nuevos clientes."],
                  ["💰", "Sin comisiones por trabajo", "El cliente te contacta a vos directamente. Lo que cobrás es tuyo."],
                  ["📈", "Crecé con de boca a boca", "Un cliente satisfecho recomienda tu perfil. Así se construye la reputación."],
                  ["✅", "Verificación de identidad", "El proceso de verificación genera más confianza en los clientes."],
                ].map(([icon, title, desc]) => (
                  <li key={title} style={{ display: "flex", gap: "0.875rem", alignItems: "flex-start" }}>
                    <span
                      style={{
                        fontSize: "1.25rem",
                        flexShrink: 0,
                        width: 40,
                        height: 40,
                        background: "rgba(245,158,11,0.08)",
                        border: "1px solid rgba(245,158,11,0.15)",
                        borderRadius: 10,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {icon}
                    </span>
                    <div>
                      <p style={{ fontWeight: 700, fontSize: "0.9375rem", color: "var(--blue-950)", marginBottom: "0.2rem" }}>
                        {title}
                      </p>
                      <p style={{ fontSize: "0.875rem", color: "var(--gray-500)", lineHeight: 1.5 }}>{desc}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ─────────────────────────────────────────────────────── */}
      <section
        style={{
          background: "var(--blue-950)",
          padding: "0",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          }}
        >
          {/* Usuario CTA */}
          <div
            style={{
              padding: "4rem 3rem",
              borderRight: "1px solid rgba(255,255,255,0.06)",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              aria-hidden
              style={{
                position: "absolute",
                bottom: "-40px",
                left: "-40px",
                width: "200px",
                height: "200px",
                background: "radial-gradient(circle, rgba(59,130,246,0.15) 0%, transparent 70%)",
                pointerEvents: "none",
              }}
            />
            <p style={{ fontSize: "2rem", marginBottom: "1rem" }}>🔍</p>
            <h3
              className="font-display"
              style={{
                fontSize: "1.625rem",
                fontWeight: 700,
                color: "#fff",
                marginBottom: "0.75rem",
                lineHeight: 1.2,
              }}
            >
              Encontrá al profesional que necesitás
            </h3>
            <p style={{ color: "rgba(255,255,255,0.55)", marginBottom: "2rem", lineHeight: 1.6, fontSize: "0.9375rem" }}>
              Miles de vecinos ya encontraron su plomero, gasista o electricista de confianza acá.
            </p>
            <Link
              href="/buscar"
              style={{
                display: "inline-block",
                padding: "0.875rem 2rem",
                background: "#fff",
                color: "var(--blue-950)",
                borderRadius: 12,
                textDecoration: "none",
                fontWeight: 700,
                fontSize: "0.9375rem",
              }}
            >
              Buscar ahora →
            </Link>
          </div>

          {/* Profesional CTA */}
          <div
            style={{
              padding: "4rem 3rem",
              position: "relative",
              overflow: "hidden",
              background: "rgba(245,158,11,0.04)",
            }}
          >
            <div
              aria-hidden
              style={{
                position: "absolute",
                top: "-40px",
                right: "-40px",
                width: "200px",
                height: "200px",
                background: "radial-gradient(circle, rgba(245,158,11,0.15) 0%, transparent 70%)",
                pointerEvents: "none",
              }}
            />
            <p style={{ fontSize: "2rem", marginBottom: "1rem" }}>🛠️</p>
            <h3
              className="font-display"
              style={{
                fontSize: "1.625rem",
                fontWeight: 700,
                color: "#fff",
                marginBottom: "0.75rem",
                lineHeight: 1.2,
              }}
            >
              Hacete conocer en tu barrio
            </h3>
            <p style={{ color: "rgba(255,255,255,0.55)", marginBottom: "2rem", lineHeight: 1.6, fontSize: "0.9375rem" }}>
              Sin comisiones, sin intermediarios. Solo te damos el lugar para que quienes necesitan lo que hacés puedan encontrarte.
            </p>
            <Link
              href="/registro"
              style={{
                display: "inline-block",
                padding: "0.875rem 2rem",
                background: "var(--amber-500)",
                color: "var(--blue-950)",
                borderRadius: 12,
                textDecoration: "none",
                fontWeight: 700,
                fontSize: "0.9375rem",
              }}
            >
              Crear mi perfil gratis →
            </Link>
          </div>
        </div>
      </section>
      </>
    </LandingGate>
  );
}
