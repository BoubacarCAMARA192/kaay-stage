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

const SENEGAL_COMPANIES = [
  "Sonatel",
  "Orange Sénégal",
  "Free Sénégal",
  "Expresso Sénégal",
  "Airtel Sénégal",
  "Senelec",
  "Petrosen",
  "SAR",
  "Port Autonome de Dakar",
  "La Poste du Sénégal",
  "Banque de l'Habitat du Sénégal",
  "Banque Atlantique Sénégal",
  "CBAO Groupe Attijariwafa Bank",
  "Ecobank Sénégal",
  "SGBS",
  "Sunu Assurances",
  "NSIA Sénégal",
  "TotalEnergies Sénégal",
  "Teyliom",
  "Senagri",
  "UCAD",
  "CRC",
  "BICIS",
  "Axian Telecom",
  "Yas",
  "Wave Sénégal",
  "Afriland First Bank Sénégal",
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
  for (const name of SENEGAL_COMPANIES) {
    const existing = await db.company.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    });
    if (existing) continue;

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
        industry: "Autre",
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
