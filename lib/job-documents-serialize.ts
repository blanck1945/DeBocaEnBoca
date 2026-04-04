import type { JobWorkDocument } from "@/db/schema";
import { parseStoredPayload } from "@/lib/job-documents-payload";

function iso(d: Date | number) {
  return d instanceof Date ? d.toISOString() : new Date(d).toISOString();
}

export function serializeJobDocument(row: JobWorkDocument) {
  const parsed = parseStoredPayload(row.kind, row.payload);
  const base = {
    id: row.id,
    professionalUserId: row.professionalUserId,
    appointmentId: row.appointmentId,
    clientName: row.clientName,
    clientPhone: row.clientPhone,
    kind: row.kind,
    status: row.status,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
  if ("error" in parsed) {
    return { ...base, payload: null as unknown, payloadError: parsed.error };
  }
  return { ...base, payload: parsed };
}
