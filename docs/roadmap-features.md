# Roadmap de features (Jojolan)

Documento orientativo: resume lo que la aplicación ya cubre en código y lista **brechas o mejoras** posibles por dominio, con prioridad sugerida. Evoluciona con el producto; no es un compromiso cerrado de alcance ni fechas.

---

## Snapshot: qué hay hoy

- **Público / descubrimiento**: landing (`/`), búsqueda de oficios (`/buscar`) con bloque **Recomendados por la comunidad** (sugerencias de vecinos sin ficha verificada aún), ficha de perfil (`/oficio/[id]`), formulario de reseña (`/oficio/[id]/resena`).
- **Reseñas**: publicación para usuarios logueados; invitados con verificación por email; estados `pending_verification` / `pending_moderation` / `published`; respuesta del profesional en ficha (`professional_response`); mediación de impugnaciones (casos en DB + admin) cuando está activado el flag de entorno (ver abajo).
- **Foro**: listado, hilo (`/foro/[id]`), nuevo post (`/foro/nuevo`).
- **Cuenta**: login/registro (`/login`, `/registro`), registro de oficio multi-paso (`/registrar/oficio/...`).
- **Dashboard profesional** (`/dashboard/...`): resumen, reseñas, menciones, calendario/citas, estadísticas (últimos 6 meses), configuración.
- **Cuenta vecino** (usuario logueado **sin** perfil de oficio): mismas rutas bajo `/dashboard` con pestañas **Mis reseñas**, **Recomendar profesional**, **Preferencias** (notificaciones persistidas en DB para futuros envíos) y configuración; APIs `GET /api/me/reviews`, `GET/PATCH /api/me/notification-preferences`, `POST/GET /api/community-suggestions` (email al profesional sugerido vía Resend cuando está configurado).
- **Admin** (`/admin/...`): métricas y actividad, perfiles pendientes, búsqueda de profesionales, ficha CRM por ID, mediación (si el flag está activo).
- **APIs** (entre otras): perfiles de oficio, oficios, reseñas y verificación, respuesta a reseña, citas, foro, chat/asistente, WhatsApp webhook, mediación admin.
- **Datos demo**: scripts de seed (`db:seed`, `db:seed-demo`, etc.) para desarrollo y pruebas.

---

## Brechas y mejoras por dominio

Prioridad: **Alta** > **Media** > **Baja** (sugerida).

### Reseñas y confianza

| Prioridad | Idea |
|-----------|------|
| Alta | Notificar al vecino (email o in-app) cuando el profesional **responde** a su reseña; hoy la respuesta solo aparece en la ficha pública. |
| Alta | **Cola visible en admin** para reseñas en `pending_moderation` (bajas sin texto, etc.) con acciones aprobar/rechazar o pedir más info. |
| Media | Conectar **resoluciones de mediación** con la tabla `reviews`: ocultar, marcar para edición del vecino o eliminar, según decisión (hoy el caso guarda la resolución pero no aplica cambios automáticos a la reseña). |
| Media | Anti-abuso: rate limiting por IP/usuario en creación de reseñas y posts de foro; límites razonables para invitados. |
| Baja | Permitir al vecino **editar** una reseña en ventana corta o con moderación. |

### Vecinos / cuenta

| Prioridad | Idea |
|-----------|------|
| — | **Implementado**: **Mis reseñas** (`/dashboard/mis-resenas`), **preferencias de notificación** (`/dashboard/preferencias`), **recomendar profesional** (`/dashboard/recomendar`) con tabla `community_professional_suggestions` y email al contacto; bloque en `/buscar` para recomendaciones comunitarias. |
| Media | **Usar** las preferencias guardadas al enviar emails transaccionales (respuesta del profesional, digest, etc.). |
| Baja | Edición de preferencias más granular o centro de notificaciones in-app. |

### Profesionales

