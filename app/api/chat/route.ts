/**
 * Asistente de chat: el mensaje del usuario se envía a Claude (Haiku) con tools.
 * Cuando el modelo invoca `buscar_profesionales`, los argumentos del tool son el
 * "intent" de búsqueda; el servidor los convierte en {@link BuscarSearchParams}
 * (resolviendo slugs o nombres) y ejecuta {@link queryBuscarResults} — misma lógica que /buscar.
 */
import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages";
import { db } from "@/db";
import { oficioCategories, neighborhoods } from "@/db/schema";
import { asc, eq, like } from "drizzle-orm";
import { queryBuscarResults } from "@/lib/buscar-query";
import type { BuscarSearchParams } from "@/lib/buscar-params";
import { buscarParamsRecord } from "@/lib/buscar-params";
import { buildBuscarHref } from "@/lib/buscar-url";
import {
  CHAT_POST_LIMIT,
  checkRateLimit,
  getClientIp,
  rateLimitResponse,
} from "@/lib/rate-limit";

export type ProfileResult = {
  id: number;
  userName: string | null;
  categoryName: string | null;
  categoryIcon: string | null;
  neighborhoodName: string | null;
  avgRating: number | null;
  reviewCount: number | null;
  bio: string | null;
};

/** Argumentos del tool `buscar_profesionales` (JSON del LLM). Preferir *_slug si coinciden con el catálogo del system prompt. */
export type ToolBuscarInput = {
  categoria?: string;
  barrio?: string;
  /** Slug de categoría en DB (ej. plomeria). Tiene prioridad sobre `categoria`. */
  categoria_slug?: string;
  /** Slug de barrio en DB (ej. palermo). Tiene prioridad sobre `barrio`. */
  barrio_slug?: string;
  query?: string;
  ordenar_por?: "rating" | "reviews";
};

function compactBuscarParamsForResponse(p: BuscarSearchParams): Record<string, string> | null {
  const r = buscarParamsRecord(p);
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(r)) {
    if (v !== undefined && v !== "") out[k] = v;
  }
  return Object.keys(out).length > 0 ? out : null;
}

async function resolveToolArgsToBuscarParams(args: ToolBuscarInput): Promise<BuscarSearchParams> {
  const params: BuscarSearchParams = {};
  if (args.query?.trim()) params.q = args.query.trim();
  if (args.ordenar_por === "reviews") params.sort = "reviews";

  const slugCat = args.categoria_slug?.trim();
  if (slugCat) {
    const cat = await db.query.oficioCategories.findFirst({
      where: eq(oficioCategories.slug, slugCat),
    });
    if (cat) params.categorias = cat.slug;
  }
  if (!params.categorias && args.categoria?.trim()) {
    const cat = await db.query.oficioCategories.findFirst({
      where: like(oficioCategories.name, `%${args.categoria}%`),
    });
    if (cat) params.categorias = cat.slug;
  }

  const slugNb = args.barrio_slug?.trim();
  if (slugNb) {
    const nb = await db.query.neighborhoods.findFirst({
      where: eq(neighborhoods.slug, slugNb),
    });
    if (nb) params.barrios = nb.slug;
  }
  if (!params.barrios && args.barrio?.trim()) {
    const nb = await db.query.neighborhoods.findFirst({
      where: like(neighborhoods.name, `%${args.barrio}%`),
    });
    if (nb) params.barrios = nb.slug;
  }

  return params;
}

function rowToProfileResult(
  row: Awaited<ReturnType<typeof queryBuscarResults>>[number],
): ProfileResult {
  return {
    id: row.id,
    userName: row.userName,
    categoryName: row.categoryName,
    categoryIcon: row.categoryIcon,
    neighborhoodName: row.neighborhoodName,
    avgRating: row.avgRating,
    reviewCount: row.reviewCount,
    bio: row.bio,
  };
}

async function buscarProfesionales(args: ToolBuscarInput): Promise<{
  profiles: ProfileResult[];
  paramsForHref: BuscarSearchParams;
}> {
  const params = await resolveToolArgsToBuscarParams(args);
  let rows = await queryBuscarResults(params);
  let paramsForHref: BuscarSearchParams = params;

  if (rows.length === 0 && args.query?.trim()) {
    const qOnly: BuscarSearchParams = { q: args.query.trim() };
    if (args.ordenar_por === "reviews") qOnly.sort = "reviews";
    rows = await queryBuscarResults(qOnly);
    paramsForHref = qOnly;
  }

  const profiles = rows.slice(0, 6).map(rowToProfileResult);
  return { profiles, paramsForHref };
}

async function listarCategorias() {
  return db.select({ name: oficioCategories.name, icon: oficioCategories.icon }).from(oficioCategories);
}

async function listarBarrios() {
  return db.select({ name: neighborhoods.name }).from(neighborhoods).orderBy(asc(neighborhoods.name));
}

/** Bloque añadido al system prompt: slugs reales para que el modelo use categoria_slug / barrio_slug. */
async function buildSlugCatalogBlock(): Promise<string> {
  const cats = await db
    .select({ slug: oficioCategories.slug, name: oficioCategories.name })
    .from(oficioCategories)
    .orderBy(asc(oficioCategories.name));
  const nbs = await db
    .select({ slug: neighborhoods.slug, name: neighborhoods.name })
    .from(neighborhoods)
    .orderBy(asc(neighborhoods.name));
  const catCsv = cats.map((c) => `${c.slug} (${c.name})`).join(", ");
  const nbCsv = nbs.map((n) => `${n.slug} (${n.name})`).join(", ");
  return `

Catálogo de slugs (usá categoria_slug y barrio_slug en buscar_profesionales cuando puedas; coinciden con /buscar):
- Categorías: ${catCsv}
- Barrios: ${nbCsv}`;
}

