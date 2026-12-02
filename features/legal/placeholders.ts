import { formatPhone } from "@/lib/phone";
import { LEGAL_PLACEHOLDER } from "./schemas";

/** Campos da plataforma que entram nos termos; a chave do marcador é o que o MASTER vê no texto: {{razao_social}}. */
export const PLATFORM_FIELDS = [
  { field: "tradeName", key: "nome_fantasia", label: "Nome fantasia" },
  { field: "legalName", key: "razao_social", label: "Razão social" },
  { field: "cnpj", key: "cnpj", label: "CNPJ" },
  { field: "address", key: "endereco", label: "Endereço" },
  { field: "city", key: "cidade_uf", label: "Cidade/UF" },
  { field: "dpoName", key: "encarregado_nome", label: "Nome do encarregado" },
  { field: "dpoEmail", key: "encarregado_email", label: "E-mail do encarregado" },
  { field: "supportChannel", key: "suporte", label: "Canal de suporte" },
  { field: "supportWhatsapp", key: "suporte_whatsapp", label: "WhatsApp de suporte" },
  { field: "commercialTerms", key: "condicoes_comerciais", label: "Condições comerciais" },
  { field: "forum", key: "foro", label: "Foro" },
] as const;

export type PlatformField = (typeof PLATFORM_FIELDS)[number]["field"];
export type PlatformValues = Partial<Record<PlatformField, string | null>>;

export const formatCnpj = (digits: string) =>
  digits.length === 14 ? digits.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5") : digits;

/** Valor como aparece no texto publicado e no rodapé; vazio = "". */
export function displayValue(field: PlatformField, values: PlatformValues): string {
  const v = values[field]?.trim() ?? "";
  if (!v) return "";
  if (field === "cnpj") return formatCnpj(v);
  if (field === "supportWhatsapp") return formatPhone(v);
  return v;
}

const MARKER = /\{\{([^{}]*)\}\}/g;

/**
 * Troca {{chave}} pelos valores. `missing` = rótulos de campos usados no texto e vazios; `unknown` = marcadores fora da
 * tabela (inclui variações de espaço/maiúscula) e o rascunho antigo [PREENCHER …]. Publicar só se ambos vazios.
 */
export function fillLegalPlaceholders(
  content: string,
  values: PlatformValues,
): { content: string; missing: string[]; unknown: string[] } {
  const missing = new Set<string>();
  const unknown = new Set<string>();
  const filled = content.replace(MARKER, (whole, key: string) => {
    const def = PLATFORM_FIELDS.find((f) => f.key === key);
    if (!def) {
      unknown.add(whole);
      return whole;
    }
    const value = displayValue(def.field, values);
    if (!value) missing.add(def.label);
    return value || whole;
  });
  if (content.includes(LEGAL_PLACEHOLDER)) unknown.add(`${LEGAL_PLACEHOLDER} …]`);
  return { content: filled, missing: [...missing], unknown: [...unknown] };
}
