/**
 * seed-demo.ts
 * Crea 20 profesionales de demostración con reseñas realistas.
 * Correr: npm run db:seed-demo
 */
import "dotenv/config";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { eq } from "drizzle-orm";
import { user, account, oficioProfiles, reviews, oficioCategories, neighborhoods, forumPosts } from "./schema";

const sqlite = new Database(process.env.DB_PATH ?? "jojolan.db");
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite);

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function getCatId(slug: string): Promise<number> {
  const [row] = await db.select({ id: oficioCategories.id }).from(oficioCategories).where(eq(oficioCategories.slug, slug));
  if (!row) throw new Error(`Categoría no encontrada: ${slug}. Corré npm run db:seed primero.`);
  return row.id;
}

async function getNbId(slug: string): Promise<number> {
  const [row] = await db.select({ id: neighborhoods.id }).from(neighborhoods).where(eq(neighborhoods.slug, slug));
  if (!row) throw new Error(`Barrio no encontrado: ${slug}. Corré npm run db:seed primero.`);
  return row.id;
}

// ─── Pool de vecinos que dejan reseñas ───────────────────────────────────────

const REVIEWERS = [
  { id: "demo-rev-01", name: "Ana García",      email: "ana.garcia.demo@bocaaboca.com" },
  { id: "demo-rev-02", name: "Martín Suárez",   email: "martin.suarez.demo@bocaaboca.com" },
  { id: "demo-rev-03", name: "Laura Gómez",     email: "laura.gomez.demo@bocaaboca.com" },
  { id: "demo-rev-04", name: "Facundo López",   email: "facundo.lopez.demo@bocaaboca.com" },
  { id: "demo-rev-05", name: "Verónica Ruiz",   email: "veronica.ruiz.demo@bocaaboca.com" },
  { id: "demo-rev-06", name: "Diego Martínez",  email: "diego.martinez.demo@bocaaboca.com" },
  { id: "demo-rev-07", name: "Claudia Méndez",  email: "claudia.mendez.demo@bocaaboca.com" },
  { id: "demo-rev-08", name: "Rodrigo Blanco",  email: "rodrigo.blanco.demo@bocaaboca.com" },
  { id: "demo-rev-09", name: "Sabrina Torres",  email: "sabrina.torres.demo@bocaaboca.com" },
  { id: "demo-rev-10", name: "Nicolás Herrera", email: "nicolas.herrera.demo@bocaaboca.com" },
];

// ─── Datos de los profesionales ──────────────────────────────────────────────

type ProfData = {
  id: string;
  name: string;
  email: string;
  profiles: {
    catSlug: string;
    nbSlug: string;
    bio: string;
    phone: string;
    whatsapp: string;
    instagram?: string;
    yearsExperience: number;
    localidad: string;
    provincia: "caba";
    reviewsData: {
      authorIdx: number;
      rating: number;
      comment: string;
      jobDescription: string;
      timeTaken: string;
      scorePuntualidad?: number;
      scoreCalidad?: number;
      scoreLimpieza?: number;
    }[];
  }[];
};

