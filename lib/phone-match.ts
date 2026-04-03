/** Solo dígitos, para comparar números de teléfono / WhatsApp. */
export function digitsOnly(s: string): string {
  return s.replace(/\D/g, "");
}

/** Compara dos números (p. ej. webhook Meta vs perfil guardado) por sufijo de 10 dígitos. */
export function phonesMatch(a: string, b: string): boolean {
  const da = digitsOnly(a);
  const db = digitsOnly(b);
  if (da.length < 8 || db.length < 8) return false;
  return da.slice(-10) === db.slice(-10);
}
