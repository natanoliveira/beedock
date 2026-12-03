import type { PlatformSettings } from "@/generated/prisma/client";
import { appendPlatformAudit, diff } from "@/lib/audit";
import { db, withScope, type Tx } from "@/lib/db";
import { assertMaster, type PlatformActor } from "@/features/platform/service";
import { displayValue, PLATFORM_FIELDS, type PlatformValues } from "./placeholders";
import type { PlatformSettingsInput } from "./schemas";

const ID = "platform";

/** Linha única; sem linha = só o nome fantasia padrão. Leitura pública (rodapé), sem auditoria. */
export async function getPlatformSettings(): Promise<PlatformSettings | null> {
  return db.platformSettings.findUnique({ where: { id: ID } });
}

const valuesOf = (row: PlatformValues | null): Record<string, string | null> =>
  Object.fromEntries(PLATFORM_FIELDS.map(({ field }) => [field, row?.[field] ?? null]));

/** MASTER: grava os dados; auditoria só com os campos alterados, nenhum evento se nada mudou. */
export async function updatePlatformSettingsTx(
  tx: Tx,
  actor: PlatformActor,
  input: PlatformSettingsInput,
): Promise<void> {
  await assertMaster(actor, "platform.settings_update");
  const data = valuesOf(input as PlatformValues) as Record<string, string | null> & { tradeName: string };
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('platform_settings'))`;
  const current = await tx.platformSettings.findUnique({ where: { id: ID } });
  const before = current ? valuesOf(current) : {};
  const changes = diff(before, data);
  if (current && Object.keys(changes.after).length === 0) return;
  await tx.platformSettings.upsert({
    where: { id: ID },
    create: { ...data, updatedById: actor.userId },
    update: { ...data, updatedById: actor.userId },
  });
  await appendPlatformAudit(tx, actor, {
    action: "platform.settings_update",
    entityType: "PlatformSettings",
    entityId: ID,
    ...changes,
  });
}

export function updatePlatformSettings(actor: PlatformActor, input: PlatformSettingsInput): Promise<void> {
  return withScope({ platform: true }, (tx) => updatePlatformSettingsTx(tx, actor, input));
}

/** Linha do rodapé público: nome fantasia · razão social · CNPJ · Encarregado; vazios omitidos; null = nada salvo. */
export async function platformFooterLine(): Promise<string | null> {
  const s = await getPlatformSettings();
  if (!s) return null;
  const cnpj = displayValue("cnpj", s);
  const dpo = displayValue("dpoEmail", s);
  const parts = [
    displayValue("tradeName", s),
    displayValue("legalName", s),
    cnpj && `CNPJ ${cnpj}`,
    dpo && `Encarregado: ${dpo}`,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}
