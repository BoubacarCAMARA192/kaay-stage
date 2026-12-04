import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({
  connectionString:
    process.env.DATABASE_URL ??
    "postgresql://postgres:postgres@localhost:5432/kaaystage?schema=public",
});
const db = new PrismaClient({ adapter });

const ACCOUNTS = {
  admin: { email: "admin@kaaystage.test", password: "Admin123!", role: "ADMIN" as const },
  student: { email: "fatou@example.com", password: "Student123!", role: "STUDENT" as const },
  company: { email: "contact@dakartech.example", password: "Company123!", role: "COMPANY" as const },
};

async function main() {
  const adminHash = await bcrypt.hash(ACCOUNTS.admin.password, 12);
  await db.user.upsert({
    where: { email: ACCOUNTS.admin.email },
    create: {
      email: ACCOUNTS.admin.email,
      passwordHash: adminHash,
      role: "ADMIN",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
    },
    update: { passwordHash: adminHash, role: "ADMIN", status: "ACTIVE", emailVerified: new Date() },
  });

  const studentHash = await bcrypt.hash(ACCOUNTS.student.password, 12);
  const studentUser = await db.user.upsert({
    where: { email: ACCOUNTS.student.email },
    create: {
      email: ACCOUNTS.student.email,
      passwordHash: studentHash,
      role: "STUDENT",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
    },
    update: { passwordHash: studentHash, role: "STUDENT", status: "ACTIVE", emailVerified: new Date() },
  });
  await db.student.upsert({
    where: { userId: studentUser.id },
    create: {
      userId: studentUser.id,
      firstName: "Fatou",
      lastName: "Diop",
      formation: "Informatique",
      level: "BACHELOR",
      university: "UCAD",
    },
    update: {},
  });

  const companyHash = await bcrypt.hash(ACCOUNTS.company.password, 12);
  const companyUser = await db.user.upsert({
    where: { email: ACCOUNTS.company.email },
    create: {
      email: ACCOUNTS.company.email,
      passwordHash: companyHash,
      role: "COMPANY",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
    },
    update: { passwordHash: companyHash, role: "COMPANY", status: "ACTIVE", emailVerified: new Date() },
  });
  await db.company.upsert({
    where: { userId: companyUser.id },
    create: {
      userId: companyUser.id,
      name: "Dakar Tech",
      industry: "Technologie",
      verificationStatus: "VERIFIED",
      verifiedAt: new Date(),
      website: "https://example.com",
    },
    update: { verificationStatus: "VERIFIED", verifiedAt: new Date() },
  });

  console.log("Seeded accounts:", Object.values(ACCOUNTS).map((a) => a.email).join(", "));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
