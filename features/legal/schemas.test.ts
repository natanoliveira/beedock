import { describe, expect, it } from "vitest";
import { fillLegalPlaceholders } from "./placeholders";
import { acceptTermsSchema, publishLegalSchema } from "./schemas";
import { LEGAL_TEMPLATES } from "./templates";

describe("publishLegalSchema", () => {
  it("rejeita marcador [PREENCHER", () => {
    const r = publishLegalSchema.safeParse({ type: "TERMS", content: "Texto completo [PREENCHER: x] fim" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("Substitua os trechos [PREENCHER …] antes de publicar.");
  });
  it("rejeita só espaços", () => {
    const r = publishLegalSchema.safeParse({ type: "TERMS", content: "   " });
    expect(r.error?.issues[0].message).toBe("Mínimo de 10 caracteres.");
  });
  it("aceita texto válido", () => {
    expect(publishLegalSchema.safeParse({ type: "PRIVACY", content: "Texto válido e completo." }).success).toBe(true);
  });
  it.each(["TERMS", "PRIVACY"] as const)("modelo %s só usa marcadores conhecidos e exige os dados", (type) => {
    const r = fillLegalPlaceholders(LEGAL_TEMPLATES[type], {});
    expect(r.unknown).toEqual([]);
    expect(r.missing).toContain("Razão social");
  });
});

describe("acceptTermsSchema", () => {
  it("1 a 2 ids", () => {
    expect(acceptTermsSchema.safeParse([]).success).toBe(false);
    expect(acceptTermsSchema.safeParse(["a", "b", "c"]).success).toBe(false);
    expect(acceptTermsSchema.safeParse(["a"]).success).toBe(true);
  });
});
