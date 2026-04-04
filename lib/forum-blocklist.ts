/**
 * Lista curada de términos no permitidos en el foro (insultos graves, slurs, odio).
 * Ampliar con cuidado: falsos positivos y contexto regional.
 * Cada entrada es una palabra o frase corta; la política normaliza y compara por token o frase.
 */

/** Palabras sueltas (se comparan token a token tras normalizar). */
export const FORUM_BLOCKED_WORDS: readonly string[] = [
  "puta",
  "puto",
  "putas",
  "putos",
  "hijaputa",
  "hijoputa",
  "hdp",
  "conchudo",
  "conchuda",
  "conchudos",
  "conchudas",
  "culiao",
  "culiado",
  "culiada",
  "mamerto",
  "mamerta",
  "mamertos",
  "mamertas",
  "pelotudo",
  "pelotuda",
  "pelotudos",
  "pelotudas",
  "forro",
  "forra",
  "forros",
  "forras",
  "chupapijas",
  "mamahuevo",
  "mamaguevo",
  "mierda",
  "mierdas",
  "basura",
  "basuras",
  /** Slur xenófobo frecuente (no confundir con gentilicios neutros en otros contextos). */
  "sudaca",
  "sudacas",
  "sudaka",
  "sudakas",
  "pedofilo",
  "pedofilia",
  "pedófilo",
  "pedofilos",
  "nazi",
  "nazis",
  "hitler",
  "genocidio",
];

/**
 * Frases de varias palabras: se buscan como subcadena entre espacios en texto ya normalizado.
 */
export const FORUM_BLOCKED_PHRASES: readonly string[] = [
  "hijo de puta",
  "hija de puta",
  "hijos de puta",
  "hijas de puta",
  "anda a cagar",
  "andate a cagar",
  "vete a la mierda",
  "vete a la puta",
  "chupame el pito",
  "chupame la pija",
  "matate",
  "matate vos",
  "te voy a matar",
  "te mato",
];
