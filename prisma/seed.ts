import "dotenv/config";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({
  connectionString:
    process.env.DATABASE_URL ??
    "postgresql://postgres:postgres@localhost:5432/kaaystage?schema=public",
});
const db = new PrismaClient({ adapter });

const storageDir = path.resolve(process.env.STORAGE_LOCAL_DIR ?? ".storage");

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function minimalPdf(title: string): Buffer {
  const text = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 300 120] /Contents 4 0 R >> endobj
4 0 obj << /Length 60 >> stream
BT /F1 14 Tf 20 80 Td (${title}) Tj ET
endstream endobj
trailer << /Root 1 0 R /Size 5 >>
%%EOF`;
  return Buffer.from(text, "utf8");
}

async function createPdfDocument(opts: {
  userId: string;
  kind: "CV" | "COVER_LETTER";
  name: string;
  title: string;
}) {
  const storageKey = `${opts.userId}/${randomUUID()}.pdf`;
  const dest = path.join(storageDir, storageKey);
  await mkdir(path.dirname(dest), { recursive: true });
  const bytes = minimalPdf(opts.title);
  await writeFile(dest, bytes);
  return db.document.create({
    data: {
      userId: opts.userId,
      kind: opts.kind,
      storageKey,
      originalName: opts.name,
      mimeType: "application/pdf",
      sizeBytes: bytes.byteLength,
    },
  });
}

async function main() {
  console.log("Resetting data...");
  await db.application.deleteMany();
  await db.favorite.deleteMany();
  await db.notification.deleteMany();
  await db.report.deleteMany();
  await db.offer.deleteMany();
  await db.document.deleteMany();
  await db.emailVerificationToken.deleteMany();
  await db.passwordResetToken.deleteMany();
  await db.company.deleteMany();
  await db.student.deleteMany();
  await db.user.deleteMany();
  await db.city.deleteMany();
  await db.country.deleteMany();

  console.log("Creating countries and cities...");
  const senegal = await db.country.create({
    data: {
      iso2: "SN",
      iso3: "SEN",
      name: "Sénégal",
      phonePrefix: "+221",
      currencyCode: "XOF",
      timezone: "Africa/Dakar",
    },
  });
  const coteIvoire = await db.country.create({
    data: {
      iso2: "CI",
      iso3: "CIV",
      name: "Côte d'Ivoire",
      phonePrefix: "+225",
      currencyCode: "XOF",
      timezone: "Africa/Abidjan",
    },
  });
  const france = await db.country.create({
    data: {
      iso2: "FR",
      iso3: "FRA",
      name: "France",
      phonePrefix: "+33",
      currencyCode: "EUR",
      timezone: "Europe/Paris",
    },
  });
  const maroc = await db.country.create({
    data: {
      iso2: "MA",
      iso3: "MAR",
      name: "Maroc",
      phonePrefix: "+212",
      currencyCode: "MAD",
      timezone: "Africa/Casablanca",
    },
  });

  const dakar = await db.city.create({
    data: { countryId: senegal.id, name: "Dakar", region: "Dakar" },
  });
  const thies = await db.city.create({
    data: { countryId: senegal.id, name: "Thiès", region: "Thiès" },
  });
  const saintLouis = await db.city.create({
    data: { countryId: senegal.id, name: "Saint-Louis", region: "Saint-Louis" },
  });
  const abidjan = await db.city.create({
    data: { countryId: coteIvoire.id, name: "Abidjan", region: "Abidjan" },
  });
  await db.city.create({
    data: { countryId: coteIvoire.id, name: "Bouaké", region: "Vallée du Bandama" },
  });
  const paris = await db.city.create({
    data: { countryId: france.id, name: "Paris", region: "Île-de-France" },
  });
  const lyon = await db.city.create({
    data: { countryId: france.id, name: "Lyon", region: "Auvergne-Rhône-Alpes" },
  });
  const casablanca = await db.city.create({
    data: { countryId: maroc.id, name: "Casablanca", region: "Casablanca-Settat" },
  });
  const rabat = await db.city.create({
    data: { countryId: maroc.id, name: "Rabat", region: "Rabat-Salé-Kénitra" },
  });
  await db.city.create({
    data: { countryId: senegal.id, name: "Mbour", region: "Thiès" },
  });
  await db.city.create({
    data: { countryId: coteIvoire.id, name: "Yamoussoukro", region: "Yamoussoukro" },
  });

  console.log("Creating users...");
  const adminPassword = await bcrypt.hash("Admin123!", 12);
  const studentPassword = await bcrypt.hash("Student123!", 12);
  const companyPassword = await bcrypt.hash("Company123!", 12);

  const admin = await db.user.create({
    data: {
      email: "admin@kaaystage.test",
      passwordHash: adminPassword,
      role: "ADMIN",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
      countryId: senegal.id,
      cityId: dakar.id,
      consentGivenAt: new Date(),
    },
  });

  const fatouUser = await db.user.create({
    data: {
      email: "fatou@example.com",
      passwordHash: studentPassword,
      role: "STUDENT",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
      phone: "+221 77 123 45 67",
      countryId: senegal.id,
      cityId: dakar.id,
      consentGivenAt: new Date(),
    },
  });
  const mamadouUser = await db.user.create({
    data: {
      email: "mamadou@example.com",
      passwordHash: studentPassword,
      role: "STUDENT",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
      phone: "+225 07 12 34 56 78",
      countryId: coteIvoire.id,
      cityId: abidjan.id,
      consentGivenAt: new Date(),
    },
  });
  const awaUser = await db.user.create({
    data: {
      email: "awa@example.com",
      passwordHash: studentPassword,
      role: "STUDENT",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
      phone: "+221 76 987 65 43",
      countryId: senegal.id,
      cityId: thies.id,
      consentGivenAt: new Date(),
    },
  });
  const yasmineUser = await db.user.create({
    data: {
      email: "yasmine@example.com",
      passwordHash: studentPassword,
      role: "STUDENT",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
      phone: "+212 6 12 34 56 78",
      countryId: maroc.id,
      cityId: casablanca.id,
      consentGivenAt: new Date(),
    },
  });
  const jeanUser = await db.user.create({
    data: {
      email: "jean@example.com",
      passwordHash: studentPassword,
      role: "STUDENT",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
      phone: "+33 6 12 34 56 78",
      countryId: france.id,
      cityId: paris.id,
      consentGivenAt: new Date(),
    },
  });

  const fatou = await db.student.create({
    data: {
      userId: fatouUser.id,
      firstName: "Fatou",
      lastName: "Ndiaye",
      phone: fatouUser.phone,
      bio: "Étudiante en master informatique, passionnée par le développement web et les produits utiles.",
      formation: "Master Génie Logiciel",
      filiere: "Informatique",
      level: "MASTER",
      university: "Université Cheikh Anta Diop",
      graduationYear: 2027,
      countryId: senegal.id,
      cityId: dakar.id,
      linkedinUrl: "https://www.linkedin.com/in/fatou-ndiaye",
    },
  });
  const mamadou = await db.student.create({
    data: {
      userId: mamadouUser.id,
      firstName: "Mamadou",
      lastName: "Koné",
      phone: mamadouUser.phone,
      bio: "Étudiant en licence marketing digital, curieux et orienté résultats.",
      formation: "Licence Marketing",
      filiere: "Marketing digital",
      level: "BACHELOR",
      university: "Université Félix Houphouët-Boigny",
      graduationYear: 2027,
      countryId: coteIvoire.id,
      cityId: abidjan.id,
    },
  });
  const awa = await db.student.create({
    data: {
      userId: awaUser.id,
      firstName: "Awa",
      lastName: "Diop",
      phone: awaUser.phone,
      bio: "Étudiante en gestion des ressources humaines.",
      formation: "Licence GRH",
      filiere: "Ressources humaines",
      level: "BACHELOR",
      university: "Université Iba Der Thiam",
      graduationYear: 2026,
      countryId: senegal.id,
      cityId: thies.id,
    },
  });
  const yasmine = await db.student.create({
    data: {
      userId: yasmineUser.id,
      firstName: "Yasmine",
      lastName: "El Amrani",
      phone: yasmineUser.phone,
      bio: "Étudiante en management de projets digitaux.",
      formation: "Master Management de projets",
      filiere: "Gestion",
      level: "MASTER",
      university: "Université Hassan II",
      graduationYear: 2027,
      countryId: maroc.id,
      cityId: casablanca.id,
    },
  });
  const jean = await db.student.create({
    data: {
      userId: jeanUser.id,
      firstName: "Jean",
      lastName: "Martin",
      phone: jeanUser.phone,
      bio: "Étudiant en design d'interfaces et expérience utilisateur.",
      formation: "Master Design numérique",
      filiere: "UX/UI",
      level: "MASTER",
      university: "Université Paris-Saclay",
      graduationYear: 2027,
      countryId: france.id,
      cityId: paris.id,
    },
  });

  const dakarTechUser = await db.user.create({
    data: {
      email: "contact@dakartech.example",
      passwordHash: companyPassword,
      role: "COMPANY",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
      phone: "+221 33 800 00 01",
      countryId: senegal.id,
      cityId: dakar.id,
      consentGivenAt: new Date(),
    },
  });
  const dakarTech = await db.company.create({
    data: {
      userId: dakarTechUser.id,
      name: "Dakar Tech",
      legalName: "Dakar Tech SARL",
      email: "contact@dakartech.example",
      phone: "+221 33 800 00 01",
      website: "https://dakartech.example",
      description:
        "Dakar Tech accompagne les entreprises sénégalaises dans leur transformation numérique : applications web, data et cloud.",
      industry: "Technologies de l'information",
      size: "11-50",
      countryId: senegal.id,
      cityId: dakar.id,
      verificationStatus: "VERIFIED",
      verifiedAt: daysAgo(30),
    },
  });

  const sahelAgroUser = await db.user.create({
    data: {
      email: "rh@sahelagro.example",
      passwordHash: companyPassword,
      role: "COMPANY",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
      phone: "+221 33 900 00 02",
      countryId: senegal.id,
      cityId: thies.id,
      consentGivenAt: new Date(),
    },
  });
  const sahelAgro = await db.company.create({
    data: {
      userId: sahelAgroUser.id,
      name: "Sahel Agro",
      legalName: "Sahel Agro SA",
      email: "rh@sahelagro.example",
      phone: "+221 33 900 00 02",
      website: "https://sahelagro.example",
      description:
        "Sahel Agro valorise les filières agricoles locales avec des solutions durables et une équipe engagée.",
      industry: "Agroalimentaire",
      size: "51-200",
      countryId: senegal.id,
      cityId: thies.id,
      verificationStatus: "VERIFIED",
      verifiedAt: daysAgo(20),
    },
  });

  const banqueUser = await db.user.create({
    data: {
      email: "recrutement@banqueatlantique.example",
      passwordHash: companyPassword,
      role: "COMPANY",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
      phone: "+225 27 20 00 00 03",
      countryId: coteIvoire.id,
      cityId: abidjan.id,
      consentGivenAt: new Date(),
    },
  });
  const banque = await db.company.create({
    data: {
      userId: banqueUser.id,
      name: "Banque Atlantique",
      legalName: "Banque Atlantique CI",
      email: "recrutement@banqueatlantique.example",
      phone: "+225 27 20 00 00 03",
      website: "https://banqueatlantique.example",
      description:
        "Banque panafricaine proposant des services financiers aux particuliers et aux entreprises.",
      industry: "Banque et finance",
      size: "201-500",
      countryId: coteIvoire.id,
      cityId: abidjan.id,
      verificationStatus: "VERIFIED",
      verifiedAt: daysAgo(15),
    },
  });

  const startupParisUser = await db.user.create({
    data: {
      email: "jobs@startupparis.example",
      passwordHash: companyPassword,
      role: "COMPANY",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
      phone: "+33 1 84 00 00 04",
      countryId: france.id,
      cityId: paris.id,
      consentGivenAt: new Date(),
    },
  });
  const startupParis = await db.company.create({
    data: {
      userId: startupParisUser.id,
      name: "Startup Paris",
      legalName: "Startup Paris SAS",
      email: "jobs@startupparis.example",
      phone: "+33 1 84 00 00 04",
      website: "https://startupparis.example",
      description:
        "Startup Paris construit des produits SaaS pour les équipes créatives. Une équipe produit, design et engineering.",
      industry: "Logiciels",
      size: "11-50",
      countryId: france.id,
      cityId: paris.id,
      verificationStatus: "VERIFIED",
      verifiedAt: daysAgo(10),
    },
  });

  const digitalMarocUser = await db.user.create({
    data: {
      email: "rh@digitalmaroc.example",
      passwordHash: companyPassword,
      role: "COMPANY",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
      phone: "+212 5 22 00 00 05",
      countryId: maroc.id,
      cityId: casablanca.id,
      consentGivenAt: new Date(),
    },
  });
  const digitalMaroc = await db.company.create({
    data: {
      userId: digitalMarocUser.id,
      name: "Digital Maroc",
      legalName: "Digital Maroc SARL",
      email: "rh@digitalmaroc.example",
      phone: "+212 5 22 00 00 05",
      website: "https://digitalmaroc.example",
      description:
        "Agence digitale spécialisée en expérience client, mobile et transformation des organisations.",
      industry: "Marketing et digital",
      size: "51-200",
      countryId: maroc.id,
      cityId: casablanca.id,
      verificationStatus: "VERIFIED",
      verifiedAt: daysAgo(8),
    },
  });

  const pendingCompanyUser = await db.user.create({
    data: {
      email: "contact@nova.example",
      passwordHash: companyPassword,
      role: "COMPANY",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
      phone: "+221 33 700 00 06",
      countryId: senegal.id,
      cityId: saintLouis.id,
      consentGivenAt: new Date(),
    },
  });
  const pendingCompany = await db.company.create({
    data: {
      userId: pendingCompanyUser.id,
      name: "Nova Conseil",
      email: "contact@nova.example",
      phone: "+221 33 700 00 06",
      description: "Cabinet de conseil en cybersécurité.",
      industry: "Conseil",
      size: "1-10",
      countryId: senegal.id,
      cityId: saintLouis.id,
      verificationStatus: "PENDING",
    },
  });

  console.log("Creating offers...");
  const offerData = [
    {
      companyId: dakarTech.id,
      title: "Développeur Web Full-Stack",
      slug: "developpeur-web-full-stack-dakar-tech",
      domain: "Informatique",
      description:
        "Rejoins notre équipe produit pour concevoir et développer des applications web modernes. Tu participeras à la conception, au développement et aux revues de code.",
      requiredProfile:
        "React, TypeScript, Node.js. Curiosité, autonomie et envie d'apprendre.",
      countryId: senegal.id,
      cityId: dakar.id,
      locationText: "Dakar, Sénégal",
      duration: "3 mois",
      durationWeeks: 12,
      startDate: daysFromNow(30),
      deadline: daysFromNow(45),
      paid: true,
      salaryAmount: 150000,
      salaryCurrency: "XOF",
      type: "ONSITE" as const,
      level: "MASTER" as const,
      status: "PUBLISHED" as const,
      publishedAt: daysAgo(3),
    },
    {
      companyId: dakarTech.id,
      title: "Data Analyst",
      slug: "data-analyst-dakar-tech",
      domain: "Informatique",
      description:
        "Analyse les données produit et construis des tableaux de bord pour guider les décisions de nos clients.",
      requiredProfile: "SQL, Python, visualisation de données.",
      countryId: senegal.id,
      cityId: dakar.id,
      locationText: "Dakar ou distanciel",
      duration: "4 mois",
      durationWeeks: 16,
      startDate: daysFromNow(40),
      deadline: daysFromNow(60),
      paid: true,
      salaryAmount: 100000,
      salaryCurrency: "XOF",
      type: "REMOTE" as const,
      level: "BACHELOR" as const,
      status: "PUBLISHED" as const,
      publishedAt: daysAgo(5),
    },
    {
      companyId: banque.id,
      title: "Chargé de Marketing Digital",
      slug: "charge-marketing-digital-banque-atlantique",
      domain: "Marketing",
      description:
        "Tu contribueras aux campagnes digitales de la banque : réseaux sociaux, contenus et suivi de performance.",
      requiredProfile: "Marketing digital, communication, bonne expression écrite.",
      countryId: coteIvoire.id,
      cityId: abidjan.id,
      locationText: "Abidjan, Côte d'Ivoire",
      duration: "6 mois",
      durationWeeks: 24,
      startDate: daysFromNow(20),
      deadline: daysFromNow(35),
      paid: true,
      salaryAmount: 120000,
      salaryCurrency: "XOF",
      type: "HYBRID" as const,
      level: "BACHELOR" as const,
      status: "PUBLISHED" as const,
      publishedAt: daysAgo(2),
    },
    {
      companyId: banque.id,
      title: "Assistant Ressources Humaines",
      slug: "assistant-ressources-humaines-banque-atlantique",
      domain: "Ressources humaines",
      description:
        "Assiste l'équipe RH dans le recrutement, l'onboarding et les projets de développement des talents.",
      requiredProfile: "GRH, organisation, communication.",
      countryId: coteIvoire.id,
      cityId: abidjan.id,
      locationText: "Abidjan, Côte d'Ivoire",
      duration: "3 mois",
      durationWeeks: 12,
      startDate: daysFromNow(15),
      deadline: daysFromNow(25),
      paid: false,
      salaryAmount: null,
      salaryCurrency: null,
      type: "ONSITE" as const,
      level: "BACHELOR" as const,
      status: "PUBLISHED" as const,
      publishedAt: daysAgo(7),
    },
    {
      companyId: startupParis.id,
      title: "Développeur React",
      slug: "developpeur-react-startup-paris",
      domain: "Informatique",
      description:
        "Participe à la construction de notre nouvelle interface SaaS. Tu travailleras avec les designers et les ingénieurs backend.",
      requiredProfile: "React, TypeScript, CSS moderne. Portfolio apprécié.",
      countryId: france.id,
      cityId: paris.id,
      locationText: "Paris, France",
      duration: "6 mois",
      durationWeeks: 24,
      startDate: daysFromNow(45),
      deadline: daysFromNow(70),
      paid: true,
      salaryAmount: 900,
      salaryCurrency: "EUR",
      type: "HYBRID" as const,
      level: "MASTER" as const,
      status: "PUBLISHED" as const,
      publishedAt: daysAgo(4),
    },
    {
      companyId: startupParis.id,
      title: "UX/UI Designer",
      slug: "ux-ui-designer-startup-paris",
      domain: "Design",
      description:
        "Conçois des parcours utilisateurs simples et élégants pour nos produits. Recherche utilisateur et prototypage.",
      requiredProfile: "Figma, prototypage, sensibilité produit.",
      countryId: france.id,
      cityId: lyon.id,
      locationText: "Lyon ou distanciel",
      duration: "4 mois",
      durationWeeks: 16,
      startDate: daysFromNow(30),
      deadline: daysFromNow(50),
      paid: true,
      salaryAmount: 800,
      salaryCurrency: "EUR",
      type: "REMOTE" as const,
      level: "MASTER" as const,
      status: "PUBLISHED" as const,
      publishedAt: daysAgo(6),
    },
    {
      companyId: digitalMaroc.id,
      title: "Chargé de Gestion de Projet Digital",
      slug: "charge-gestion-projet-digital-maroc",
      domain: "Gestion",
      description:
        "Coordonne les projets digitaux de nos clients : planning, suivi, coordination des équipes et reporting.",
      requiredProfile: "Gestion de projet, outils collaboratifs, français/anglais.",
      countryId: maroc.id,
      cityId: casablanca.id,
      locationText: "Casablanca, Maroc",
      duration: "5 mois",
      durationWeeks: 20,
      startDate: daysFromNow(25),
      deadline: daysFromNow(40),
      paid: true,
      salaryAmount: 3000,
      salaryCurrency: "MAD",
      type: "ONSITE" as const,
      level: "MASTER" as const,
      status: "PUBLISHED" as const,
      publishedAt: daysAgo(1),
    },
    {
      companyId: digitalMaroc.id,
      title: "Développeur Mobile Flutter",
      slug: "developpeur-mobile-flutter-maroc",
      domain: "Informatique",
      description:
        "Développe des applications mobiles performantes pour nos clients. Tu participeras aux choix techniques et aux tests.",
      requiredProfile: "Flutter, Dart, API REST.",
      countryId: maroc.id,
      cityId: rabat.id,
      locationText: "Rabat, Maroc",
      duration: "6 mois",
      durationWeeks: 24,
      startDate: daysFromNow(35),
      deadline: daysFromNow(55),
      paid: true,
      salaryAmount: 4000,
      salaryCurrency: "MAD",
      type: "ONSITE" as const,
      level: "ENGINEERING" as const,
      status: "PUBLISHED" as const,
      publishedAt: daysAgo(9),
    },
    {
      companyId: sahelAgro.id,
      title: "Stage Marketing et Communication",
      slug: "stage-marketing-communication-sahel-agro",
      domain: "Marketing",
      description:
        "Contribue à la communication de Sahel Agro : contenus, réseaux sociaux et événements locaux.",
      requiredProfile: "Communication, créativité, orthographe.",
      countryId: senegal.id,
      cityId: thies.id,
      locationText: "Thiès, Sénégal",
      duration: "3 mois",
      durationWeeks: 12,
      startDate: daysFromNow(10),
      deadline: daysFromNow(20),
      paid: false,
      salaryAmount: null,
      salaryCurrency: null,
      type: "ONSITE" as const,
      level: "BACHELOR" as const,
      status: "PUBLISHED" as const,
      publishedAt: daysAgo(11),
    },
    {
      companyId: dakarTech.id,
      title: "Ingénieur DevOps Junior",
      slug: "ingenieur-devops-junior-dakar-tech",
      domain: "Informatique",
      description:
        "Automatise les déploiements, améliore la supervision et participe à la fiabilité de nos plateformes.",
      requiredProfile: "Linux, Docker, CI/CD. Une première expérience est un plus.",
      countryId: senegal.id,
      cityId: dakar.id,
      locationText: "Distanciel",
      duration: "4 mois",
      durationWeeks: 16,
      startDate: daysFromNow(30),
      deadline: daysFromNow(65),
      paid: true,
      salaryAmount: 200000,
      salaryCurrency: "XOF",
      type: "REMOTE" as const,
      level: "ENGINEERING" as const,
      status: "PUBLISHED" as const,
      publishedAt: daysAgo(8),
    },
    {
      companyId: pendingCompany.id,
      title: "Stage en Cybersécurité",
      slug: "stage-cybersecurite-nova-conseil",
      domain: "Informatique",
      description:
        "Participe à des missions d'audit et de sensibilisation à la cybersécurité.",
      requiredProfile: "Réseaux, sécurité, curiosité.",
      countryId: senegal.id,
      cityId: saintLouis.id,
      locationText: "Saint-Louis, Sénégal",
      duration: "4 mois",
      durationWeeks: 16,
      startDate: daysFromNow(40),
      deadline: daysFromNow(60),
      paid: true,
      salaryAmount: 120000,
      salaryCurrency: "XOF",
      type: "ONSITE" as const,
      level: "MASTER" as const,
      status: "PENDING_REVIEW" as const,
      publishedAt: null,
    },
    {
      companyId: sahelAgro.id,
      title: "Stage Commercial",
      slug: "stage-commercial-sahel-agro",
      domain: "Commerce",
      description: "Accompagne l'équipe commerciale dans le suivi des clients.",
      requiredProfile: "Aisance relationnelle, rigueur.",
      countryId: senegal.id,
      cityId: thies.id,
      locationText: "Thiès, Sénégal",
      duration: "2 mois",
      durationWeeks: 8,
      startDate: null,
      deadline: daysFromNow(30),
      paid: false,
      salaryAmount: null,
      salaryCurrency: null,
      type: "ONSITE" as const,
      level: "BACHELOR" as const,
      status: "DRAFT" as const,
      publishedAt: null,
    },
  ];

  const offers = [];
  for (const data of offerData) {
    offers.push(await db.offer.create({ data }));
  }

  console.log("Creating documents...");
  const fatouCv = await createPdfDocument({
    userId: fatouUser.id,
    kind: "CV",
    name: "Fatou-Ndiaye-CV.pdf",
    title: "Fatou Ndiaye - CV",
  });
  const fatouLetter = await createPdfDocument({
    userId: fatouUser.id,
    kind: "COVER_LETTER",
    name: "Fatou-Ndiaye-Lettre.pdf",
    title: "Fatou Ndiaye - Lettre de motivation",
  });
  const mamadouCv = await createPdfDocument({
    userId: mamadouUser.id,
    kind: "CV",
    name: "Mamadou-Kone-CV.pdf",
    title: "Mamadou Kone - CV",
  });
  const awaCv = await createPdfDocument({
    userId: awaUser.id,
    kind: "CV",
    name: "Awa-Diop-CV.pdf",
    title: "Awa Diop - CV",
  });
  const yasmineCv = await createPdfDocument({
    userId: yasmineUser.id,
    kind: "CV",
    name: "Yasmine-El-Amrani-CV.pdf",
    title: "Yasmine El Amrani - CV",
  });
  const jeanCv = await createPdfDocument({
    userId: jeanUser.id,
    kind: "CV",
    name: "Jean-Martin-CV.pdf",
    title: "Jean Martin - CV",
  });

  await db.student.update({
    where: { id: fatou.id },
    data: { cvDocumentId: fatouCv.id, coverLetterDocumentId: fatouLetter.id },
  });
  await db.student.update({
    where: { id: mamadou.id },
    data: { cvDocumentId: mamadouCv.id },
  });
  await db.student.update({
    where: { id: awa.id },
    data: { cvDocumentId: awaCv.id },
  });
  await db.student.update({
    where: { id: yasmine.id },
    data: { cvDocumentId: yasmineCv.id },
  });
  await db.student.update({
    where: { id: jean.id },
    data: { cvDocumentId: jeanCv.id },
  });

  console.log("Creating applications, favorites, notifications...");
  const offerBySlug = new Map(offers.map((offer) => [offer.slug, offer]));

  const applications = [
    {
      offerId: offerBySlug.get("developpeur-web-full-stack-dakar-tech")!.id,
      studentId: fatou.id,
      status: "INTERVIEW" as const,
      coverLetterText:
        "Madame, Monsieur, je suis vivement intéressée par ce stage qui correspond à mon parcours en génie logiciel. Je souhaite contribuer à vos produits web.",
      cvDocumentId: fatouCv.id,
      coverLetterDocumentId: fatouLetter.id,
    },
    {
      offerId: offerBySlug.get("developpeur-react-startup-paris")!.id,
      studentId: fatou.id,
      status: "IN_REVIEW" as const,
      coverLetterText:
        "Je souhaite rejoindre Startup Paris pour approfondir mes compétences React au sein d'une équipe produit exigeante.",
      cvDocumentId: fatouCv.id,
      coverLetterDocumentId: fatouLetter.id,
    },
    {
      offerId: offerBySlug.get("charge-marketing-digital-banque-atlantique")!.id,
      studentId: mamadou.id,
      status: "SENT" as const,
      coverLetterText:
        "Le marketing digital est au cœur de ma formation. Je serais ravi de contribuer à vos campagnes.",
      cvDocumentId: mamadouCv.id,
    },
    {
      offerId: offerBySlug.get("developpeur-mobile-flutter-maroc")!.id,
      studentId: mamadou.id,
      status: "PRESELECTED" as const,
      coverLetterText:
        "Je m'intéresse au développement mobile et je souhaite mettre en pratique mes connaissances Flutter.",
      cvDocumentId: mamadouCv.id,
    },
    {
      offerId: offerBySlug.get("assistant-ressources-humaines-banque-atlantique")!.id,
      studentId: awa.id,
      status: "REFUSED" as const,
      coverLetterText:
        "Votre offre correspond à ma formation en ressources humaines. Je souhaite apprendre à vos côtés.",
      cvDocumentId: awaCv.id,
    },
    {
      offerId: offerBySlug.get("data-analyst-dakar-tech")!.id,
      studentId: awa.id,
      status: "ACCEPTED" as const,
      coverLetterText:
        "Je suis très motivée par l'analyse de données et les tableaux de bord.",
      cvDocumentId: awaCv.id,
    },
    {
      offerId: offerBySlug.get("charge-gestion-projet-digital-maroc")!.id,
      studentId: yasmine.id,
      status: "IN_REVIEW" as const,
      coverLetterText:
        "La gestion de projet digital est mon domaine de prédilection. Je souhaite rejoindre votre équipe.",
      cvDocumentId: yasmineCv.id,
    },
    {
      offerId: offerBySlug.get("developpeur-react-startup-paris")!.id,
      studentId: jean.id,
      status: "SENT" as const,
      coverLetterText:
        "Designer et développeur, je souhaite contribuer à vos interfaces avec une approche centrée utilisateur.",
      cvDocumentId: jeanCv.id,
    },
  ];

  for (const application of applications) {
    await db.application.create({ data: application });
  }

  await db.favorite.createMany({
    data: [
      { studentId: fatou.id, offerId: offerBySlug.get("ingenieur-devops-junior-dakar-tech")!.id },
      { studentId: mamadou.id, offerId: offerBySlug.get("charge-gestion-projet-digital-maroc")!.id },
      { studentId: jean.id, offerId: offerBySlug.get("ux-ui-designer-startup-paris")!.id },
    ],
  });

  await db.notification.createMany({
    data: [
      {
        userId: fatouUser.id,
        type: "APPLICATION_STATUS_CHANGED",
        title: "Statut de candidature mis à jour",
        body: "Votre candidature pour « Développeur Web Full-Stack » est passée en entretien.",
        data: JSON.stringify({ offerId: offerBySlug.get("developpeur-web-full-stack-dakar-tech")!.id }),
      },
      {
        userId: mamadouUser.id,
        type: "APPLICATION_SENT",
        title: "Candidature envoyée",
        body: "Votre candidature pour « Chargé de Marketing Digital » a bien été transmise.",
      },
      {
        userId: dakarTechUser.id,
        type: "NEW_APPLICATION",
        title: "Nouvelle candidature",
        body: "Fatou Ndiaye a postulé à « Développeur Web Full-Stack ».",
        data: JSON.stringify({ offerId: offerBySlug.get("developpeur-web-full-stack-dakar-tech")!.id }),
      },
      {
        userId: admin.id,
        type: "SYSTEM",
        title: "Offres en attente",
        body: "Une offre attend votre validation.",
      },
    ],
  });

  await db.report.create({
    data: {
      reporterId: mamadouUser.id,
      targetType: "OFFER",
      targetId: offerBySlug.get("assistant-ressources-humaines-banque-atlantique")!.id,
      reason: "Annonce potentiellement incomplète",
      details: "Les missions ne sont pas détaillées.",
      status: "OPEN",
    },
  });

  console.log("Seed complete.");
  console.log("Admin: admin@kaaystage.test / Admin123!");
  console.log("Student: fatou@example.com / Student123!");
  console.log("Company: contact@dakartech.example / Company123!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