const PROFESSIONALS: ProfData[] = [
  // 1 – Ramón Sandéz – Plomería – Palermo
  {
    id: "demo-prof-01", name: "Ramón Sandéz", email: "ramon.sandez.demo@bocaaboca.com",
    profiles: [{
      catSlug: "plomeria", nbSlug: "palermo",
      bio: "Plomero matriculado con 15 años en CABA. Especializado en destapes, instalaciones sanitarias completas y reparaciones urgentes. Trabajo con garantía escrita.",
      phone: "011 4782-3310", whatsapp: "+5491145678901", instagram: "@ramon.plomero",
      yearsExperience: 15, localidad: "Palermo", provincia: "caba",
      reviewsData: [
        { authorIdx: 0, rating: 5, comment: "Llegó puntual y resolvió el destape en 40 minutos. Muy prolijito.", jobDescription: "Destape de cañería de cocina obstruida", timeTaken: "Menos de 1 hora", scorePuntualidad: 5, scoreCalidad: 5, scoreLimpieza: 5 },
        { authorIdx: 1, rating: 2, comment: "Cobró caro por un trabajo que tuvo que volver a hacer al día siguiente. Decepcionante.", jobDescription: "Reparación de pérdida en caño de agua fría bajo mesada", timeTaken: "1-2 horas", scorePuntualidad: 3, scoreCalidad: 2 },
        { authorIdx: 2, rating: 5, comment: "Instaló el termotanque nuevo sin ningún problema. Muy recomendable.", jobDescription: "Instalación de termotanque 80 litros", timeTaken: "Medio día" },
      ],
    }],
  },

  // 2 – Miguel Torres – Electricidad – Belgrano
  {
    id: "demo-prof-02", name: "Miguel Torres", email: "miguel.torres.demo@bocaaboca.com",
    profiles: [{
      catSlug: "electricidad", nbSlug: "belgrano",
      bio: "Electricista matriculado, 8 años de experiencia. Instalaciones domiciliarias, tableros, luces y aires acondicionados. Trabajo en blanco con comprobante.",
      phone: "011 4788-0022", whatsapp: "+5491166789012",
      yearsExperience: 8, localidad: "Belgrano", provincia: "caba",
      reviewsData: [
        { authorIdx: 3, rating: 5, comment: "Instaló el tablero nuevo en tiempo récord. Muy ordenado.", jobDescription: "Cambio de tablero eléctrico completo", timeTaken: "1 día", scorePuntualidad: 5, scoreCalidad: 5 },
        { authorIdx: 4, rating: 3, comment: "El trabajo quedó bien pero tardó el doble de lo acordado y tuvo que volver al día siguiente a terminar.", jobDescription: "Colocación de luces LED embutidas en living y cocina", timeTaken: "Medio día", scoreLimpieza: 4 },
        { authorIdx: 5, rating: 5, comment: "Resolvió un cortocircuito difícil de detectar. Muy profesional.", jobDescription: "Diagnóstico y reparación de cortocircuito en circuito de tomacorrientes", timeTaken: "1-2 horas" },
      ],
    }],
  },

  // 3 – Graciela Fernández – Personal doméstico – Caballito
  {
    id: "demo-prof-03", name: "Graciela Fernández", email: "graciela.fernandez.demo@bocaaboca.com",
    profiles: [{
      catSlug: "personal-domestico", nbSlug: "caballito",
      bio: "5 años de experiencia en limpieza profunda, mantenimiento del hogar y cuidado de plantas. Disponible de lunes a viernes. Referencias disponibles.",
      phone: "011 4903-5571", whatsapp: "+5491155678901",
      yearsExperience: 5, localidad: "Caballito", provincia: "caba",
      reviewsData: [
        { authorIdx: 6, rating: 5, comment: "Dejó el departamento impecable. Muy responsable y puntual.", jobDescription: "Limpieza profunda de departamento de 3 ambientes", timeTaken: "Medio día", scorePuntualidad: 5, scoreLimpieza: 5 },
        { authorIdx: 7, rating: 5, comment: "Excelente. Ya la contraté fija.", jobDescription: "Limpieza semanal + cuidado de plantas en terraza", timeTaken: "Medio día" },
      ],
    }],
  },

  // 4 – Jorge Bustos – Albañilería + Pintura – Villa Crespo
  {
    id: "demo-prof-04", name: "Jorge Bustos", email: "jorge.bustos.demo@bocaaboca.com",
    profiles: [
      {
        catSlug: "albanileria", nbSlug: "villa-crespo",
        bio: "Albañil con 20 años de oficio. Refacciones completas, contrapisos, revoques, colocación de pisos y azulejos. Presupuesto sin cargo.",
        phone: "011 4855-6630", whatsapp: "+5491144789012", instagram: "@bustos.obras",
        yearsExperience: 20, localidad: "Villa Crespo", provincia: "caba",
        reviewsData: [
          { authorIdx: 8, rating: 5, comment: "Refaccionó el baño completo. Trabajo impecable, terminaciones perfectas.", jobDescription: "Refacción completa de baño: revestimientos, piso, mesada", timeTaken: "Más de una semana", scorePuntualidad: 4, scoreCalidad: 5, scoreLimpieza: 5 },
          { authorIdx: 9, rating: 1, comment: "Pésima experiencia. Dejó el trabajo a medias, no respondió más los mensajes y tuve que contratar a otro para terminar. No lo recomiendo.", jobDescription: "Impermeabilización y colocación de piso en terraza", timeTaken: "2-3 días" },
        ],
      },
      {
        catSlug: "pintura", nbSlug: "villa-crespo",
        bio: "También hago pintura interior y exterior. Latex, esmalte, enduído. Trabajo prolijo y sin olor persistente.",
        phone: "011 4855-6630", whatsapp: "+5491144789012",
        yearsExperience: 20, localidad: "Villa Crespo", provincia: "caba",
        reviewsData: [
          { authorIdx: 0, rating: 5, comment: "Pintó el departamento entero en 2 días. Excelente terminación.", jobDescription: "Pintura completa de departamento 3 ambientes (latex blanco)", timeTaken: "2-3 días", scoreCalidad: 5, scoreLimpieza: 4 },
        ],
      },
    ],
  },

  // 5 – Sebastián Quiroga – Gasista – Recoleta
  {
    id: "demo-prof-05", name: "Sebastián Quiroga", email: "sebastian.quiroga.demo@bocaaboca.com",
    profiles: [{
      catSlug: "gasista", nbSlug: "recoleta",
      bio: "Gasista matriculado MG-1234. 12 años de experiencia. Instalaciones de gas natural y GNC, service de calefones y calderas, detección de pérdidas.",
      phone: "011 4806-2211", whatsapp: "+5491133456789", instagram: "@quiroga.gas",
      yearsExperience: 12, localidad: "Recoleta", provincia: "caba",
      reviewsData: [
        { authorIdx: 1, rating: 5, comment: "Detectó una pérdida de gas que no sabíamos que teníamos. Gracias!", jobDescription: "Detección y reparación de pérdida de gas en instalación interior", timeTaken: "1-2 horas", scorePuntualidad: 5, scoreCalidad: 5 },
        { authorIdx: 2, rating: 5, comment: "Service del calefón perfecto. Ahora calienta mucho mejor.", jobDescription: "Service completo de calefón Orbis 12 litros", timeTaken: "1-2 horas" },
        { authorIdx: 3, rating: 4, comment: "Buen trabajo en la instalación de la cocina nueva.", jobDescription: "Instalación de cocina nueva con horno y conexión a gas", timeTaken: "Medio día" },
      ],
    }],
  },

  // 6 – Lucía Herrera – Jardinería – Núñez
  {
    id: "demo-prof-06", name: "Lucía Herrera", email: "lucia.herrera.demo@bocaaboca.com",
    profiles: [{
      catSlug: "jardineria", nbSlug: "nunez",
      bio: "Diseñadora y paisajista. 3 años transformando terrazas, balcones y jardines porteños. Especialista en plantas resistentes al clima de Buenos Aires.",
      phone: "011 4702-8843", whatsapp: "+5491122345678", instagram: "@lucia.verde",
      yearsExperience: 3, localidad: "Núñez", provincia: "caba",
      reviewsData: [
        { authorIdx: 4, rating: 5, comment: "Transformó nuestra terraza abandonada en un oasis. Increíble.", jobDescription: "Diseño y plantación de terraza de 20m2 con aromáticas y florales", timeTaken: "1 día", scorePuntualidad: 5, scoreCalidad: 5, scoreLimpieza: 5 },
        { authorIdx: 5, rating: 5, comment: "El balcón quedó hermoso. Sabe mucho de plantas.", jobDescription: "Armado de jardín vertical en balcón de 4m2", timeTaken: "Medio día" },
      ],
    }],
  },

  // 7 – Héctor Villalba – Cerrajería – San Telmo
  {
    id: "demo-prof-07", name: "Héctor Villalba", email: "hector.villalba.demo@bocaaboca.com",
    profiles: [{
      catSlug: "cerrajeria", nbSlug: "san-telmo",
      bio: "Cerrajero 25 años en el oficio. Apertura de urgencia las 24hs, cambio de cerraduras, copiado de llaves, instalación de cajas fuertes y cerraduras de seguridad.",
      phone: "011 4361-7790", whatsapp: "+5491111234567",
      yearsExperience: 25, localidad: "San Telmo", provincia: "caba",
      reviewsData: [
        { authorIdx: 6, rating: 5, comment: "Se quedé sin llaves a las 11 de la noche, en 20 minutos ya estaba. Un capo.", jobDescription: "Apertura de puerta de entrada sin llaves", timeTaken: "Menos de 1 hora", scorePuntualidad: 5 },
        { authorIdx: 7, rating: 5, comment: "Cambió toda la cerradura del departamento. Muy profesional.", jobDescription: "Cambio de cerradura doble paleta y copia de 4 llaves", timeTaken: "Menos de 1 hora", scoreCalidad: 5 },
        { authorIdx: 8, rating: 4, comment: "Buen trabajo, rápido y precio justo.", jobDescription: "Apertura y cambio de cerradura de caja fuerte", timeTaken: "1-2 horas" },
      ],
    }],
  },

  // 8 – Marta Espinosa – Pintura – Almagro
  {
    id: "demo-prof-08", name: "Marta Espinosa", email: "marta.espinosa.demo@bocaaboca.com",
    profiles: [{
      catSlug: "pintura", nbSlug: "almagro",
      bio: "7 años pintando hogares en CABA. Especializada en enduído fino, texturas y murales decorativos. Trabajo prolijo y sin manchas en pisos ni muebles.",
      phone: "011 4862-0045", whatsapp: "+5491199876543", instagram: "@marta.pinceles",
      yearsExperience: 7, localidad: "Almagro", provincia: "caba",
      reviewsData: [
        { authorIdx: 9, rating: 5, comment: "Pintó la habitación de mi hija con una textura preciosa. Artista.", jobDescription: "Textura decorativa y pintura de habitación infantil", timeTaken: "1 día", scoreCalidad: 5, scoreLimpieza: 5 },
        { authorIdx: 0, rating: 5, comment: "El living quedó como nuevo. Cubrió muy bien las manchas viejas.", jobDescription: "Enduído fino y pintura de living-comedor", timeTaken: "2-3 días" },
      ],
    }],
  },

  // 9 – Pablo Navarro – Carpintería – Boedo
  {
    id: "demo-prof-09", name: "Pablo Navarro", email: "pablo.navarro.demo@bocaaboca.com",
    profiles: [{
      catSlug: "carpinteria", nbSlug: "boedo",
      bio: "Carpintero 10 años. Muebles a medida, reparaciones de puertas y ventanas, cocinas, placares. Trabajo en madera maciza y melamina. Presupuesto sin cargo.",
      phone: "011 4931-2280", whatsapp: "+5491188765432", instagram: "@navarro.madera",
      yearsExperience: 10, localidad: "Boedo", provincia: "caba",
      reviewsData: [
        { authorIdx: 1, rating: 5, comment: "Hizo el placard del dormitorio a medida. Quedó espectacular.", jobDescription: "Placard empotrado a medida con puertas corredizas en melamina blanca", timeTaken: "2-3 días", scorePuntualidad: 4, scoreCalidad: 5 },
        { authorIdx: 2, rating: 4, comment: "Reparó las puertas que chirrían. Ahora cierran perfecto.", jobDescription: "Reparación y ajuste de 3 puertas interiores", timeTaken: "Menos de 1 hora" },
        { authorIdx: 3, rating: 5, comment: "La cocina nueva quedó mejor que en las fotos. Muy recomendable.", jobDescription: "Cocina completa en melamina con alacenas y bajo mesada", timeTaken: "Más de una semana" },
      ],
    }],
  },

  // 10 – Roberto Casas – Mudanzas – Flores
  {
    id: "demo-prof-10", name: "Roberto Casas", email: "roberto.casas.demo@bocaaboca.com",
    profiles: [{
      catSlug: "mudanzas", nbSlug: "flores",
      bio: "Servicio de mudanzas con camión propio. 6 años en el rubro. Embalaje incluido, cuidado especial de objetos frágiles. Presupuesto gratis por WhatsApp.",
      phone: "011 4634-9912", whatsapp: "+5491177654321",
      yearsExperience: 6, localidad: "Flores", provincia: "caba",
      reviewsData: [
        { authorIdx: 4, rating: 5, comment: "Mudanza impecable, todo llegó sin un rasguño. Muy prolijos.", jobDescription: "Mudanza completa de departamento 3 ambientes a otro en Flores", timeTaken: "1 día", scorePuntualidad: 5, scoreCalidad: 5, scoreLimpieza: 4 },
        { authorIdx: 5, rating: 2, comment: "Llegaron tarde, rompieron una lámpara y no se hicieron responsables. El precio tampoco fue el presupuestado.", jobDescription: "Mudanza de monoambiente a Caballito", timeTaken: "Medio día" },
      ],
    }],
  },

  // 11 – Daniel Pereyra – Electricidad – Villa Urquiza
  {
    id: "demo-prof-11", name: "Daniel Pereyra", email: "daniel.pereyra.demo@bocaaboca.com",
    profiles: [{
      catSlug: "electricidad", nbSlug: "villa-urquiza",
      bio: "Electricista con 14 años de experiencia. Instalaciones residenciales y comerciales, tableros trifásicos, alarmas y domótica básica. Matriculado GCBA.",
      phone: "011 4521-3344", whatsapp: "+5491166543210", instagram: "@pereyra.electro",
      yearsExperience: 14, localidad: "Villa Urquiza", provincia: "caba",
      reviewsData: [
        { authorIdx: 6, rating: 5, comment: "Instaló las cámaras y la alarma en el local. Muy profesional.", jobDescription: "Instalación de sistema de alarma y 4 cámaras IP en local comercial", timeTaken: "1 día", scorePuntualidad: 5, scoreCalidad: 5 },
        { authorIdx: 7, rating: 5, comment: "Resolvió el problema del corte de luz en el departamento rapidísimo.", jobDescription: "Diagnóstico y reparación de falla en tablero eléctrico", timeTaken: "1-2 horas" },
      ],
    }],
  },

  // 12 – Silvia Moreno – Personal doméstico – Palermo
  {
    id: "demo-prof-12", name: "Silvia Moreno", email: "silvia.moreno.demo@bocaaboca.com",
    profiles: [{
      catSlug: "personal-domestico", nbSlug: "palermo",
      bio: "Especialista en limpieza de fin de obra, limpieza profunda y mantenimiento semanal. 4 años de experiencia. Traigo todos los productos. Puntual y confiable.",
      phone: "011 4774-2256", whatsapp: "+5491155432109",
      yearsExperience: 4, localidad: "Palermo", provincia: "caba",
      reviewsData: [
        { authorIdx: 8, rating: 5, comment: "Hizo la limpieza de fin de obra y quedó todo impecable.", jobDescription: "Limpieza profunda post-refacción de departamento 2 ambientes", timeTaken: "Medio día", scorePuntualidad: 5, scoreLimpieza: 5 },
        { authorIdx: 9, rating: 5, comment: "La contraté para limpieza semanal y no la cambio.", jobDescription: "Limpieza semanal de casa PH 3 ambientes", timeTaken: "Medio día" },
      ],
    }],
  },

  // 13 – Fernando Acosta – Plomería + Gasista – Balvanera
  {
    id: "demo-prof-13", name: "Fernando Acosta", email: "fernando.acosta.demo@bocaaboca.com",
    profiles: [
      {
        catSlug: "plomeria", nbSlug: "balvanera",
        bio: "18 años de experiencia en plomería. Atiendo urgencias las 24 horas. Destapes, cañerías, termotanques, pérdidas. Presupuesto sin cargo.",
        phone: "011 4953-7780", whatsapp: "+5491144321098", instagram: "@acosta.plomero",
        yearsExperience: 18, localidad: "Balvanera", provincia: "caba",
        reviewsData: [
          { authorIdx: 0, rating: 4, comment: "Me atendió a las 2am por una pérdida grave. Salvavidas.", jobDescription: "Reparación de caño roto con pérdida en cocina (urgencia nocturna)", timeTaken: "1-2 horas", scorePuntualidad: 5 },
          { authorIdx: 1, rating: 5, comment: "Cambió todos los caños del baño. Trabajo impecable.", jobDescription: "Renovación completa de instalación sanitaria en baño", timeTaken: "1 día", scoreCalidad: 5 },
        ],
      },
      {
        catSlug: "gasista", nbSlug: "balvanera",
        bio: "También soy gasista matriculado. Hago instalaciones de gas, service de calefones y calderas. Habilitación municipal al día.",
        phone: "011 4953-7780", whatsapp: "+5491144321098",
        yearsExperience: 18, localidad: "Balvanera", provincia: "caba",
        reviewsData: [
          { authorIdx: 2, rating: 5, comment: "Instaló la caldera nueva. Quedé muy conforme.", jobDescription: "Instalación de caldera Peisa de paso + conexión a red de gas", timeTaken: "Medio día" },
        ],
      },
    ],
  },

  // 14 – Cecilia Paz – Pintura – Saavedra
  {
    id: "demo-prof-14", name: "Cecilia Paz", email: "cecilia.paz.demo@bocaaboca.com",
    profiles: [{
      catSlug: "pintura", nbSlug: "saavedra",
      bio: "Pintora con 9 años de experiencia en CABA. Latex, esmalte, barniz y tratamiento de humedad. Trabajo con dos manos de pintura y enduído donde es necesario.",
      phone: "011 4544-0087", whatsapp: "+5491133210987",
      yearsExperience: 9, localidad: "Saavedra", provincia: "caba",
      reviewsData: [
        { authorIdx: 3, rating: 5, comment: "Pintó toda la casa. Muy prolija, dejó todo limpio.", jobDescription: "Pintura interior completa de casa PH 4 ambientes", timeTaken: "Más de una semana", scorePuntualidad: 5, scoreCalidad: 5, scoreLimpieza: 5 },
        { authorIdx: 4, rating: 3, comment: "El trabajo en el frente quedó aceptable pero le faltó una mano más. Por el precio esperaba algo mejor.", jobDescription: "Pintura de frente de local comercial con esmalte convertidor", timeTaken: "1 día" },
      ],
    }],
  },

  // 15 – Gustavo Romano – Albañilería – La Boca
  {
    id: "demo-prof-15", name: "Gustavo Romano", email: "gustavo.romano.demo@bocaaboca.com",
    profiles: [{
      catSlug: "albanileria", nbSlug: "la-boca",
      bio: "22 años de experiencia en construcción y refacciones. Trabajo en negro o en blanco. Presupuesto sin cargo. Especialidad: humedad, filtraciones y pisos.",
      phone: "011 4301-5566", whatsapp: "+5491122109876",
      yearsExperience: 22, localidad: "La Boca", provincia: "caba",
      reviewsData: [
        { authorIdx: 5, rating: 5, comment: "Arregló la humedad del sótano que teníamos hace años. Problema resuelto.", jobDescription: "Tratamiento de humedad ascendente en sótano y refuerzo de revoque", timeTaken: "2-3 días", scoreCalidad: 5 },
        { authorIdx: 6, rating: 4, comment: "Colocó los pisos nuevos en poco tiempo.", jobDescription: "Colocación de piso calcáreo en living y pasillo (35m2)", timeTaken: "1 día" },
        { authorIdx: 7, rating: 5, comment: "Hizo el contrapiso de la terraza y quedó perfecto.", jobDescription: "Contrapiso con pendiente y membrana en terraza de 50m2", timeTaken: "2-3 días", scorePuntualidad: 4, scoreCalidad: 5, scoreLimpieza: 4 },
      ],
    }],
  },

  // 16 – Natalia Ríos – Jardinería – Colegiales
  {
    id: "demo-prof-16", name: "Natalia Ríos", email: "natalia.rios.demo@bocaaboca.com",
    profiles: [{
      catSlug: "jardineria", nbSlug: "colegiales",
      bio: "Jardinera y paisajista. 2 años de experiencia. Diseño y mantenimiento de balcones y terrazas. Especialista en huertas urbanas y plantas nativas.",
      phone: "011 4555-3322", whatsapp: "+5491111098765", instagram: "@natalia.verde.ba",
      yearsExperience: 2, localidad: "Colegiales", provincia: "caba",
      reviewsData: [
        { authorIdx: 8, rating: 5, comment: "Me armó la huerta en el balcón. Ahora tenemos tomates propios.", jobDescription: "Diseño e instalación de huerta urbana en cajones de madera (balcón)", timeTaken: "1 día", scorePuntualidad: 5, scoreCalidad: 5 },
        { authorIdx: 9, rating: 5, comment: "Mantenimiento mensual impecable. Entiende mucho de plantas.", jobDescription: "Mantenimiento mensual de jardín vertical y macetas", timeTaken: "Menos de 1 hora" },
      ],
    }],
  },

  // 17 – Oscar Díaz – Cerrajería – San Cristóbal
  {
    id: "demo-prof-17", name: "Oscar Díaz", email: "oscar.diaz.demo@bocaaboca.com",
    profiles: [{
      catSlug: "cerrajeria", nbSlug: "san-cristobal",
      bio: "16 años en el oficio. Apertura urgente 24 horas, instalación de cerraduras de alta seguridad (multilock, Keso), rejas y portones. Zona centro y sur de CABA.",
      phone: "011 4308-1177", whatsapp: "+5491100987654",
      yearsExperience: 16, localidad: "San Cristóbal", provincia: "caba",
      reviewsData: [
        { authorIdx: 0, rating: 5, comment: "Llegó rapidísimo a la apertura. Muy serio y profesional.", jobDescription: "Apertura de emergencia de puerta blindada", timeTaken: "Menos de 1 hora", scorePuntualidad: 5 },
        { authorIdx: 1, rating: 3, comment: "El trabajo estuvo bien pero demoró mucho más de lo estimado y no avisó. La cerradura funciona.", jobDescription: "Instalación de cerradura antipalanca triple sistema en puerta principal", timeTaken: "1-2 horas", scoreCalidad: 5 },
      ],
    }],
  },

  // 18 – Valeria Cruz – Personal doméstico – Recoleta
  {
    id: "demo-prof-18", name: "Valeria Cruz", email: "valeria.cruz.demo@bocaaboca.com",
    profiles: [{
      catSlug: "personal-domestico", nbSlug: "recoleta",
      bio: "Personal doméstico con 8 años de experiencia. Cuidado de adultos mayores, limpieza de hogares, cocina y mandados. Disponible full time o part time. Excelentes referencias.",
      phone: "011 4806-4433", whatsapp: "+5491199876540",
      yearsExperience: 8, localidad: "Recoleta", provincia: "caba",
      reviewsData: [
        { authorIdx: 2, rating: 5, comment: "Excelente persona. Cuida a mi mamá con mucha dedicación.", jobDescription: "Cuidado de adulto mayor (asistencia y acompañamiento diurno)", timeTaken: "Más de una semana", scorePuntualidad: 5, scoreCalidad: 5 },
        { authorIdx: 3, rating: 5, comment: "Muy responsable y de confianza. La recomiendo.", jobDescription: "Limpieza y cocina en casa familiar, 3 veces por semana", timeTaken: "Más de una semana" },
      ],
    }],
  },

  // 19 – Marcelo Benítez – Carpintería + Albañilería – Chacarita
  {
    id: "demo-prof-19", name: "Marcelo Benítez", email: "marcelo.benitez.demo@bocaaboca.com",
    profiles: [
      {
        catSlug: "carpinteria", nbSlug: "chacarita",
        bio: "11 años de carpintería y ebanistería. Muebles a medida, restauración, parquet, escaleras. Trabajo fino y garantizado.",
        phone: "011 4858-2299", whatsapp: "+5491188765431", instagram: "@benitez.carpintero",
        yearsExperience: 11, localidad: "Chacarita", provincia: "caba",
        reviewsData: [
          { authorIdx: 4, rating: 5, comment: "Restauró los marcos y puertas originales del departamento antiguo. Maravilloso.", jobDescription: "Restauración de 5 puertas de madera maciza y marcos", timeTaken: "2-3 días", scoreCalidad: 5 },
          { authorIdx: 5, rating: 4, comment: "El escritorio a medida quedó espectacular.", jobDescription: "Mesa escritorio a medida en madera maciza con cajonera", timeTaken: "2-3 días" },
        ],
      },
      {
        catSlug: "albanileria", nbSlug: "chacarita",
        bio: "También hago albañilería general: revoques, pisos, azulejos y pequeñas refacciones. Ideal para obras que combinan materiales.",
        phone: "011 4858-2299", whatsapp: "+5491188765431",
        yearsExperience: 11, localidad: "Chacarita", provincia: "caba",
        reviewsData: [
          { authorIdx: 6, rating: 5, comment: "Hizo el piso del local y colocó los azulejos. Todo perfecto.", jobDescription: "Colocación de piso y zócalo en local comercial (40m2)", timeTaken: "2-3 días", scoreCalidad: 5, scoreLimpieza: 4 },
        ],
      },
    ],
  },

  // 20 – Andrés Suárez – Electricidad – Villa Devoto
  {
    id: "demo-prof-20", name: "Andrés Suárez", email: "andres.suarez.demo@bocaaboca.com",
    profiles: [{
      catSlug: "electricidad", nbSlug: "villa-devoto",
      bio: "Electricista joven con 5 años de experiencia. Especializado en instalaciones residenciales, domotica y carga de vehículos eléctricos. Trabajo prolijo y garantizado.",
      phone: "011 4501-9988", whatsapp: "+5491177654320", instagram: "@andres.electro",
      yearsExperience: 5, localidad: "Villa Devoto", provincia: "caba",
      reviewsData: [
        { authorIdx: 7, rating: 5, comment: "Instaló el cargador del auto eléctrico. Sabe mucho del tema.", jobDescription: "Instalación de cargador wallbox para vehículo eléctrico", timeTaken: "Medio día", scorePuntualidad: 5, scoreCalidad: 5 },
        { authorIdx: 8, rating: 3, comment: "Instaló las luces pero una de las habitaciones quedó con un circuito que a veces falla. Prometió volver a revisarlo y no apareció más.", jobDescription: "Instalación de sistema de iluminación inteligente (Philips Hue) en 4 ambientes", timeTaken: "1 día" },
      ],
    }],
  },
];

