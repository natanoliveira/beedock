import { describe, expect, it } from "vitest";
import { fillLegalPlaceholders } from "./placeholders";

const full = {
  tradeName: "BeeDock",
  legalName: "Bee Tecnologia Ltda",
  cnpj: "11222333000181",
  supportWhatsapp: "85988887777",
  dpoEmail: "dpo@beedock.com.br",
};

describe("fillLegalPlaceholders", () => {
  it("preenche e formata CNPJ e WhatsApp", () => {
    const r = fillLegalPlaceholders(
      "{{nome_fantasia}} é {{razao_social}}, CNPJ {{cnpj}}. Suporte {{suporte_whatsapp}}, {{encarregado_email}}.",
      full,
    );
    expect(r).toEqual({
      content: "BeeDock é Bee Tecnologia Ltda, CNPJ 11.222.333/0001-81. Suporte (85) 98888-7777, dpo@beedock.com.br.",
      missing: [],
      unknown: [],
    });
  });

  it("campo vazio usado no texto vira faltante, uma vez por rótulo", () => {
    const r = fillLegalPlaceholders("{{razao_social}} e de novo {{razao_social}}; foro {{foro}}", { legalName: " " });
    expect(r.missing).toEqual(["Razão social", "Foro"]);
    expect(r.content).toContain("{{razao_social}}");
  });

  it("marcador desconhecido, com espaço ou maiúscula, e [PREENCHER são recusados", () => {
    const r = fillLegalPlaceholders("{{x}} {{ cnpj }} {{CNPJ}} [PREENCHER: algo]", full);
    expect(r.unknown).toEqual(["{{x}}", "{{ cnpj }}", "{{CNPJ}}", "[PREENCHER …]"]);
    expect(r.missing).toEqual([]);
  });

  it("campo não usado no texto não é exigido", () => {
    expect(fillLegalPlaceholders("Sem marcadores.", {})).toEqual({ content: "Sem marcadores.", missing: [], unknown: [] });
  });
});
