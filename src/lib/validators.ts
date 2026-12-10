import { z } from "zod";
import { isSafeUrl } from "@/lib/utils";

export const adminLinkSchema = z.object({
  tier: z.enum(["visitor", "premium"]),
  hostName: z.string().trim().min(1).max(80),
  label: z.string().trim().max(140).optional().default(""),
  url: z
    .string()
    .trim()
    .min(4)
    .refine((u) => isSafeUrl(u), "URL de descarga inválida (usa https://)"),
  isActive: z.boolean().optional().default(true),
});

export const adminPostSchema = z.object({
  title: z.string().trim().min(2, "Título obligatorio").max(220),
  slug: z.string().trim().max(180).optional(),
  section: z.enum([
    "juegos-windows",
    "juegos-android",
    "navegador",
    "programas-windows",
    "programas-linux",
    "aplicaciones-android",
    "sistemas-operativos",
  ]),
  platform: z.string().trim().min(2, "Plataforma obligatoria").max(120),
  coverUrl: z
    .string()
    .trim()
    .min(1, "Imagen de portada obligatoria")
    .refine((u) => isSafeUrl(u), "URL de portada inválida"),
  primaryCategory: z
    .string()
    .trim()
    .min(1, "Categoría principal obligatoria")
    .max(80),
  secondaryCategories: z.array(z.string()).optional().default([]),
  version: z.string().trim().min(1, "Versión obligatoria").max(80),
  language: z.string().trim().min(1, "Idioma obligatorio").max(120),
  fileSize: z.string().trim().min(1, "Tamaño obligatorio").max(60),
  shortSummary: z.string().trim().max(500).optional().default(""),
  description: z.string().trim().min(5, "Descripción obligatoria").max(15000),
  requirements: z
    .object({
      os: z.string().trim().optional().default(""),
      processor: z.string().trim().optional().default(""),
      ram: z.string().trim().optional().default(""),
      graphics: z.string().trim().optional().default(""),
      directx: z.string().trim().optional().default(""),
      storage: z.string().trim().optional().default(""),
      notes: z.string().trim().optional().default(""),
    })
    .optional()
    .default({
      os: "",
      processor: "",
      ram: "",
      graphics: "",
      directx: "",
      storage: "",
      notes: "",
    }),
  gallery: z.array(z.string().trim()).optional().default([]),
  trailerUrl: z.string().trim().optional().nullable(),
  gameplayUrl: z.string().trim().optional().nullable(),
  downloadTutorialUrl: z.string().trim().optional().nullable(),
  downloadInstructions: z.string().trim().optional().nullable(),
  installTutorialUrl: z.string().trim().optional().nullable(),
  installInstructions: z.string().trim().optional().nullable(),
  browserGameUrl: z.string().trim().optional().nullable(),
  featured: z.boolean().optional().default(false),
  status: z.enum(["published", "draft"]).optional().default("published"),
  links: z.array(adminLinkSchema).optional().default([]),
});
