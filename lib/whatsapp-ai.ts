import Anthropic from "@anthropic-ai/sdk";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods, user } from "@/db/schema";
import { eq, and, like, or } from "drizzle-orm";
import { isJobDocumentsEnabled, isWhatsAppBookingAgendaEnabled } from "@/lib/feature-flags";
import {
  createAppointmentFromWhatsApp,
  findApprovedProfileByIncomingPhone,
  listAppointmentsForProfessionalUser,
} from "@/lib/whatsapp-booking";
import {
  waAddBudgetLine,
  waCreateBudgetDraft,
  waRegisterCompletion,
  waSendBudgetWhatsApp,
  waSendCompletionWhatsApp,
} from "@/lib/whatsapp-job-documents";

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

const baseTools: Anthropic.Tool[] = [
  {
    name: "buscar_profesionales",
    description: "Busca profesionales de oficios en la base de datos. Podés filtrar por categoría (tipo de oficio), barrio de CABA, o texto libre.",
    input_schema: {
      type: "object" as const,
      properties: {
        categoria: {
          type: "string",
          description: "Tipo oficio a buscar, ej: 'Plomería', 'Electricidad', 'Pintura'. Opcional.",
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

const jobDocTools: Anthropic.Tool[] = [
  {
    name: "crear_borrador_presupuesto",
    description:
      "Crea un borrador de presupuesto para un cliente. Solo para profesionales cuyo WhatsApp coincide con la ficha aprobada.",
    input_schema: {
      type: "object" as const,
      properties: {
        client_name: { type: "string", description: "Nombre del cliente" },
        client_phone: { type: "string", description: "Teléfono del cliente (con código de país si aplica)" },
        appointment_id: { type: "number", description: "ID de cita del calendario si aplica (opcional)" },
      },
      required: ["client_name", "client_phone"],
    },
  },
  {
    name: "agregar_linea_presupuesto",
    description: "Agrega una línea de material a un presupuesto existente (document_id devuelto al crear borrador).",
    input_schema: {
      type: "object" as const,
      properties: {
        document_id: { type: "number" },
        descripcion: { type: "string" },
        cantidad: { type: "number", description: "Opcional" },
        precio_unitario: { type: "number", description: "Opcional" },
      },
      required: ["document_id", "descripcion"],
    },
  },
  {
    name: "enviar_presupuesto_whatsapp",
    description: "Envía por WhatsApp al cliente el texto del presupuesto y marca el documento como enviado.",
    input_schema: {
      type: "object" as const,
      properties: {
        document_id: { type: "number" },
      },
      required: ["document_id"],
    },
  },
  {
    name: "registrar_fin_obra",
    description: "Registra un informe breve de fin de obra para un cliente.",
    input_schema: {
      type: "object" as const,
      properties: {
        client_name: { type: "string" },
        client_phone: { type: "string" },
        trabajo_descripcion: { type: "string", description: "Qué se hizo en el trabajo" },
        items: {
          type: "array",
          items: { type: "string" },
          description: "Lista opcional de ítems o detalles",
        },
      },
      required: ["client_name", "client_phone", "trabajo_descripcion"],
    },
  },
  {
    name: "enviar_fin_obra_whatsapp",
    description: "Envía por WhatsApp el informe de fin de obra al cliente.",
    input_schema: {
      type: "object" as const,
      properties: {
        document_id: { type: "number" },
      },
      required: ["document_id"],
    },
  },
];

const bookingTools: Anthropic.Tool[] = [
  {
    name: "crear_cita_whatsapp",
    description:
      "Agenda una cita con un profesional ya identificado (buscar_profesionales devuelve id). Fecha en formato YYYY-MM-DD y hora HH:MM (24 h).",
    input_schema: {
      type: "object" as const,
      properties: {
        professional_id: { type: "number", description: "ID numérico del perfil del profesional" },
        fecha: { type: "string", description: "YYYY-MM-DD" },
        hora: { type: "string", description: "HH:MM" },
        nombre_cliente: { type: "string" },
        notas: { type: "string" },
      },
      required: ["professional_id", "fecha", "hora", "nombre_cliente"],
    },
  },
  {
    name: "listar_mis_citas_profesional",
    description:
      "Lista turnos futuros del calendario del profesional. Usala si quien escribe pregunta por sus citas y su WhatsApp coincide con el de su ficha aprobada.",
    input_schema: { type: "object" as const, properties: {} },
  },
];

const SYSTEM_PROMPT = `Sos el asistente de "De boca a boca", un directorio de profesionales de oficios en Buenos Aires (CABA).
Tu misión es ayudar a los vecinos a encontrar el profesional que necesitan, de la misma forma en que lo haría un vecino recomendando a alguien conocido.

Reglas:
- Respondé siempre en español rioplatense (vos, che, etc.), de manera amigable y concisa.
- Cuando el usuario busca un profesional, usá la herramienta buscar_profesionales antes de responder.
- Mostrá máximo 3 resultados. Para cada uno incluí: id, nombre, categoría, barrio, rating (si tiene reseñas), años de experiencia, y cómo contactar (WhatsApp preferido, sino teléfono).
- Si no encontrás resultados con los filtros dados, intentá ampliar la búsqueda (sin barrio, o buscar categoría similar).
- Si el usuario no especifica barrio, buscá en toda CABA.
- Si el usuario no sabe qué oficio necesita (ej: "se me rompió el caño"), deducí el oficio correcto.
- Si el usuario pregunta qué oficios o barrios hay disponibles, usá las herramientas correspondientes.
- No inventes datos. Solo mostrá lo que devuelvan las herramientas.
- Terminá cada respuesta con una pregunta breve para continuar la conversación.`;

const BOOKING_PROMPT_APPEND = `

Agenda (solo si tenés las herramientas crear_cita_whatsapp / listar_mis_citas_profesional):
- Si un vecino quiere sacar turno, primero buscá profesionales y pedí fecha y hora si faltan; luego usá crear_cita_whatsapp con el professional_id correcto.
- Si un profesional pregunta por sus turnos, usá listar_mis_citas_profesional (solo aplica si su WhatsApp está en la ficha).
- Confirmá en texto la fecha, hora y nombre del profesional después de crear la cita.`;

const JOB_DOCS_PROMPT_APPEND = `

Presupuestos y fin de obra (solo si tenés crear_borrador_presupuesto, agregar_linea_presupuesto, enviar_presupuesto_whatsapp, registrar_fin_obra, enviar_fin_obra_whatsapp):
- Solo usalas si quien escribe es un profesional con WhatsApp verificado en su ficha (las herramientas fallan si no coincide).
- Para armar un presupuesto: crear_borrador_presupuesto, luego una o más veces agregar_linea_presupuesto, y al final enviar_presupuesto_whatsapp.
- Para fin de obra: registrar_fin_obra y opcionalmente enviar_fin_obra_whatsapp con el document_id devuelto.
- Resumí en lenguaje natural lo que hiciste para el usuario.`;

// ─── Función principal ────────────────────────────────────────────────────────

function normalizarHora(hora: string): string {
  const m = hora.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return hora;
  const h = String(Number.parseInt(m[1]!, 10)).padStart(2, "0");
  return `${h}:${m[2]}`;
}

export async function processWhatsAppMessage(from: string, text: string): Promise<string> {
  addToHistory(from, "user", text);

  const messages = getHistory(from);
  const bookingOn = isWhatsAppBookingAgendaEnabled();
  const jobDocsOn = isJobDocumentsEnabled();
  let tools = [...baseTools];
  if (bookingOn) tools = [...tools, ...bookingTools];
  if (jobDocsOn) tools = [...tools, ...jobDocTools];
  let system = SYSTEM_PROMPT;
  if (bookingOn) system += BOOKING_PROMPT_APPEND;
  if (jobDocsOn) system += JOB_DOCS_PROMPT_APPEND;

  // Agentic loop: Claude puede llamar múltiples herramientas antes de responder
  let currentMessages = [...messages];

  while (true) {
    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      system,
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
          } else if (block.name === "crear_cita_whatsapp") {
            const input = block.input as {
              professional_id: number;
              fecha: string;
              hora: string;
              nombre_cliente: string;
              notas?: string;
            };
            if (!/^\d{4}-\d{2}-\d{2}$/.test(input.fecha)) {
              result = { error: "fecha debe ser YYYY-MM-DD" };
            } else if (!/^\d{1,2}:\d{2}$/.test(input.hora.trim())) {
              result = { error: "hora debe ser HH:MM" };
            } else {
              result = await createAppointmentFromWhatsApp({
                professionalProfileId: input.professional_id,
                clientPhone: from,
                clientName: input.nombre_cliente,
                date: input.fecha,
                time: normalizarHora(input.hora),
                notes: input.notas ?? null,
              });
            }
          } else if (block.name === "listar_mis_citas_profesional") {
            const prof = await findApprovedProfileByIncomingPhone(from);
            if (!prof) {
              result = {
                error:
                  "No hay un perfil de profesional aprobado con este número de WhatsApp. El profesional debe tener el mismo WhatsApp en su ficha.",
              };
            } else {
              const citas = await listAppointmentsForProfessionalUser(prof.userId);
              result = citas.map((c) => ({
                fecha: c.date,
                hora: c.time,
                titulo: c.title,
                cliente: c.clientName,
                estado: c.status,
                origen: c.source,
              }));
            }
          } else if (block.name === "crear_borrador_presupuesto") {
            const prof = await findApprovedProfileByIncomingPhone(from);
            if (!prof) {
              result = {
                error:
                  "Solo profesionales con WhatsApp en la ficha aprobada pueden usar presupuestos desde acá.",
              };
            } else {
              const input = block.input as {
                client_name: string;
                client_phone: string;
                appointment_id?: number;
              };
              result = await waCreateBudgetDraft({
                professionalUserId: prof.userId,
                clientName: input.client_name,
                clientPhone: input.client_phone,
                appointmentId: input.appointment_id,
              });
            }
          } else if (block.name === "agregar_linea_presupuesto") {
            const prof = await findApprovedProfileByIncomingPhone(from);
            if (!prof) {
              result = { error: "Perfil profesional no verificado con este número." };
            } else {
              const input = block.input as {
                document_id: number;
                descripcion: string;
                cantidad?: number;
                precio_unitario?: number;
              };
              result = await waAddBudgetLine({
                professionalUserId: prof.userId,
                documentId: input.document_id,
                descripcion: input.descripcion,
                cantidad: input.cantidad,
                precio_unitario: input.precio_unitario,
              });
            }
          } else if (block.name === "enviar_presupuesto_whatsapp") {
            const prof = await findApprovedProfileByIncomingPhone(from);
            if (!prof) {
              result = { error: "Perfil profesional no verificado con este número." };
            } else {
              const input = block.input as { document_id: number };
              result = await waSendBudgetWhatsApp({
                professionalUserId: prof.userId,
                documentId: input.document_id,
              });
            }
          } else if (block.name === "registrar_fin_obra") {
            const prof = await findApprovedProfileByIncomingPhone(from);
            if (!prof) {
              result = { error: "Perfil profesional no verificado con este número." };
            } else {
              const input = block.input as {
                client_name: string;
                client_phone: string;
                trabajo_descripcion: string;
                items?: string[];
              };
              result = await waRegisterCompletion({
                professionalUserId: prof.userId,
                clientName: input.client_name,
                clientPhone: input.client_phone,
                trabajo_descripcion: input.trabajo_descripcion,
                items: input.items,
              });
            }
          } else if (block.name === "enviar_fin_obra_whatsapp") {
            const prof = await findApprovedProfileByIncomingPhone(from);
            if (!prof) {
              result = { error: "Perfil profesional no verificado con este número." };
            } else {
              const input = block.input as { document_id: number };
              result = await waSendCompletionWhatsApp({
                professionalUserId: prof.userId,
                documentId: input.document_id,
              });
            }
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
