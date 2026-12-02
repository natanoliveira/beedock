import { z } from "zod";
import { isValidCnpj, onlyDigits } from "@/lib/document";

export const LEGAL_PLACEHOLDER = "[PREENCHER";

export const publishLegalSchema = z.object({
  type: z.enum(["TERMS", "PRIVACY"]),
  content: z
    .string()
    .trim()
    .min(10, "Mínimo de 10 caracteres.")
    .max(100_000, "Máximo de 100.000 caracteres.")
    .refine((c) => !c.includes(LEGAL_PLACEHOLDER), "Substitua os trechos [PREENCHER …] antes de publicar."),
});
export type PublishLegalInput = z.infer<typeof publishLegalSchema>;

export const acceptTermsSchema = z.array(z.string().min(1)).min(1).max(2);

// Dados da plataforma: vazio = sem valor (null); obrigatoriedade só na publicação (marcadores).
const opt = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), schema.optional());
const text = (min: number, max: number) =>
  opt(z.string().trim().min(min, `Mínimo de ${min} caracteres.`).max(max, `Máximo de ${max} caracteres.`));

export const platformSettingsSchema = z.object({
  tradeName: z.string().trim().min(2, "Informe o nome fantasia.").max(80, "Máximo de 80 caracteres."),
  legalName: text(2, 150),
  cnpj: opt(z.string().transform(onlyDigits).refine(isValidCnpj, "CNPJ inválido.")),
  address: text(1, 200),
  city: text(2, 80),
  dpoName: text(2, 120),
  dpoEmail: opt(z.string().trim().toLowerCase().pipe(z.email("E-mail inválido."))),
  supportChannel: text(2, 300),
  supportWhatsapp: opt(
    z.string().transform(onlyDigits).refine((d) => d.length === 10 || d.length === 11, "WhatsApp inválido: use DDD + número."),
  ),
  commercialTerms: text(2, 1000),
  forum: text(2, 80),
});
export type PlatformSettingsInput = z.infer<typeof platformSettingsSchema>;
