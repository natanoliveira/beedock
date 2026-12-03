import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: async () => null }));

const APP_URL = process.env.TEST_DATABASE_URL;
const OWNER_URL = process.env.TEST_DIRECT_URL;
const T = 60_000;

type Client = import("@/generated/prisma/client").PrismaClient;
type Actor = import("@/features/platform/service").PlatformActor;
type Tx = import("@/lib/db").Tx;

// Linha única global (id "platform"): tudo roda em tx revertida, nada fica gravado nem na cadeia.
describe.skipIf(!APP_URL || !OWNER_URL)("dados da plataforma: salvar, auditar e publicar com marcadores", () => {
  const suffix = Date.now().toString(36);
  const meta = { ip: "127.0.0.1", userAgent: "vitest", requestId: null };
  const ROLLBACK = new Error("rollback");
  let owner: Client;
  let settings: typeof import("@/features/legal/settings");
  let legal: typeof import("@/features/legal/service");
  let scope: (typeof import("@/lib/db"))["withScope"];
  let perms: typeof import("@/lib/permissions");
  let master: Actor;
  let user: Actor;
  const userIds: string[] = [];

  const full = {
    tradeName: "BeeDock",
    legalName: `Bee Tecnologia ${suffix}`,
    cnpj: "11222333000181",
    city: "Fortaleza/CE",
    dpoName: "Maria",
    dpoEmail: `dpo-${suffix}@teste.local`,
    supportChannel: "WhatsApp, dias úteis",
    commercialTerms: "Sem cobrança no piloto.",
    forum: "Fortaleza/CE",
  };

  const inTx = async (fn: (tx: Tx) => Promise<void>) =>
    expect(
      scope({ platform: true }, async (tx) => {
        await fn(tx);
        throw ROLLBACK;
      }),
    ).rejects.toBe(ROLLBACK);

  const events = (tx: Tx) =>
    tx.auditLog.findMany({ where: { action: "platform.settings_update", userId: master.userId } });

  beforeAll(async () => {
    process.env.DATABASE_URL = APP_URL;
    process.env.AUTH_SECRET ??= "x".repeat(32);
    process.env.AUTH_URL ??= "http://localhost:3004";
    process.env.BLOB_READ_WRITE_TOKEN ??= "test";
    const { PrismaNeon } = await import("@prisma/adapter-neon");
    const { PrismaClient } = await import("@/generated/prisma/client");
    owner = new PrismaClient({ adapter: new PrismaNeon({ connectionString: OWNER_URL! }) });
    ({ withScope: scope } = await import("@/lib/db"));
    settings = await import("@/features/legal/settings");
    legal = await import("@/features/legal/service");
    perms = await import("@/lib/permissions");
    const m = await owner.user.create({
      data: { name: "Master D", email: `master-dados-${suffix}@teste.local`, platformRole: "MASTER" },
    });
    const u = await owner.user.create({ data: { name: "User D", email: `user-dados-${suffix}@teste.local` } });
    userIds.push(m.id, u.id);
    master = { userId: m.id, userName: m.name, role: null, organizationId: null, meta, isMaster: true };
    user = { userId: u.id, userName: u.name, role: null, organizationId: null, meta, isMaster: false };
  }, T);

  afterAll(async () => {
    if (!owner) return;
    expect(await owner.legalDocument.count({ where: { content: { contains: suffix } } })).toBe(0);
    expect(await owner.platformSettings.count({ where: { legalName: { contains: suffix } } })).toBe(0);
    await owner.user.deleteMany({ where: { id: { in: userIds } } });
    await owner.$disconnect();
  }, T);

  it(
    "USER não salva os dados (CA-02)",
    async () => {
      await inTx(async (tx) => {
        await expect(settings.updatePlatformSettingsTx(tx, user, full)).rejects.toBeInstanceOf(perms.ForbiddenError);
      });
    },
    T,
  );

  it(
    "auditoria só com o diff, contatos mascarados; salvar igual não grava evento (CA-09)",
    async () => {
      await inTx(async (tx) => {
        const base = (await events(tx)).length;
        await settings.updatePlatformSettingsTx(tx, master, full);
        await settings.updatePlatformSettingsTx(tx, master, { ...full, forum: "Recife/PE" });
        const evs = await events(tx);
        expect(evs).toHaveLength(base + 2);
        const last = evs.at(-1)!;
        expect(last.before).toEqual({ forum: "Fortaleza/CE" });
        expect(last.after).toEqual({ forum: "Recife/PE" });
        expect(JSON.stringify(evs.at(-2)!.after)).not.toContain(full.dpoEmail);
        await settings.updatePlatformSettingsTx(tx, master, { ...full, forum: "Recife/PE" });
        expect(await events(tx)).toHaveLength(base + 2);
      });
    },
    T,
  );

  it(
    "publica trocando os marcadores pelos valores formatados (CA-04)",
    async () => {
      await inTx(async (tx) => {
        await settings.updatePlatformSettingsTx(tx, master, full);
        const { id } = await legal.publishLegalDocumentTx(tx, master, {
          type: "TERMS",
          content: `Operado por {{razao_social}}, CNPJ {{cnpj}}, foro {{foro}}.`,
        });
        const doc = await tx.legalDocument.findUniqueOrThrow({ where: { id } });
        expect(doc.content).not.toContain("{{");
        expect(doc.content).toBe(`Operado por ${full.legalName}, CNPJ 11.222.333/0001-81, foro Fortaleza/CE.`);
      });
    },
    T,
  );

  it(
    "recusa marcador de campo vazio, desconhecido ou [PREENCHER sem criar versão (CA-05/06)",
    async () => {
      await inTx(async (tx) => {
        await settings.updatePlatformSettingsTx(tx, master, { ...full, legalName: undefined });
        const count = () => tx.legalDocument.count({ where: { type: "TERMS" } });
        const before = await count();
        const publish = (content: string) => legal.publishLegalDocumentTx(tx, master, { type: "TERMS", content });
        await expect(publish(`Operado por {{razao_social}} ${suffix}.`)).rejects.toThrow(/Razão social/);
        await expect(publish(`Texto com {{x}} ${suffix}.`)).rejects.toThrow(/Marcador desconhecido: \{\{x\}\}/);
        await expect(publish(`Texto com [PREENCHER: algo] ${suffix}.`)).rejects.toThrow(/PREENCHER/);
        expect(await count()).toBe(before);
      });
    },
    T,
  );
});