// ─── Main ─────────────────────────────────────────────────────────────────────

async function run() {
  const { hashPassword } = await import("better-auth/crypto");
  const now = new Date();
  const PASSWORD = "bocaaboca123";

  // Crear pool de vecinos revisores
  console.log("Creando usuarios revisores...");
  for (const r of REVIEWERS) {
    await db.insert(user).values({
      id: r.id, name: r.name, email: r.email,
      emailVerified: true, image: null, role: "user",
      createdAt: now, updatedAt: now,
    }).onConflictDoNothing();
  }
  console.log(`✓ ${REVIEWERS.length} revisores`);

  // Crear profesionales
  console.log("Creando profesionales...");
  let profileCount = 0;
  let reviewCount = 0;

  const hashedPassword = await hashPassword(PASSWORD);

  for (const prof of PROFESSIONALS) {
    // Usuario
    await db.insert(user).values({
      id: prof.id, name: prof.name, email: prof.email,
      emailVerified: true, image: null, role: "oficio",
      createdAt: now, updatedAt: now,
    }).onConflictDoNothing();

    // Cuenta con contraseña
    await db.insert(account).values({
      id: `account-${prof.id}`,
      accountId: prof.id,
      providerId: "credential",
      userId: prof.id,
      password: hashedPassword,
      createdAt: now, updatedAt: now,
    }).onConflictDoNothing();

    // Perfiles (uno o dos)
    for (const p of prof.profiles) {
      const catId = await getCatId(p.catSlug);
      const nbId = await getNbId(p.nbSlug);

      // Calcular avgRating y reviewCount pre-insertado
      const totalRating = p.reviewsData.reduce((s, r) => s + r.rating, 0);
      const avgRating = p.reviewsData.length ? totalRating / p.reviewsData.length : 0;

      const [profile] = await db.insert(oficioProfiles).values({
        userId: prof.id,
        categoryId: catId,
        neighborhoodId: nbId,
        bio: p.bio,
        phone: p.phone,
        whatsapp: p.whatsapp,
        instagram: p.instagram ?? null,
        yearsExperience: p.yearsExperience,
        localidad: p.localidad,
        provincia: p.provincia,
        status: "approved",
        avgRating: Math.round(avgRating * 10) / 10,
        reviewCount: p.reviewsData.length,
        createdAt: now, updatedAt: now,
      }).returning();

      profileCount++;

      // Reseñas
      for (const r of p.reviewsData) {
        const reviewer = REVIEWERS[r.authorIdx];
        await db.insert(reviews).values({
          oficioProfileId: profile.id,
          authorId: reviewer.id,
          rating: r.rating,
          comment: r.comment,
          jobDescription: r.jobDescription,
          timeTaken: r.timeTaken,
          photos: null,
          scorePuntualidad: r.scorePuntualidad ?? null,
          scoreCalidad: r.scoreCalidad ?? null,
          scoreLimpieza: r.scoreLimpieza ?? null,
          createdAt: now,
        });
        reviewCount++;
      }
    }

    process.stdout.write(`  ✓ ${prof.name}\n`);
  }

  // ─── Forum posts ────────────────────────────────────────────────────────────
  console.log("\nCreando posts del foro...");

  // Helper: buscar profileId por nombre del profesional
  async function findProfileId(userName: string): Promise<number | null> {
    const [u] = await db.select({ id: user.id }).from(user).where(eq(user.name, userName)).limit(1);
    if (!u) return null;
    const [p] = await db.select({ id: oficioProfiles.id }).from(oficioProfiles).where(eq(oficioProfiles.userId, u.id)).limit(1);
    return p?.id ?? null;
  }

  const ramonId = await findProfileId("Ramón Sandéz");
  const miguelId = await findProfileId("Miguel Torres");
  const gracielaId = await findProfileId("Graciela Fernández");
  const jorgeId = await findProfileId("Jorge Bustos");
  const sebastianId = await findProfileId("Sebastián Quiroga");
  const luciaId = await findProfileId("Lucía Herrera");
  const hectorId = await findProfileId("Héctor Villalba");
  const pabloId = await findProfileId("Pablo Navarro");
  const robertoId = await findProfileId("Roberto Casas");
  const danielId = await findProfileId("Daniel Pereyra");
  const silviaMId = await findProfileId("Silvia Moreno");
  const valeriaCId = await findProfileId("Valeria Cruz");

  const FORUM_POSTS = [
    {
      authorIdx: 0,
      title: "Super recomendado: plomero en Palermo",
      body: `Chicos, tuve una emergencia con una pérdida de agua en el baño y @Ramón Sandéz me salvó la vida. Llegó en menos de una hora, resolvió todo rápido y dejó todo limpio. Si buscan plomero en Palermo, no duden.`,
      mentionedProfileId: ramonId,
      daysAgo: 2,
    },
    {
      authorIdx: 1,
      title: "¿Alguien tiene electricista de confianza en Belgrano?",
      body: `Me recomendaron a Miguel Torres para cambiar el tablero. ¿Alguien lo contrató? Quería saber si es de fiar antes de llamarlo.`,
      mentionedProfileId: miguelId,
      daysAgo: 5,
    },
    {
      authorIdx: 2,
      title: "Mala experiencia con mudanza",
      body: `Ojo con Roberto Casas de la empresa de mudanzas en Flores. Llegaron tarde, rompieron una lámpara de pie vintage y no quisieron hacerse cargo. El presupuesto final fue un 40% más caro que lo acordado. Prefiero prevenir a otros.`,
      mentionedProfileId: robertoId,
      daysAgo: 3,
    },
    {
      authorIdx: 3,
      title: "Graciela la mejor personal doméstico de Caballito",
      body: `Llevo 6 meses con @Graciela Fernández y no la cambio por nada. Puntual, responsable, deja todo impecable. Ya la recomendé a tres vecinas del edificio. Si buscan alguien de confianza en Caballito, ella es.`,
      mentionedProfileId: gracielaId,
      daysAgo: 7,
    },
    {
      authorIdx: 4,
      title: "Gasista en Recoleta — necesito urgente",
      body: `Hola! Olor a gas en el departamento. ¿Alguien conoce un gasista matriculado en Recoleta que atienda urgencias? Ya llamé a Sebastián Quiroga pero está ocupado hasta mañana.`,
      mentionedProfileId: sebastianId,
      daysAgo: 1,
    },
    {
      authorIdx: 5,
      title: "La terraza de casa quedó increíble",
      body: `Hicimos una reforma en la terraza y fue una gran experiencia. Jorge Bustos se encargó de la albañilería y quedó espectacular. Luego Lucía Herrera diseñó el jardín y transformó todo en un espacio hermoso. Los recomiendo a los dos sin dudas.`,
      mentionedProfileId: luciaId,
      daysAgo: 10,
    },
    {
      authorIdx: 6,
      title: "¿Cuánto cobran los cerrajeros en San Telmo?",
      body: `Me quedé sin llave y llame a Héctor Villalba. En 20 minutos estaba en la puerta, muy profesional. Cobró $15.000 por la apertura, ¿les parece precio normal para CABA hoy en día?`,
      mentionedProfileId: hectorId,
      daysAgo: 4,
    },
    {
      authorIdx: 7,
      title: "Busco carpintero para remodelación de cocina en Villa Crespo",
      body: `Quiero hacer una cocina nueva a medida. Vi buenas referencias de Pablo Navarro en Boedo, pero queda un poco lejos. ¿Alguien lo contrató? ¿Vale la pena?`,
      mentionedProfileId: pabloId,
      daysAgo: 6,
    },
    {
      authorIdx: 8,
      title: "Electricista que sepa de domótica",
      body: `Estoy por instalar luces Philips Hue en toda la casa. Me recomendaron a Daniel Pereyra en Villa Urquiza que trabaja con domótica. ¿Alguien lo conoce? Quiero instalar luces inteligentes y controles por voz.`,
      mentionedProfileId: danielId,
      daysAgo: 8,
    },
    {
      authorIdx: 9,
      title: "Fin de obra post-refacción — qué lío",
      body: `Terminamos de refaccionar el departamento y nos quedó todo blanco de cal. Silvia Moreno vino a hacer la limpieza de fin de obra y en medio día dejó todo como si fuera nuevo. Muy recomendable para quienes estén en obra.`,
      mentionedProfileId: silviaMId,
      daysAgo: 12,
    },
    {
      authorIdx: 0,
      title: "Cuidado de mi mamá — gracias Valeria",
      body: `Hace 4 meses que Valeria Cruz cuida a mi mamá de 82 años en Recoleta y estoy muy tranquila. Es muy cariñosa, puntual y responsable. Para quienes buscan cuidador de adulto mayor de confianza, no duden en contactarla.`,
      mentionedProfileId: valeriaCId,
      daysAgo: 14,
    },
    {
      authorIdx: 1,
      title: "Hilo general: los mejores oficios del barrio",
      body: `Arranquemos un hilo con recomendaciones por barrio. Yo arranco: para plomería en Palermo, Ramón Sandéz es el mejor que encontré. Para electricidad en Belgrano, Miguel Torres. Agreguen los suyos!`,
      mentionedProfileId: ramonId,
      daysAgo: 20,
    },
    {
      authorIdx: 2,
      title: "¿Cómo encontrar un profesional confiable en CABA?",
      body: `Siempre el mismo dilema... uno tarda años en encontrar un plomero, electricista o gasista de confianza y los conoce de boca en boca. Por eso creo que plataformas como esta son tan importantes. ¿Cuáles son sus trucos para encontrar buenos oficios?`,
      mentionedProfileId: null,
      daysAgo: 15,
    },
    {
      authorIdx: 3,
      title: "¿Vale la pena pedir presupuesto a varios?",
      body: `Le pedí presupuesto a tres pintores para pintar el depto y las diferencias fueron enormes. Al final elegí a Marta Espinosa en Almagro por precio y referencias. ¿Ustedes siempre piden varios presupuestos?`,
      mentionedProfileId: null,
      daysAgo: 9,
    },
    {
      authorIdx: 4,
      title: "Alerta: estafadores haciéndose pasar por gasistas",
      body: `Ojo con un tipo que anda por Recoleta ofreciendo service de calefón a precio muy bajo. No tiene habilitación y hace trabajos peligrosos. Siempre pidan la matrícula. Los gasistas matriculados como Sebastián Quiroga tienen número de registro visible. No arriesguen con el gas.`,
      mentionedProfileId: sebastianId,
      daysAgo: 18,
    },
  ];

  let forumCount = 0;
  for (const fp of FORUM_POSTS) {
    const author = REVIEWERS[fp.authorIdx];
    const postDate = new Date(now.getTime() - fp.daysAgo * 24 * 60 * 60 * 1000);
    await db.insert(forumPosts).values({
      authorId: author.id,
      title: fp.title,
      body: fp.body,
      mentionedProfileId: fp.mentionedProfileId ?? null,
      commentCount: 0,
      createdAt: postDate,
      updatedAt: postDate,
    });
    forumCount++;
  }
  console.log(`✓ ${forumCount} posts del foro`);

  console.log(`\n✅ Seed completo:`);
  console.log(`   ${PROFESSIONALS.length} profesionales`);
  console.log(`   ${profileCount} perfiles de oficio`);
  console.log(`   ${reviewCount} reseñas`);
  console.log(`   ${forumCount} posts del foro`);
  console.log(`   Contraseña de todos: ${PASSWORD}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
