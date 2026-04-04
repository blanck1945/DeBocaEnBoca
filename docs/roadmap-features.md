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

## Vista por prioridad (nuevas features y mejoras sobre lo existente)

Resumen **transversal**; el detalle por dominio sigue en las tablas de abajo. Orden de trabajo de la fase actual: [prioridad-implementacion.md](./prioridad-implementacion.md).

### Prioridad alta

| Feature | Qué aporta |
|---------|------------|
| Cola **admin** para reseñas `pending_moderation` | Operar moderación sin SQL ni adivinar qué está pendiente. |
| **Email al vecino** cuando el profesional responde una reseña | Cierra el circuito de feedback; hoy la respuesta solo se ve en la ficha. |
| **Aplicar resoluciones de mediación** sobre la fila en `reviews` | El caso guarda decisión pero la reseña no siempre refleja el resultado. |
| **Ampliar emails transaccionales** (Resend) | Confirmaciones, cambios de estado, coherencia con preferencias del usuario. |
| **Moderación foro ampliada**: reportar + **cola en admin** | Lista curada en código no alcanza para conflictos reales. |
| **Metadatos SEO por ficha** `/oficio/[id]` (title, description, OG) | Compartir en redes y buscadores; el layout global no describe cada profesional. |

### Prioridad media

| Feature | Qué aporta |
|---------|------------|
| **Preferencias de notificación** usadas al enviar mails | Ya se guardan en DB; falta cablear a cada envío. |
| **Filtros de búsqueda** extra: precio orientativo, idioma, urgencia | Campos parcialmente en esquema; falta UI + query. |
| **Mapa /buscar**: clustering de pins o copy que aclare mapa vs paginación | Mapa Leaflet + OSM ya existe; mejora UX con muchos resultados. Ver [map-buscar.md](./map-buscar.md). |
| **Onboarding** post-aprobación del profesional | Completar bio, zona, foto, etc. |
| **Recordatorios** de citas (email/WhatsApp) ligados a `appointments` | Menos ausencias, más uso del calendario. |
| **Tests** en rutas críticas + **CI** (lint + tests) | Reduce regresiones. |
| **Observabilidad** (logs estructurados, Sentry o similar) | Depurar producción. |

### Prioridad baja

| Feature | Qué aporta |
|---------|------------|
| Vecino **edita** reseña en ventana corta / con moderación | Complejidad y riesgo de disputas. |
| **Comparar** perfiles: pulir UX | Ya hay API `/api/comparar` y flujo comparar. |
| **Favoritos / listas** para vecinos | Parcialmente hay favoritos de perfil; “listas cortas” como producto aparte. |
| **sitemap.xml** / **robots.txt** alineados a rutas públicas | SEO técnico. |
| **Anti-spam** foro (honeypot, límites extra) | Complemento a rate limit. |
| **a11y** y Core Web Vitals audit | Calidad y SEO indirecto. |
| **Push** (PWA / web push) | Solo si el volumen de retención lo justifica. |
| **Segundo idioma** | Si el mercado lo pide. |

### Opcional / v2

| Feature | Notas |
|---------|--------|
| **Disponibilidad orientativa** (texto o checklist) del profesional | Ligero frente a agenda completa. |
| **Digest semanal** al profesional, **respuestas sugeridas** a reseñas, **export ICS** | Retención v2. |
| **Historial de búsquedas** / “pedí presupuesto a X” | Tiene sentido con sesión estable y expectativas de privacidad. |
| **Editor WYSIWYG** en foro | Markdown/HTML sanitizado + política de contenido. |
| **Monetización**: destacados, créditos, pagos | Requiere definición de negocio y pasarela (p. ej. Mercado Pago / Stripe). |

### Ya en código: activar o completar

Capacidades que existen pero dependen de **`.env`** (ver `.env.example` y `npm run features`): paquete **v2** (`FEATURE_V2_ENABLED`), mediación, agenda WhatsApp, visibilidad/destacados, job documents (`REVIEW_MEDIATION_ENABLED`, `FEATURE_WHATSAPP_BOOKING_AGENDA`, `FEATURE_PRO_ADVERTISING_PAYMENTS`, `FEATURE_JOB_DOCUMENTS`). Suele ser **configuración, QA y pulido** más que escribir el dominio desde cero.

**Mantenimiento:** al cerrar una fase (p. ej. cola admin + emails de reseñas), actualizar [prioridad-implementacion.md](./prioridad-implementacion.md) y revisar si esta vista debe reordenarse.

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
| **v2** | **Seguimiento de “pedí presupuesto a X”** o **historial de búsquedas recientes** (privado). Sin cuenta de vecino estable, solo cabría `localStorage` en el dispositivo — **endeble** (se pierde al limpiar datos, no cruza dispositivos). Tiene sentido cuando exista **sesión persistente** o cuenta; hasta entonces no priorizar. |

### Profesionales

| Prioridad | Idea |
|-----------|------|
| Media | Onboarding guiado post-aprobación (completar bio, horarios, zona). |
| Media | **Recordatorios** de citas (email/WhatsApp) integrados con `appointments`. |
| Opcional | **Disponibilidad orientativa** (texto libre o checklist tipo “suelo atender martes y jueves”): ayuda al vecino sin ser agenda completa ni sustituto de turnos. Informal, ligero de implementar. |
| Baja | Disponibilidad real (franjas) vs solo citas puntuales — más pesado que la orientativa de arriba. |

### Profesionales — retención (**v2**, sugerido)

| Prioridad | Idea |
|-----------|------|
| Media | **Resumen semanal por email** (Resend u otro): citas próximas o recientes, **visitas al perfil** (si hay métrica), **nuevas reseñas**; opt-in y frecuencia configurable. |
| Media | **Respuestas sugeridas** a reseñas: borradores cortos opcionales (tono profesional) para bajar fricción; el profesional edita o envía. |
| Media | **Exportar calendario (ICS)** o integración mínima con recordatorios en el teléfono — muchos usuarios lo piden aunque sea básico. |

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
| — | **Implementado (MVP)**: moderación **solo texto en servidor** (foro, reseñas al crear, respuesta del profesional, texto de impugnación): lista curada (`lib/forum-blocklist.ts`) + `assertContentPolicyAllowed` en `lib/forum-content-policy.ts`; respuesta `400` con código `CONTENT_POLICY`. No sustituye revisión humana ni cola admin. |
| Alta | **Moderación ampliada**: **reportar** contenido; **cola en admin** para casos dudosos; revisión humana o herramienta con contexto donde la lista falle. |
| **v2** | **Editor WYSIWYG** en nuevo post (y comentarios): negritas, listas, enlaces, etc. Requiere definir formato guardado (p. ej. HTML sanitizado o Markdown), **render seguro** en hilo (`/foro/[id]`), **sanitización** server-side al guardar o al mostrar, y aplicar la misma política de moderación sobre texto plano extraído. Hoy el foro usa solo `textarea` en [`app/foro/nuevo/page.tsx`](app/foro/nuevo/page.tsx). |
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

La **vertical prioritaria** para implementación está fijada en [prioridad-implementacion.md](./prioridad-implementacion.md) (reseñas + emails + mediación + rate limit; SEO ficha en segundo lugar).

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
