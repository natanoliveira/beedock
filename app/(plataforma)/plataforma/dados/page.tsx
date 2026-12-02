import type { Metadata } from "next";
import { PlatformSettingsForm } from "@/components/organisms/PlatformSettingsForm";
import { savePlatformSettingsAction } from "@/features/legal/actions";
import { displayValue, PLATFORM_FIELDS, type PlatformField } from "@/features/legal/placeholders";
import { getPlatformSettings } from "@/features/legal/settings";
import { requireMaster } from "@/lib/session";

export const metadata: Metadata = { title: "Dados da plataforma" };

export default async function DadosPage() {
  await requireMaster();
  const settings = await getPlatformSettings();
  const defaults = Object.fromEntries(
    PLATFORM_FIELDS.map(({ field }) => [
      field,
      settings ? displayValue(field, settings) : field === "tradeName" ? "BeeDock" : "",
    ]),
  );
  const markers = Object.fromEntries(PLATFORM_FIELDS.map(({ field, key }) => [field, `{{${key}}}`])) as Record<
    PlatformField,
    string
  >;
  return (
    <div className="grid max-w-4xl gap-5">
      <div className="grid gap-1">
        <h1 className="text-3xl leading-none font-black">Dados da plataforma</h1>
        <p className="text-muted-foreground text-sm">
          Usados nos termos e na política (ao publicar) e no rodapé das páginas públicas.
        </p>
      </div>
      <PlatformSettingsForm
        action={savePlatformSettingsAction}
        defaults={defaults}
        empty={!settings}
        markers={markers}
      />
    </div>
  );
}
