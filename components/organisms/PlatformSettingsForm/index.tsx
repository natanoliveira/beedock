"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { toast } from "sonner";
import { AppButton } from "@/components/atoms/AppButton";
import { AppLabel } from "@/components/atoms/AppLabel";
import { FormField } from "@/components/molecules/FormField";

type PlatformField =
  | "tradeName"
  | "legalName"
  | "cnpj"
  | "address"
  | "city"
  | "dpoName"
  | "dpoEmail"
  | "supportChannel"
  | "supportWhatsapp"
  | "commercialTerms"
  | "forum";

type FormState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, unknown>;
};

type Props = {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  /** Valores já formatados para exibição (CNPJ, WhatsApp). */
  defaults: Partial<Record<PlatformField, string>>;
  empty: boolean;
  /** Marcador de cada campo nos termos, ex.: {{razao_social}}. */
  markers: Record<PlatformField, string>;
};

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="bg-card grid gap-4 rounded-xl border p-4 md:p-5">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden>
        <h2 className="text-lg leading-tight font-extrabold">{title}</h2>
        {hint && <p className="text-muted-foreground text-sm">{hint}</p>}
      </div>
      <div className="grid gap-4 md:grid-cols-2">{children}</div>
    </fieldset>
  );
}

export function PlatformSettingsForm({ action, defaults, empty, markers }: Props) {
  const marker = (k: PlatformField) => markers[k];
  const [state, formAction, pending] = useActionState(action, {});
  const formRef = useRef<HTMLFormElement>(null);
  const val = (k: PlatformField) => String(state.values?.[k] ?? defaults[k] ?? "");
  const err = (k: PlatformField) => state.fieldErrors?.[k];

  useEffect(() => {
    if (state.ok) toast.success("Dados salvos.");
    if (state.error) toast.error(state.error);
    if (state.fieldErrors) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  const f = (name: PlatformField, label: string, extra: Partial<React.ComponentProps<typeof FormField>> = {}) => (
    <FormField
      key={`${name}-${val(name)}`}
      label={label}
      name={name}
      defaultValue={val(name)}
      error={err(name)}
      hint={marker(name)}
      autoComplete="off"
      {...extra}
    />
  );

  const area = (name: PlatformField, label: string, maxLength: number) => (
    <div className="grid gap-1.5 md:col-span-2">
      <AppLabel htmlFor={name}>{label}</AppLabel>
      <textarea
        key={`${name}-${val(name)}`}
        id={name}
        name={name}
        rows={3}
        maxLength={maxLength}
        defaultValue={val(name)}
        aria-invalid={err(name) ? true : undefined}
        aria-describedby={err(name) ? `${name}-error` : `${name}-hint`}
        className="bg-background focus-visible:border-ring focus-visible:ring-ring/50 rounded-lg border-2 px-3.5 py-2.5 text-base outline-none focus-visible:ring-3"
      />
      {err(name) ? (
        <p id={`${name}-error`} role="alert" className="text-destructive text-sm">
          {err(name)}
        </p>
      ) : (
        <p id={`${name}-hint`} className="text-muted-foreground font-mono text-xs">
          {marker(name)}
        </p>
      )}
    </div>
  );

  return (
    <form ref={formRef} action={formAction} noValidate className="grid gap-4">
      {empty && (
        <p className="bg-warning-soft border-warning/30 rounded-xl border px-4 py-3 text-sm">
          Nada salvo ainda. Preencha e salve; depois publique os textos em Termos.
        </p>
      )}
      {state.fieldErrors && (
        <p role="alert" className="bg-expense-soft text-expense rounded-lg px-3 py-2.5 text-sm font-bold">
          Corrija os campos destacados.
        </p>
      )}

      <Section title="Empresa" hint="Quem opera o BeeDock.">
        {f("tradeName", "Nome fantasia *", { required: true })}
        {f("legalName", "Razão social")}
        {f("cnpj", "CNPJ", { inputMode: "numeric" })}
        {f("city", "Cidade/UF")}
        <div className="md:col-span-2">{f("address", "Endereço")}</div>
      </Section>

      <Section title="Encarregado (DPO)" hint="Contato para pedidos de titulares (LGPD).">
        {f("dpoName", "Nome")}
        {f("dpoEmail", "E-mail", { type: "email", inputMode: "email" })}
      </Section>

      <Section title="Suporte">
        {area("supportChannel", "Canal e prazos", 300)}
        {f("supportWhatsapp", "WhatsApp", { type: "tel", inputMode: "tel" })}
      </Section>

      <Section title="Contrato">
        {area("commercialTerms", "Condições comerciais", 1000)}
        {f("forum", "Foro (comarca/UF)")}
      </Section>

      <div className="bg-background/95 sticky bottom-0 -mx-4 border-t px-4 py-3 pb-[max(env(safe-area-inset-bottom),12px)] backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:p-0">
        <AppButton type="submit" size="lg" disabled={pending} className="w-full md:w-auto">
          {pending ? "Salvando…" : "Salvar alterações"}
        </AppButton>
      </div>
    </form>
  );
}
