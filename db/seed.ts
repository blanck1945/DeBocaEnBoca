/**
 * Categorías de oficio + barrios oficiales de CABA (48) + localidades/partidos de PBA (GBA y cercanías).
 * Usa la misma conexión que la app (`./index`): Turso o SQLite local según TURSO_DATABASE_URL.
 */
import "./load-env";
import { db } from "./index";
import { oficioCategories, neighborhoods } from "./schema";

const categories = [
  { name: "Plomería", slug: "plomeria", icon: "🔧", description: "Instalación y reparación de cañerías y sanitarios" },
  { name: "Gasista", slug: "gasista", icon: "🔥", description: "Instalación y reparación de instalaciones de gas" },
  { name: "Electricidad", slug: "electricidad", icon: "⚡", description: "Instalaciones y reparaciones eléctricas" },
  { name: "Pintura", slug: "pintura", icon: "🖌️", description: "Pintura interior y exterior" },
  { name: "Personal doméstico", slug: "personal-domestico", icon: "🏠", description: "Limpieza, cocina y cuidado del hogar" },
  { name: "Carpintería", slug: "carpinteria", icon: "🪚", description: "Muebles, puertas, ventanas y reparaciones en madera" },
  { name: "Cerrajería", slug: "cerrajeria", icon: "🔑", description: "Apertura, cambio y reparación de cerraduras" },
  { name: "Jardinería", slug: "jardineria", icon: "🌿", description: "Diseño y mantenimiento de jardines y terrazas" },
  { name: "Mudanzas", slug: "mudanzas", icon: "📦", description: "Traslado de muebles y pertenencias" },
  { name: "Albañilería", slug: "albanileria", icon: "🧱", description: "Construcción, refacción y terminaciones" },
  { name: "Herrería", slug: "herreria", icon: "⚙️", description: "Rejas, portones, estructuras metálicas y soldadura" },
  { name: "Vidriería", slug: "vidrieria", icon: "🪟", description: "Vidrios, cerramientos, espejos y DVH" },
  { name: "Techista", slug: "techista", icon: "🔨", description: "Techos, zinguería, canaletas y impermeabilización" },
];

/** 48 barrios oficiales de la Ciudad Autónoma de Buenos Aires (GCBA). */
const barriosCABA: { name: string; slug: string }[] = [
  { name: "Agronomía", slug: "agronomia" },
  { name: "Almagro", slug: "almagro" },
  { name: "Balvanera", slug: "balvanera" },
  { name: "Barracas", slug: "barracas" },
  { name: "Belgrano", slug: "belgrano" },
  { name: "Boedo", slug: "boedo" },
  { name: "Caballito", slug: "caballito" },
  { name: "Chacarita", slug: "chacarita" },
  { name: "Coghlan", slug: "coghlan" },
  { name: "Colegiales", slug: "colegiales" },
  { name: "Constitución", slug: "constitucion" },
  { name: "Flores", slug: "flores" },
  { name: "Floresta", slug: "floresta" },
  { name: "La Boca", slug: "la-boca" },
  { name: "Liniers", slug: "liniers" },
  { name: "Mataderos", slug: "mataderos" },
  { name: "Monte Castro", slug: "monte-castro" },
  { name: "Montserrat", slug: "montserrat" },
  { name: "Nueva Pompeya", slug: "nueva-pompeya" },
  { name: "Núñez", slug: "nunez" },
  { name: "Palermo", slug: "palermo" },
  { name: "Parque Avellaneda", slug: "parque-avellaneda" },
  { name: "Parque Chacabuco", slug: "parque-chacabuco" },
  { name: "Parque Chas", slug: "parque-chas" },
  { name: "Parque Patricios", slug: "parque-patricios" },
  { name: "Paternal", slug: "paternal" },
  { name: "Puerto Madero", slug: "puerto-madero" },
  { name: "Recoleta", slug: "recoleta" },
  { name: "Retiro", slug: "retiro" },
  { name: "Saavedra", slug: "saavedra" },
  { name: "San Cristóbal", slug: "san-cristobal" },
  { name: "San Nicolás", slug: "san-nicolas" },
  { name: "San Telmo", slug: "san-telmo" },
  { name: "Vélez Sársfield", slug: "velez-sarsfield" },
  { name: "Versalles", slug: "versalles" },
  { name: "Villa Crespo", slug: "villa-crespo" },
  { name: "Villa del Parque", slug: "villa-del-parque" },
  { name: "Villa Devoto", slug: "villa-devoto" },
  { name: "Villa General Mitre", slug: "villa-general-mitre" },
  { name: "Villa Lugano", slug: "villa-lugano" },
  { name: "Villa Luro", slug: "villa-luro" },
  { name: "Villa Ortúzar", slug: "villa-ortuzar" },
  { name: "Villa Pueyrredón", slug: "villa-pueyrredon" },
  { name: "Villa Real", slug: "villa-real" },
  { name: "Villa Riachuelo", slug: "villa-riachuelo" },
  { name: "Villa Santa Rita", slug: "villa-santa-rita" },
  { name: "Villa Soldati", slug: "villa-soldati" },
  { name: "Villa Urquiza", slug: "villa-urquiza" },
];

