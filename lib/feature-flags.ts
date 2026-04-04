/**
 * Registro central de features opcionales (producto e integraciones futuras).
 * Paquete v2: `FEATURE_V2_ENABLED` + flags específicos. Ver `npm run features` y `.env.example`.
 */

function envIsTrue(key: string): boolean {
  return process.env[key] === "true";
}

/** Interruptor maestro del paquete v2 (mediación, agenda WhatsApp, visibilidad/pagos). */
export function isJojolanV2Enabled(): boolean {
  return envIsTrue("FEATURE_V2_ENABLED");
}

export function isReviewMediationEnabled(): boolean {
  return isJojolanV2Enabled() && envIsTrue("REVIEW_MEDIATION_ENABLED");
}

export function isWhatsAppBookingAgendaEnabled(): boolean {
  return isJojolanV2Enabled() && envIsTrue("FEATURE_WHATSAPP_BOOKING_AGENDA");
}

export function isProAdvertisingPaymentsEnabled(): boolean {
  return isJojolanV2Enabled() && envIsTrue("FEATURE_PRO_ADVERTISING_PAYMENTS");
}

/** Presupuestos e informes de fin de obra (dashboard, API, PDF, WhatsApp texto). */
export function isJobDocumentsEnabled(): boolean {
  return isJojolanV2Enabled() && envIsTrue("FEATURE_JOB_DOCUMENTS");
}

export type FeatureFlagEntry = {
  id: string;
  name: string;
  description: string;
  /** Variable de entorno que debe ser `"true"` para activar (si aplica). */
  envVar?: string;
  isActive: () => boolean;
  /** Forma parte del paquete v2 (columna en `npm run features`). */
  v2Bundle: boolean;
};

export type FeatureShippedEntry = {
  id: string;
  name: string;
  description: string;
};

export const FEATURE_SHIPPED_ENTRIES: FeatureShippedEntry[] = [
  { id: "landing_search", name: "Landing y búsqueda", description: "Home, /buscar con filtros, mapa, paginación, comparar." },
  { id: "profiles_reviews", name: "Fichas y reseñas", description: "Perfil público, reseñas (logueado e invitado con email), respuesta del profesional." },
  { id: "forum", name: "Foro", description: "Listado, hilos, comentarios, nuevo post." },
  { id: "auth_register", name: "Cuenta y registro oficio", description: "Login/registro, alta de perfil de oficio, flujo privacidad DNI." },
  { id: "dashboard_pro", name: "Dashboard profesional", description: "Resumen, reseñas, menciones, calendario/citas, estadísticas, configuración." },
  { id: "dashboard_neighbor", name: "Dashboard vecino", description: "Mis reseñas, recomendar, preferencias, favoritos/listas." },
  { id: "admin_crm", name: "Admin", description: "Métricas, perfiles pendientes, ficha CRM, moderación de reseñas, APIs admin." },
  { id: "emails_resend", name: "Emails transaccionales (Resend)", description: "Si RESEND_API_KEY está configurada: verificación reseña, sugerencias, notificaciones según prefs, aprobación perfil, etc." },
  { id: "whatsapp_webhook", name: "Webhook WhatsApp (Meta)", description: "Si variables de entorno de WhatsApp están configuradas: mensajes entrantes." },
  {
    id: "rate_limit_api",
    name: "Rate limiting API",
    description:
      "Límites en rutas sensibles (reseñas, foro, chat, oficios, DNI/R2, citas, favoritos, etc.): Upstash si UPSTASH_REDIS_REST_* está definido; si no, memoria por proceso.",
  },
];

export type FeatureStatusRow = {
  name: string;
  estado: "ACTIVO" | "INACTIVO";
  notas: string;
  /** "Sí" si el feature pertenece al paquete v2; "—" para el núcleo. */
  v2Label: "—" | "Sí";
};

export function getAllFeatureStatusRows(): FeatureStatusRow[] {
  const rows: FeatureStatusRow[] = [];
  for (const f of FEATURE_SHIPPED_ENTRIES) {
    rows.push({
      name: f.name,
      estado: "ACTIVO",
      notas: f.description,
      v2Label: "—",
    });
  }
  for (const f of FEATURE_FLAG_ENTRIES) {
    const on = f.isActive();
    const envHint = f.envVar ? ` Variable: ${f.envVar}.` : "";
    const v2Note =
      f.id === "jojolan_v2"
        ? ""
        : f.v2Bundle
          ? " Requiere FEATURE_V2_ENABLED=true además del flag indicado."
          : "";
    rows.push({
      name: f.name,
      estado: on ? "ACTIVO" : "INACTIVO",
      notas: `${f.description}${envHint}${v2Note}`,
      v2Label: f.v2Bundle ? "Sí" : "—",
    });
  }
  return rows;
}

export const FEATURE_FLAG_ENTRIES: FeatureFlagEntry[] = [
  {
    id: "jojolan_v2",
    name: "Plataforma v2 (beta)",
    description: "Interruptor maestro: habilita en conjunto mediación avanzada, agenda por WhatsApp y visibilidad/pagos.",
    envVar: "FEATURE_V2_ENABLED",
    isActive: isJojolanV2Enabled,
    v2Bundle: true,
  },
  {
    id: "review_mediation",
    name: "Mediación de reseñas",
    description: "Impugnación de reseñas, panel /admin/mediation y APIs asociadas.",
    envVar: "REVIEW_MEDIATION_ENABLED",
    isActive: isReviewMediationEnabled,
    v2Bundle: true,
  },
  {
    id: "whatsapp_booking_agenda",
    name: "Agenda de turnos vía WhatsApp",
    description: "Herramientas en el bot de WhatsApp para agendar citas y consultar turnos (profesional verificado).",
    envVar: "FEATURE_WHATSAPP_BOOKING_AGENDA",
    isActive: isWhatsAppBookingAgendaEnabled,
    v2Bundle: true,
  },
  {
    id: "pro_advertising_payments",
    name: "Pago / publicidad para profesionales",
    description: "Destacado en /buscar (featuredUntil) y pantalla /dashboard/visibilidad; integración de cobro real pendiente.",
    envVar: "FEATURE_PRO_ADVERTISING_PAYMENTS",
    isActive: isProAdvertisingPaymentsEnabled,
    v2Bundle: true,
  },
  {
    id: "job_documents",
    name: "Presupuestos y fin de obra",
    description: "Documentos de trabajo (presupuesto / cierre), PDF, envío por WhatsApp y herramientas en el bot para profesionales.",
    envVar: "FEATURE_JOB_DOCUMENTS",
    isActive: isJobDocumentsEnabled,
    v2Bundle: true,
  },
];