| Prioridad | Idea |
|-----------|------|
| Media | Onboarding guiado post-aprobación (completar bio, horarios, zona). |
| Media | **Recordatorios** de citas (email/WhatsApp) integrados con `appointments`. |
| Media | Exportar calendario (**ICS**) o sync externo. |
| Baja | Disponibilidad real (franjas) vs solo citas puntuales. |

### Búsqueda y descubrimiento

| Prioridad | Idea |
|-----------|------|
| Media | Filtros adicionales (precio orientativo, idioma, urgencia). |
| Media | **Mapa** o agrupación por zona más fina que barrio. |
| Baja | Favoritos / listas cortas para el vecino. |
| Baja | Comparar 2–3 perfiles lado a lado. |

### Foro

| Prioridad | Idea |
|-----------|------|
| Media | Reportar contenido; cola de moderación admin. |
| Baja | Anti-spam (honeypot, límites de frecuencia, shadowban suave). |

### Notificaciones

| Prioridad | Idea |
|-----------|------|
| Alta | Ampliar **emails transaccionales** (Resend u otro): confirmaciones, respuestas a reseña, cambios en mediación, aprobación de perfil. |
| Baja | Notificaciones **push** (PWA o web push) cuando el producto lo justifique. |

### Monetización (opcional)

| Prioridad | Idea |
|-----------|------|
| Baja | Perfiles destacados en búsqueda, créditos, o suscripción — requiere definición de negocio y pagos (Mercado Pago, Stripe, etc.). |

### Calidad / plataforma

| Prioridad | Idea |
|-----------|------|
| Media | Tests automatizados (API routes críticas, flujos de auth y reseña). |
| Media | CI (lint + tests) en cada PR. |
| Media | Observabilidad: logging estructurado, captura de errores (Sentry u similar). |
| Baja | Auditoría de accesibilidad (a11y) y métricas Core Web Vitals. |

### Internacionalización y SEO

| Prioridad | Idea |
|-----------|------|
| Media | Metadatos dinámicos por ficha de oficio (`title` / `description` / OG). |
| Baja | `sitemap.xml` y `robots.txt` alineados a rutas públicas. |
| Baja | Segundo idioma si el mercado lo requiere. |

---

## Próximos pasos sugeridos (alto impacto)

Orden sugerido para **cerrar el circuito de confianza** con lo ya construido:

1. **Moderación admin de reseñas** `pending_moderation` + política clara en UI.
2. **Emails al vecino** cuando el profesional responde a una reseña (y, si se activa mediación, al cambiar estado del caso).
3. **Efectuar en `reviews`** las decisiones de mediación (ocultar / mantener / pedir edición) con trazabilidad.
4. **Rate limiting** básico en API de reseñas y foro.
5. **Metadatos SEO** por ficha pública para compartir en redes.

---

## Features detrás de variables de entorno

Algunas capacidades existen en código pero **no están “publicadas”** hasta configurar el entorno:

- **Paquete v2** (`FEATURE_V2_ENABLED=true`): interruptor maestro. Sin esto, mediación, agenda WhatsApp y visibilidad/pagos quedan inactivos aunque el flag específico esté en `true`.
- **Mediación de reseñas**: `FEATURE_V2_ENABLED` + `REVIEW_MEDIATION_ENABLED` — APIs, `/admin/mediation`, flujo en ficha.
- **Agenda vía WhatsApp**: `FEATURE_V2_ENABLED` + `FEATURE_WHATSAPP_BOOKING_AGENDA` — herramientas en el bot (crear cita / listar turnos del profesional).
- **Visibilidad / publicidad**: `FEATURE_V2_ENABLED` + `FEATURE_PRO_ADVERTISING_PAYMENTS` — `featuredUntil` en búsqueda, `/dashboard/visibilidad`; pasarela de cobro pendiente.

**Listado en terminal**: `npm run features` (lee `.env.local` / `.env` y muestra ACTIVO / INACTIVO por flag). Variables documentadas en `.env.example`.

Conviene documentar en el despliegue qué flags van activos en staging vs producción para no asumir que “está en el repo” implica “visible para usuarios”.
