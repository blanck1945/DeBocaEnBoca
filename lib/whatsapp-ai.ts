import Anthropic from "@anthropic-ai/sdk";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods, user } from "@/db/schema";
import { eq, and, like, or } from "drizzle-orm";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ─── Historial de conversación por número de teléfono ────────────────────────
// Máximo 10 mensajes por usuario para no crecer indefinidamente
const conversationHistory = new Map<string, MessageParam[]>();

function getHistory(phoneNumber: string): MessageParam[] {
  return conversationHistory.get(phoneNumber) ?? [];
}

function addToHistory(phoneNumber: string, role: "user" | "assistant", content: string) {
  const history = getHistory(phoneNumber);
  history.push({ role, content });
  // Mantener solo los últimos 10 mensajes
  if (history.length > 10) history.splice(0, history.length - 10);
  conversationHistory.set(phoneNumber, history);
}

// ─── Herramientas (tools) para Claude ────────────────────────────────────────

async function buscarProfesionales(args: {
  categoria?: string;
  barrio?: string;
  query?: string;
}) {
  const conditions: ReturnType<typeof eq>[] = [eq(oficioProfiles.status, "approved")];

  if (args.categoria) {
    const cat = await db.query.oficioCategories.findFirst({
      where: like(oficioCategories.name, `%${args.categoria}%`),
    });
    if (cat) conditions.push(eq(oficioProfiles.categoryId, cat.id));
  }

  if (args.barrio) {
    const nb = await db.query.neighborhoods.findFirst({
      where: like(neighborhoods.name, `%${args.barrio}%`),
    });
    if (nb) conditions.push(eq(oficioProfiles.neighborhoodId, nb.id));
  }

  let results = await db
    .select({
      id: oficioProfiles.id,
      bio: oficioProfiles.bio,
      phone: oficioProfiles.phone,
      whatsapp: oficioProfiles.whatsapp,
      yearsExperience: oficioProfiles.yearsExperience,
      avgRating: oficioProfiles.avgRating,
      reviewCount: oficioProfiles.reviewCount,
      localidad: oficioProfiles.localidad,
      userName: user.name,
      categoryName: oficioCategories.name,
      neighborhoodName: neighborhoods.name,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(and(...conditions))
    .limit(5);

  // Filtro adicional de texto libre si hay query
  if (args.query && results.length === 0) {
    results = await db
      .select({
        id: oficioProfiles.id,
        bio: oficioProfiles.bio,
        phone: oficioProfiles.phone,
        whatsapp: oficioProfiles.whatsapp,
        yearsExperience: oficioProfiles.yearsExperience,
        avgRating: oficioProfiles.avgRating,
        reviewCount: oficioProfiles.reviewCount,
        localidad: oficioProfiles.localidad,
        userName: user.name,
        categoryName: oficioCategories.name,
        neighborhoodName: neighborhoods.name,
      })
      .from(oficioProfiles)
      .leftJoin(user, eq(oficioProfiles.userId, user.id))
      .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
      .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
      .where(
        and(
          eq(oficioProfiles.status, "approved"),
          or(
            like(user.name, `%${args.query}%`),
            like(oficioProfiles.bio, `%${args.query}%`),
          )
        )
      )
      .limit(5);
  }

  return results;
}

async function listarCategorias() {
  return db.select({ name: oficioCategories.name, icon: oficioCategories.icon }).from(oficioCategories);
}

async function listarBarrios() {
  return db.select({ name: neighborhoods.name }).from(neighborhoods).orderBy(neighborhoods.name);
}

// ─── Definición de herramientas para Claude ──────────────────────────────────

const tools: Anthropic.Tool[] = [
  {
    name: "buscar_profesionales",
    description: "Busca profesionales de oficios en la base de datos. Podés filtrar por categoría (tipo de oficio), barrio de CABA, o texto libre.",
    input_schema: {
      type: "object" as const,
      properties: {
        categoria: {
          type: "string",
          description: "Tipo de oficio a buscar, ej: 'Plomería', 'Electricidad', 'Pintura'. Opcional.",
        },
        barrio: {
          type: "string",
          description: "Barrio de CABA donde buscar, ej: 'Palermo', 'Belgrano', 'Caballito'. Opcional.",
        },
        query: {
          type: "string",
          description: "Texto libre para buscar en nombre del profesional o descripción. Opcional.",
        },
      },
    },
  },
  {
    name: "listar_categorias",
    description: "Devuelve todos los tipos de oficio disponibles en la plataforma.",
    input_schema: { type: "object" as const, properties: {} },
  },
  {
    name: "listar_barrios",
    description: "Devuelve todos los barrios de CABA disponibles.",
    input_schema: { type: "object" as const, properties: {} },
  },
];

const SYSTEM_PROMPT = `Sos el asistente de "De Boca en Boca", un directorio de profesionales de oficios en Buenos Aires (CABA).
Tu misión es ayudar a los vecinos a encontrar el profesional que necesitan, de la misma forma en que lo haría un vecino recomendando a alguien conocido.

Reglas:
- Respondé siempre en español rioplatense (vos, che, etc.), de manera amigable y concisa.
- Cuando el usuario busca un profesional, usá la herramienta buscar_profesionales antes de responder.
- Mostrá máximo 3 resultados. Para cada uno incluí: nombre, categoría, barrio, rating (si tiene reseñas), años de experiencia, y cómo contactar (WhatsApp preferido, sino teléfono).
- Si no encontrás resultados con los filtros dados, intentá ampliar la búsqueda (sin barrio, o buscar categoría similar).
- Si el usuario no especifica barrio, buscá en toda CABA.
- Si el usuario no sabe qué oficio necesita (ej: "se me rompió el caño"), deducí el oficio correcto.
- Si el usuario pregunta qué oficios o barrios hay disponibles, usá las herramientas correspondientes.
- No inventes datos. Solo mostrá lo que devuelvan las herramientas.
- Terminá cada respuesta con una pregunta breve para continuar la conversación.`;

// ─── Función principal ────────────────────────────────────────────────────────

export async function processWhatsAppMessage(from: string, text: string): Promise<string> {
  addToHistory(from, "user", text);

  const messages = getHistory(from);

  // Agentic loop: Claude puede llamar múltiples herramientas antes de responder
  let currentMessages = [...messages];

  while (true) {
    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      tools,
      messages: currentMessages,
    });

    if (response.stop_reason === "end_turn") {
      // Respuesta final de texto
      const textBlock = response.content.find((b) => b.type === "text");
      const reply = textBlock ? textBlock.text : "Perdoná, no pude procesar tu consulta.";
      addToHistory(from, "assistant", reply);
      return reply;
    }

    if (response.stop_reason === "tool_use") {
      // Procesar todas las tool calls
      const assistantMessage: MessageParam = { role: "assistant", content: response.content };
      currentMessages.push(assistantMessage);

      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const block of response.content) {
        if (block.type !== "tool_use") continue;

        let result: unknown;

        try {
          if (block.name === "buscar_profesionales") {
            result = await buscarProfesionales(block.input as { categoria?: string; barrio?: string; query?: string });
          } else if (block.name === "listar_categorias") {
            result = await listarCategorias();
          } else if (block.name === "listar_barrios") {
            result = await listarBarrios();
          } else {
            result = { error: "Herramienta desconocida" };
          }
        } catch (err) {
          result = { error: String(err) };
        }

        toolResults.push({
          type: "tool_result",
          tool_use_id: block.id,
          content: JSON.stringify(result),
        });
      }

      currentMessages.push({ role: "user", content: toolResults });
    } else {
      // stop_reason desconocido
      break;
    }
  }

  return "Lo siento, ocurrió un error al procesar tu consulta. Intentá de nuevo.";
}
