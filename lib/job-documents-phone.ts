import { digitsOnly, phonesMatch } from "@/lib/phone-match";

/** Número solo con dígitos, apto para la API de WhatsApp Cloud (campo `to`). */
export function toWhatsAppDigits(phone: string): string {
  return digitsOnly(phone);
}

export function recipientMatchesStoredDoc(toDigits: string, clientPhone: string | null | undefined): boolean {
  if (!clientPhone?.trim()) return false;
  return phonesMatch(toDigits, clientPhone);
}
