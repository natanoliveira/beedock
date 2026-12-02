import type { PlatformSettings } from "@/generated/prisma/client";
import { appendPlatformAudit, diff } from "@/lib/audit";
import { db, withScope } from "@/lib/db";
import { assertMaster, type PlatformActor } from "@/features/platform/service";
import { PLATFORM_FIELDS, type PlatformValues } from "./placeholders";
import type { PlatformSettingsInput } from "./schemas";

const ID = "platform";

/** Linha única; sem linha = só o nome fantasia padrão. Leitura pública (rodapé), sem auditoria. */
export async function getPlatformSettings(): Promise<PlatformSettings | null> {
  return db.platformSettings.findUnique({ where: { id: ID } });
}

const valuesOf = (row: PlatformValues | null): Record<string, string | null> =>
  Object.fromEntries(PLATFORM_FIELDS.map(({ field }) => [field, row?.[field] ?? null]));

/** MASTER: grava os dados; auditoria só com os campos alterados, nenhum evento se nada mudou. */
export async function updatePlatformSettings(actor: PlatformActor, input: PlatformSettingsInput): Promise<void> {
  await assertMaster(actor, "platform.settings_update");
  const data = valuesOf(input as PlatformValues) as Record<string, string | null> & { tradeName: string };
  await withScope({ platform: true }, async (tx) => {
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
  });
}
