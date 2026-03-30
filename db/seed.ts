import "dotenv/config";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { oficioCategories, neighborhoods } from "./schema";

const sqlite = new Database(process.env.DB_PATH ?? "jojolan.db");
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite);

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
];

const bariosCABA = [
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
  { name: "La Paternal", slug: "la-paternal" },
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
  { name: "Villa Urquiza", slug: "villa-urquiza" },
];

async function seed() {
  console.log("Seeding categories...");
  for (const cat of categories) {
    await db
      .insert(oficioCategories)
      .values(cat)
      .onConflictDoNothing();
  }
  console.log(`✓ ${categories.length} categories inserted`);

  console.log("Seeding CABA neighborhoods...");
  for (const barrio of bariosCABA) {
    await db
      .insert(neighborhoods)
      .values(barrio)
      .onConflictDoNothing();
  }
  console.log(`✓ ${bariosCABA.length} neighborhoods inserted`);

  console.log("Seed complete!");
}

seed().catch(console.error);