/** Localidades / partidos de PBA (conurbano y alrededores) — slugs con prefijo para unicidad global. */
const zonasPBA: { name: string; slug: string }[] = [
  { name: "Adrogué (Almirante Brown)", slug: "pba-adrogue" },
  { name: "Avellaneda", slug: "pba-avellaneda" },
  { name: "Banfield (Lomas de Zamora)", slug: "pba-banfield" },
  { name: "Berazategui", slug: "pba-berazategui" },
  { name: "Caseros (Tres de Febrero)", slug: "pba-caseros" },
  { name: "Ciudad Evita (La Matanza)", slug: "pba-ciudad-evita" },
  { name: "Ciudadela (Tres de Febrero)", slug: "pba-ciudadela" },
  { name: "Don Torcuato (Tigre)", slug: "pba-don-torcuato" },
  { name: "Escobar", slug: "pba-escobar" },
  { name: "Esteban Echeverría", slug: "pba-esteban-echeverria" },
  { name: "Ezeiza", slug: "pba-ezeiza" },
  { name: "Florencio Varela", slug: "pba-florencio-varela" },
  { name: "General Pacheco (Tigre)", slug: "pba-general-pacheco" },
  { name: "General Rodríguez", slug: "pba-general-rodriguez" },
  { name: "General San Martín", slug: "pba-general-san-martin" },
  { name: "Hurlingham", slug: "pba-hurlingham" },
  { name: "Ituzaingó", slug: "pba-ituzaingo" },
  { name: "José C. Paz", slug: "pba-jose-c-paz" },
  { name: "La Lucila (Vicente López)", slug: "pba-la-lucila" },
  { name: "La Matanza", slug: "pba-la-matanza" },
  { name: "La Plata", slug: "pba-la-plata" },
  { name: "Lanús", slug: "pba-lanus" },
  { name: "Lomas de Zamora", slug: "pba-lomas-de-zamora" },
  { name: "Lomas de Zamora (centro)", slug: "pba-lomas-centro" },
  { name: "Los Polvorines (Malvinas Argentinas)", slug: "pba-los-polvorines" },
  { name: "Malvinas Argentinas", slug: "pba-malvinas-argentinas" },
  { name: "Martínez (San Isidro)", slug: "pba-martinez" },
  { name: "Merlo", slug: "pba-merlo" },
  { name: "Moreno", slug: "pba-moreno" },
  { name: "Morón", slug: "pba-moron" },
  { name: "Olivos (Vicente López)", slug: "pba-olivos" },
  { name: "Pilar", slug: "pba-pilar" },
  { name: "Quilmes", slug: "pba-quilmes" },
  { name: "Ramos Mejía (La Matanza)", slug: "pba-ramos-mejia" },
  { name: "San Fernando", slug: "pba-san-fernando" },
  { name: "San Isidro", slug: "pba-san-isidro" },
  { name: "San Justo (La Matanza)", slug: "pba-san-justo" },
  { name: "San Martín (centro)", slug: "pba-san-martin-centro" },
  { name: "San Miguel", slug: "pba-san-miguel" },
  { name: "Sarandí (Avellaneda)", slug: "pba-sarandi" },
  { name: "Tigre", slug: "pba-tigre" },
  { name: "Tortuguitas (Malvinas Argentinas)", slug: "pba-tortuguitas" },
  { name: "Tres de Febrero", slug: "pba-tres-de-febrero" },
  { name: "Vicente López", slug: "pba-vicente-lopez" },
  { name: "Wilde (Avellaneda)", slug: "pba-wilde" },
  { name: "Zárate", slug: "pba-zarate" },
];

async function seed() {
  console.log("Seeding categories...");
  await db.insert(oficioCategories).values(categories).onConflictDoNothing();
  console.log(`✓ ${categories.length} categories`);

  console.log("Seeding CABA barrios (48)...");
  await db
    .insert(neighborhoods)
    .values(barriosCABA.map((row) => ({ ...row, jurisdiction: "caba" as const })))
    .onConflictDoNothing();
  console.log(`✓ ${barriosCABA.length} barrios CABA`);

  console.log("Seeding PBA zonas...");
  await db
    .insert(neighborhoods)
    .values(zonasPBA.map((row) => ({ ...row, jurisdiction: "pba" as const })))
    .onConflictDoNothing();
  console.log(`✓ ${zonasPBA.length} zonas PBA`);

  console.log("Seed complete.");
}

seed().catch(console.error);
