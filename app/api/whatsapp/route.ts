import { NextRequest, NextResponse } from "next/server";
import { processWhatsAppMessage } from "@/lib/whatsapp-ai";
import { sendWhatsAppMessage } from "@/lib/whatsapp-client";

// Deduplicación: IDs de mensajes ya procesados (en memoria)
const processedMessageIds = new Set<string>();

// ─── GET — Verificación del webhook de Meta ───────────────────────────────────
export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    console.log("[WhatsApp] Webhook verificado");
    return new Response(challenge ?? "", { status: 200 });
  }

  return NextResponse.json({ error: "Verificación fallida" }, { status: 403 });
}

// ─── POST — Mensajes entrantes de WhatsApp ────────────────────────────────────
export async function POST(req: NextRequest) {
  let body: WhatsAppPayload;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // ACK inmediato — Meta requiere respuesta rápida
  // Procesamos en background (sin await aquí)
  handleIncomingMessage(body).catch((err) =>
    console.error("[WhatsApp] Error procesando mensaje:", err)
  );

  return NextResponse.json({ status: "ok" });
}

// ─── Procesamiento del mensaje ────────────────────────────────────────────────

async function handleIncomingMessage(body: WhatsAppPayload) {
  const entry = body?.entry?.[0];
  const change = entry?.changes?.[0];
  const value = change?.value;

  // Solo procesamos mensajes de texto entrantes
  const messages = value?.messages;
  if (!messages?.length) return;

  for (const message of messages) {
    // Solo mensajes de tipo texto
    if (message.type !== "text" || !message.text?.body) continue;

    // Deduplicación
    if (processedMessageIds.has(message.id)) continue;
    processedMessageIds.add(message.id);
    // Limpiar IDs viejos si el Set crece demasiado
    if (processedMessageIds.size > 1000) {
      const first = processedMessageIds.values().next().value;
      if (first) processedMessageIds.delete(first);
    }

    const from = message.from;
    const text = message.text.body;

    console.log(`[WhatsApp] Mensaje de ${from}: ${text}`);

    const reply = await processWhatsAppMessage(from, text);
    await sendWhatsAppMessage(from, reply);

    console.log(`[WhatsApp] Respuesta a ${from}: ${reply.slice(0, 100)}...`);
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

type WhatsAppPayload = {
  object?: string;
  entry?: Array<{
    changes?: Array<{
      value?: {
        messages?: Array<{
          id: string;
          from: string;
          type: string;
          text?: { body: string };
        }>;
      };
    }>;
  }>;
};