const tools: Anthropic.Tool[] = [
  {
    name: "buscar_profesionales",
    description:
      "Busca profesionales de oficios en la base de datos. Podés filtrar por categoría, barrio, texto libre y orden. Preferí categoria_slug y barrio_slug del catálogo del system prompt cuando sepas el slug exacto.",
    input_schema: {
      type: "object" as const,
      properties: {
        categoria_slug: {
          type: "string",
          description: "Slug de categoría en la plataforma (ej. plomeria). Preferible a categoria si lo conocés.",
        },
        barrio_slug: {
          type: "string",
          description: "Slug de barrio (ej. palermo). Preferible a barrio si lo conocés.",
        },
        categoria: {
          type: "string",
          description: "Nombre de oficio aproximado si no tenés slug, ej: 'Plomería', 'Electricidad'. Opcional.",
        },
        barrio: {
          type: "string",
          description: "Nombre de barrio aproximado si no tenés slug, ej: 'Palermo'. Opcional.",
        },
        query: {
          type: "string",
          description: "Texto libre para buscar en nombre o descripción. Opcional.",
        },
        ordenar_por: {
          type: "string",
          enum: ["rating", "reviews"],
          description: "Cómo ordenar: 'rating' = mejor puntaje primero (default), 'reviews' = más reseñas primero.",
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

const SYSTEM_PROMPT_BASE = `Sos el asistente de búsqueda de "De boca a boca", un directorio de profesionales de oficios en Buenos Aires (CABA).
Tu misión es ayudar a los vecinos a encontrar el profesional que necesitan, con el mismo criterio con el que un vecino recomendaría a alguien de confianza.

Reglas:
- Respondé siempre en español rioplatense (vos, che, etc.), de manera amigable y directa.
- Cuando el usuario busca un profesional, usá la herramienta buscar_profesionales antes de responder. Siempre.
- Podés mostrar hasta 6 resultados. Para cada uno incluí: nombre, categoría, barrio, y rating (si tiene reseñas).
- Si el usuario pide ordenar por reseñas o por puntaje, usá el parámetro ordenar_por.
- Si no encontrás resultados con los filtros dados, intentá ampliar la búsqueda (sin barrio, o con categoría más general).
- Si el usuario no especifica barrio, buscá en toda CABA.
- Si el usuario no sabe qué oficio necesita (ej: "se me rompió el caño"), deducí el oficio correcto.
- Si el usuario pregunta qué oficios o barrios hay disponibles, usá las herramientas correspondientes.
- No inventes datos. Solo mostrá lo que devuelvan las herramientas.
- Sé conciso. El usuario está viendo las cards de los profesionales, no necesitás repetir toda la información.`;

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY no configurada en el servidor" },
      { status: 500 }
    );
  }

  const ip = getClientIp(req);
  const rl = await checkRateLimit(`chat:${ip}`, CHAT_POST_LIMIT.max, CHAT_POST_LIMIT.windowMs);
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const body = await req.json();
  const { message, messages: prevMessages = [] } = body as {
    message: string;
    messages: MessageParam[];
  };

  if (!message?.trim()) {
    return NextResponse.json({ error: "Mensaje vacío" }, { status: 400 });
  }

  const systemPrompt = SYSTEM_PROMPT_BASE + (await buildSlugCatalogBlock());

  const currentMessages: MessageParam[] = [
    ...prevMessages,
    { role: "user", content: message },
  ];

  let foundProfiles: ProfileResult[] = [];
  let lastBuscarParamsForHref: BuscarSearchParams | null = null;

  while (true) {
    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      system: systemPrompt,
      tools,
      messages: currentMessages,
    });

    if (response.stop_reason === "end_turn") {
      const textBlock = response.content.find((b) => b.type === "text");
      const reply = textBlock ? textBlock.text : "Perdoná, no pude procesar tu consulta.";

      const updatedMessages: MessageParam[] = [
        ...currentMessages,
        { role: "assistant", content: reply },
      ];

      const buscarHref =
        lastBuscarParamsForHref != null
          ? buildBuscarHref(buscarParamsRecord(lastBuscarParamsForHref), {})
          : null;

      const resolvedSearch =
        lastBuscarParamsForHref != null ? compactBuscarParamsForResponse(lastBuscarParamsForHref) : null;

      return NextResponse.json({
        response: reply,
        profiles: foundProfiles.length > 0 ? foundProfiles : null,
        messages: updatedMessages,
        buscarHref,
        resolvedSearch,
      });
    }

    if (response.stop_reason === "tool_use") {
      const assistantMessage: MessageParam = { role: "assistant", content: response.content };
      currentMessages.push(assistantMessage);

      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const block of response.content) {
        if (block.type !== "tool_use") continue;

        let result: unknown;

        try {
          if (block.name === "buscar_profesionales") {
            const { profiles, paramsForHref } = await buscarProfesionales(
              block.input as ToolBuscarInput,
            );
            foundProfiles = profiles;
            lastBuscarParamsForHref = paramsForHref;
            result = profiles;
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
      break;
    }
  }

  return NextResponse.json(
    { error: "Error al procesar la consulta" },
    { status: 500 }
  );
}
