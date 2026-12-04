import { describe, expect, it } from "vitest";
import { loginSchema, registerStudentSchema } from "@/server/auth/schemas";
import { offerSchema } from "@/server/company/schemas";

describe("auth schemas", () => {
  it("normalizes email addresses", () => {
    const parsed = loginSchema.parse({
      email: "  Fatou@Example.COM ",
      password: "Student123!",
      locale: "fr",
    });
    expect(parsed.email).toBe("fatou@example.com");
  });

  it("requires matching passwords", () => {
    const result = registerStudentSchema.safeParse({
      firstName: "Fatou",
      lastName: "Ndiaye",
      email: "fatou@example.com",
      password: "Student123!",
      confirmPassword: "Different123!",
      consent: "on",
      locale: "fr",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path[0] === "confirmPassword")).toBe(
        true,
      );
    }
  });

  it("requires consent", () => {
    const result = registerStudentSchema.safeParse({
      firstName: "Fatou",
      lastName: "Ndiaye",
      email: "fatou@example.com",
      password: "Student123!",
      confirmPassword: "Student123!",
      locale: "fr",
    });
    expect(result.success).toBe(false);
  });
});

describe("offer schema", () => {
  const base = {
    title: "Développeur Web Full-Stack",
    domain: "Informatique",
    description: "Une description suffisamment longue pour passer la validation.",
    countryId: "country_1",
    duration: "3 mois",
    deadline: "2027-01-31",
    paid: true,
    salaryAmount: "150000",
    salaryCurrency: "XOF",
    type: "ONSITE",
    level: "MASTER",
  };

  it("coerces the salary and accepts a valid offer", () => {
    const parsed = offerSchema.parse(base);
    expect(parsed.salaryAmount).toBe(150000);
  });

  it("rejects an unknown work type", () => {
    const result = offerSchema.safeParse({ ...base, type: "FREELANCE" });
    expect(result.success).toBe(false);
  });

  it("rejects a too short description", () => {
    const result = offerSchema.safeParse({ ...base, description: "Trop court" });
    expect(result.success).toBe(false);
  });
});
