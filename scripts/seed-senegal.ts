import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { slugify } from "../src/lib/slug";

const adapter = new PrismaPg({
  connectionString:
    process.env.DATABASE_URL ??
    "postgresql://postgres:postgres@localhost:5432/kaaystage?schema=public",
});
const db = new PrismaClient({ adapter });

const SENEGAL_COMPANIES: Array<{ name: string; industry: string }> = [
  { name: "Sonatel", industry: "Tech" },
  { name: "Orange Sénégal", industry: "Tech" },
  { name: "Free Sénégal", industry: "Tech" },
  { name: "Expresso Sénégal", industry: "Tech" },
  { name: "Airtel Sénégal", industry: "Tech" },
  { name: "Wave Sénégal", industry: "Tech" },
  { name: "Yas", industry: "Tech" },
  { name: "BICIS", industry: "Tech" },
  { name: "Axian Telecom", industry: "Tech" },
  { name: "Teyliom", industry: "Tech" },
  { name: "Senelec", industry: "Énergie" },
  { name: "Petrosen", industry: "Énergie" },
  { name: "SAR", industry: "Énergie" },
  { name: "TotalEnergies Sénégal", industry: "Énergie" },
  { name: "Port Autonome de Dakar", industry: "Transport" },
  { name: "La Poste du Sénégal", industry: "Services" },
  { name: "Banque de l'Habitat du Sénégal", industry: "Finance" },
  { name: "Banque Atlantique Sénégal", industry: "Finance" },
  { name: "CBAO Groupe Attijariwafa Bank", industry: "Finance" },
  { name: "Ecobank Sénégal", industry: "Finance" },
  { name: "SGBS", industry: "Finance" },
  { name: "Afriland First Bank Sénégal", industry: "Finance" },
  { name: "Sunu Assurances", industry: "Assurance" },
  { name: "NSIA Sénégal", industry: "Assurance" },
  { name: "Senagri", industry: "Agriculture" },
  { name: "UCAD", industry: "Éducation" },
  { name: "CRC", industry: "Recherche" },
  { name: "Senjob", industry: "Stage & emploi" },
  { name: "JobAfrique", industry: "Stage & emploi" },
  { name: "Sénégal Recrutement", industry: "Stage & emploi" },
  { name: "Espace Sénégal Emploi", industry: "Stage & emploi" },
  { name: "Emploi Dakar", industry: "Emploi" },
  { name: "Emploi Sénégal", industry: "Emploi" },
  { name: "Expat Dakar Jobs", industry: "Emploi" },
  { name: "Novojob Sénégal", industry: "Emploi" },
];

async function main() {
  const country = await db.country.upsert({
    where: { iso2: "SN" },
    create: {
      iso2: "SN",
      iso3: "SEN",
      name: "Sénégal",
      phonePrefix: "+221",
      currencyCode: "XOF",
      timezone: "Africa/Dakar",
    },
    update: {},
  });

  const dakar = await db.city.upsert({
    where: { countryId_name: { countryId: country.id, name: "Dakar" } },
    create: { countryId: country.id, name: "Dakar", region: "Dakar" },
    update: {},
  });

  let created = 0;
  for (const { name, industry } of SENEGAL_COMPANIES) {
    const existing = await db.company.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    });
    if (existing) {
      if (existing.industry === "Autre" || !existing.industry) {
        await db.company.update({ where: { id: existing.id }, data: { industry } });
      }
      continue;
    }

    const slug = slugify(name) || "entreprise";
    const email = `${slug}@sn.kaay-stage.local`;
    const passwordHash = await bcrypt.hash(Math.random().toString(36).slice(2), 12);

    const user = await db.user.upsert({
      where: { email },
      create: {
        email,
        passwordHash,
        role: "COMPANY",
        status: "ACTIVE",
        emailVerified: new Date(),
        locale: "fr",
        countryId: country.id,
        cityId: dakar.id,
      },
      update: {},
    });

    await db.company.create({
      data: {
        userId: user.id,
        name,
        industry,
        countryId: country.id,
        cityId: dakar.id,
        verificationStatus: "PENDING",
        locations: "Sénégal (Dakar et autres sites)",
      },
    });
    created += 1;
  }

  console.log(`Sénégal : ${created} entreprises sénégalaises ajoutées (en attente de vérification).`);
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
