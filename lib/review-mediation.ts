/**
 * Mediación de reseñas impugnadas. Desactivado por defecto (no publicar hasta activar env).
 *
 * v2 (pendiente): al resolver un caso, aplicar `resolution` sobre la fila `reviews`
 * (ocultar, pedir edición, borrar) y emails de cambio de estado. Hoy el PATCH admin
 * solo actualiza `review_mediation_cases`.
 */
export { isReviewMediationEnabled } from "./feature-flags";
