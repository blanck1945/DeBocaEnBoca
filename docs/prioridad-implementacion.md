# Prioridad de implementación (vertical elegida)

Este documento **fija la vertical** a atacar primero cuando se avance con nuevas features, alineada con [roadmap-features.md](./roadmap-features.md) y la sección *Próximos pasos sugeridos (alto impacto)*.

## Vertical prioritaria (fase actual)

**Cerrar el circuito de confianza en reseñas**: moderación operativa, notificaciones al vecino y coherencia de datos con mediación.

Orden sugerido de trabajo (mismo orden que el roadmap):

1. **Moderación admin** para reseñas en `pending_moderation` (cola visible, acciones aprobar / rechazar / pedir más info).
2. **Emails al vecino** cuando el profesional responde una reseña (y alineado con flujos de mediación si están activos).
3. **Aplicar en `reviews`** las decisiones de mediación (ocultar, pedir edición al vecino, etc.) donde hoy el caso guarda resolución pero no actualiza la reseña automáticamente.
4. **Rate limiting** reforzado en APIs de reseñas y foro (complementa límites ya existentes en parte del código).

## Segunda vertical en paralelo o justo después

**SEO por ficha pública** (`/oficio/[id]`): metadatos dinámicos `title`, `description` y Open Graph para compartir en redes y buscadores.

## Qué queda explícitamente fuera de esta fase

- Foro: reportes + cola admin (alta prioridad en roadmap pero **después** de estabilizar reseñas, salvo urgencia de producto).
- Mapa: clustering / refinamiento (ver [map-buscar.md](./map-buscar.md)).
- App móvil Expo: features nuevas según roadmap móvil, no bloquea la vertical web anterior.

## Revisión

Cuando se cierre la fase 1–4 + SEO básico, actualizar este archivo o el roadmap con la siguiente vertical (p. ej. foro + moderación ampliada).
