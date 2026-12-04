import { z } from "zod";

export const offerSchema = z.object({
  title: z.string().trim().min(3, "L'intitulé est requis.").max(160),
  domain: z.string().trim().min(1, "Le domaine est requis.").max(120),
  description: z.string().trim().min(20, "La description est requise.").max(8000),
  requiredProfile: z.string().trim().max(4000).optional(),
  countryId: z.string().min(1, "Le pays est requis."),
  cityName: z.string().trim().max(120).optional(),
  locationText: z.string().trim().max(160).optional(),
  duration: z.string().trim().min(1, "La durée est requise.").max(80),
  durationWeeks: z.coerce.number().int().min(1).max(260).optional(),
  startDate: z.string().optional(),
  deadline: z.string().min(1, "La date limite est requise."),
  paid: z.boolean(),
  salaryAmount: z.coerce.number().min(0).max(10_000_000).optional(),
  salaryCurrency: z.string().trim().max(3).optional(),
  type: z.enum(["ONSITE", "REMOTE", "HYBRID"]),
  level: z.enum(["HIGH_SCHOOL", "BACHELOR", "MASTER", "ENGINEERING", "PHD", "OTHER"]),
  submitForReview: z.boolean().optional(),
});

export const candidateStatusSchema = z.object({
  applicationId: z.string().min(1),
  status: z.enum([
    "SENT",
    "IN_REVIEW",
    "PRESELECTED",
    "INTERVIEW",
    "ACCEPTED",
    "REFUSED",
  ]),
});
