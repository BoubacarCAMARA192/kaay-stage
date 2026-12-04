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

const TECH_COMPANIES: Array<{ name: string; industry?: string; location: string }> = [
  { name: "Google", location: "Mountain View, USA / Monde" },
  { name: "Microsoft", location: "Redmond, USA / Monde" },
  { name: "Apple", location: "Cupertino, USA / Monde" },
  { name: "Amazon", location: "Seattle, USA / Monde" },
  { name: "Meta", location: "Menlo Park, USA / Monde" },
  { name: "NVIDIA", location: "Santa Clara, USA / Monde" },
  { name: "Salesforce", location: "San Francisco, USA / Monde" },
  { name: "Stripe", location: "San Francisco, USA / Monde" },
  { name: "GitHub", location: "San Francisco, USA / Monde" },
  { name: "Vercel", location: "San Francisco, USA / Monde" },
  { name: "Cloudflare", location: "San Francisco, USA / Monde" },
  { name: "Shopify", location: "Ottawa, Canada / Monde" },
  { name: "Airbnb", location: "San Francisco, USA / Monde" },
  { name: "Spotify", location: "Stockholm, Suède / Monde" },
].map((c) => ({ ...c, industry: "Tech" }));

async function main() {
  const world = await db.country.upsert({
    where: { iso2: "XX" },
    create: {
      iso2: "XX",
      iso3: "XXX",
      name: "Monde",
      phonePrefix: "",
      currencyCode: "USD",
      timezone: "UTC",
    },
    update: {},
  });

  let created = 0;
  for (const company of TECH_COMPANIES) {
    const existing = await db.company.findFirst({
      where: { name: { equals: company.name, mode: "insensitive" } },
    });
    if (existing) continue;

    const slug = slugify(company.name) || "tech";
    const email = `${slug}@tech.kaay-stage.local`;
    const passwordHash = await bcrypt.hash(Math.random().toString(36).slice(2), 12);

    const user = await db.user.upsert({
      where: { email },
      create: { email, passwordHash, role: "COMPANY", status: "ACTIVE", emailVerified: new Date(), locale: "en" },
      update: {},
    });

    await db.company.create({
      data: {
        userId: user.id,
        name: company.name,
        industry: "Tech",
        countryId: world.id,
        verificationStatus: "PENDING",
        locations: company.location,
      },
    });
    created += 1;
  }

  console.log(`Tech : ${created} entreprises tech internationales ajoutées (en attente de vérification).`);
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
