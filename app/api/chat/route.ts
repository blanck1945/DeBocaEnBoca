import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import type { MessageParam } from "@anthropic-ai/sdk/resources/messages";
import { db } from "@/db";
import { oficioProfiles, oficioCategories, neighborhoods, user } from "@/db/schema";
import { eq, and, like, or, desc } from "drizzle-orm";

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

async function buscarProfesionales(args: {
  categoria?: string;
  barrio?: string;
  query?: string;
  ordenar_por?: "rating" | "reviews";
}): Promise<ProfileResult[]> {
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

  const orderBy = args.ordenar_por === "reviews"
    ? desc(oficioProfiles.reviewCount)
    : desc(oficioProfiles.avgRating);

  let results = await db
    .select({
      id: oficioProfiles.id,
      bio: oficioProfiles.bio,
      avgRating: oficioProfiles.avgRating,
      reviewCount: oficioProfiles.reviewCount,
      userName: user.name,
      categoryName: oficioCategories.name,
      categoryIcon: oficioCategories.icon,
      neighborhoodName: neighborhoods.name,
    })
    .from(oficioProfiles)
    .leftJoin(user, eq(oficioProfiles.userId, user.id))
    .leftJoin(oficioCategories, eq(oficioProfiles.categoryId, oficioCategories.id))
    .leftJoin(neighborhoods, eq(oficioProfiles.neighborhoodId, neighborhoods.id))
    .where(and(...conditions))
    .orderBy(orderBy)
    .limit(6);

  if (args.query && results.length === 0) {
    results = await db
      .select({
        id: oficioProfiles.id,
        bio: oficioProfiles.bio,
        avgRating: oficioProfiles.avgRating,
        reviewCount: oficioProfiles.reviewCount,
        userName: user.name,
        categoryName: oficioCategories.name,
        categoryIcon: oficioCategories.icon,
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
      .orderBy(orderBy)
      .limit(6);
  }

  return results;
}

async function listarCategorias() {
  return db.select({ name: oficioCategories.name, icon: oficioCategories.icon }).from(oficioCategories);
}

async function listarBarrios() {
  return db.select({ name: neighborhoods.name }).from(neighborhoods).orderBy(neighborhoods.name);
}

const tools: Anthropic.Tool[] = [
  {
    name: "buscar_profesionales",
    description: "Busca profesionales de oficios en la base de datos. Podés filtrar por categoría, barrio de CABA, texto libre, y ordenar los resultados.",
    input_schema: {
      type: "object" as const,
      properties: {
        categoria: {
          type: "string",
          description: "Tipo de oficio, ej: 'Plomería', 'Electricidad', 'Pintura'. Opcional.",
        },
        barrio: {
          type: "string",
          description: "Barrio de CABA, ej: 'Palermo', 'Belgrano', 'Caballito'. Opcional.",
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

const SYSTEM_PROMPT = `Sos el asistente de búsqueda de "De Boca en Boca", un directorio de profesionales de oficios en Buenos Aires (CABA).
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

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY no configurada en el servidor" },
      { status: 500 }
    );
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const body = await req.json();
  const { message, messages: prevMessages = [] } = body as {
    message: string;
    messages: MessageParam[];
  };

  if (!message?.trim()) {
    return NextResponse.json({ error: "Mensaje vacío" }, { status: 400 });
  }

  const currentMessages: MessageParam[] = [
    ...prevMessages,
    { role: "user", content: message },
  ];

  let foundProfiles: ProfileResult[] = [];

  while (true) {
    const response = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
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

      return NextResponse.json({
        response: reply,
        profiles: foundProfiles.length > 0 ? foundProfiles : null,
        messages: updatedMessages,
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
            const profiles = await buscarProfesionales(
              block.input as { categoria?: string; barrio?: string; query?: string; ordenar_por?: "rating" | "reviews" }
            );
            foundProfiles = profiles;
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
