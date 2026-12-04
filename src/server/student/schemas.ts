import { z } from "zod";

export const updateStudentProfileSchema = z.object({
  firstName: z.string().trim().min(1, "Le prénom est requis.").max(80),
  lastName: z.string().trim().min(1, "Le nom est requis.").max(80),
  phone: z.string().trim().max(32).optional(),
  bio: z.string().trim().max(2000).optional(),
  formation: z.string().trim().max(160).optional(),
  filiere: z.string().trim().max(160).optional(),
  level: z.enum([
    "HIGH_SCHOOL",
    "BACHELOR",
    "MASTER",
    "ENGINEERING",
    "PHD",
    "OTHER",
  ]),
  university: z.string().trim().max(160).optional(),
  graduationYear: z.coerce.number().int().min(1950).max(2100).optional(),
  countryId: z.string().optional(),
  cityName: z.string().trim().max(120).optional(),
  linkedinUrl: z.string().trim().url("URL invalide.").optional().or(z.literal("")),
  portfolioUrl: z.string().trim().url("URL invalide.").optional().or(z.literal("")),
  photoUrl: z.string().trim().url("URL invalide.").optional().or(z.literal("")),
});

export const updateCompanyProfileSchema = z.object({
  name: z.string().trim().min(1, "Le nom est requis.").max(160),
  legalName: z.string().trim().max(160).optional(),
  email: z.string().trim().toLowerCase().email("E-mail invalide.").optional().or(z.literal("")),
  phone: z.string().trim().max(32).optional(),
  website: z.string().trim().url("URL invalide.").optional().or(z.literal("")),
  description: z.string().trim().max(4000).optional(),
  industry: z.string().trim().max(120).optional(),
  size: z.string().trim().max(60).optional(),
  countryId: z.string().optional(),
  cityName: z.string().trim().max(120).optional(),
  locations: z.string().trim().max(2000).optional(),
  modalities: z.string().trim().max(2000).optional(),
  selectionCriteria: z.string().trim().max(4000).optional(),
});
