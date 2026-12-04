import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Adresse e-mail invalide.");
const password = z
  .string()
  .min(8, "Le mot de passe doit contenir au moins 8 caractères.")
  .max(72, "Le mot de passe est trop long.");

export const registerStudentSchema = z
  .object({
    firstName: z.string().trim().min(1, "Le prénom est requis.").max(80),
    lastName: z.string().trim().min(1, "Le nom est requis.").max(80),
    email,
    password,
    confirmPassword: z.string(),
    countryId: z.string().optional(),
    cityId: z.string().optional(),
    consent: z.literal("on", { message: "Vous devez accepter les conditions." }),
    locale: z.string().default("fr"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Les mots de passe ne correspondent pas.",
  });

export const registerCompanySchema = z
  .object({
    companyName: z.string().trim().min(1, "Le nom de l'entreprise est requis.").max(160),
    email,
    password,
    confirmPassword: z.string(),
    countryId: z.string().optional(),
    cityId: z.string().optional(),
    consent: z.literal("on", { message: "Vous devez accepter les conditions." }),
    locale: z.string().default("fr"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Les mots de passe ne correspondent pas.",
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Le mot de passe est requis."),
  locale: z.string().default("fr"),
});

export const forgotPasswordSchema = z.object({
  email,
  locale: z.string().default("fr"),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(10),
    password,
    confirmPassword: z.string(),
    locale: z.string().default("fr"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Les mots de passe ne correspondent pas.",
  });

export const resendVerificationSchema = z.object({
  email,
  locale: z.string().default("fr"),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(10),
  locale: z.string().default("fr"),
});
