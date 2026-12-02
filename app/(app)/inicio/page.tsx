import type { Metadata } from "next";
import { HexMark } from "@/components/atoms/HexMark";
import { KpiCard } from "@/components/molecules/KpiCard";
import Link from "next/link";
import { QuickActions } from "@/components/organisms/QuickActions";
import { UpcomingDeliveries } from "@/components/organisms/UpcomingDeliveries";
import { countCustomersForReview } from "@/features/customers/service";
import { saveOrderAction } from "@/features/orders/actions";
import { amountToReceive, orderFormOptions, upcomingDeliveries } from "@/features/orders/queries";
import { toViewRow } from "@/features/orders/view";
import { saveTransactionAction } from "@/features/transactions/actions";
import { monthLabel, todayIn } from "@/features/transactions/period";
import { formOptions, monthSummary } from "@/features/transactions/service";
import { receiptUploadEnabled } from "@/features/transactions/storage";
import { requireTenant } from "@/lib/session";

export const metadata: Metadata = { title: "Início" };

export default async function InicioPage() {
  const ctx = await requireTenant();
  const [summary, options, orderOptions, receivable, upcoming, toReview] = await Promise.all([
    monthSummary(ctx),
    formOptions(ctx),
    orderFormOptions(ctx),
    amountToReceive(ctx),
    upcomingDeliveries(ctx),
    countCustomersForReview(ctx),
  ]);
  const { settings } = summary;
  const label = monthLabel(summary.month, settings.startDay);
  const today = todayIn(settings.timezone);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-extrabold md:text-3xl">{label.title}</h1>
        {label.range && <p className="text-muted-foreground">{label.range}</p>}
      </div>

      <section aria-label="Resumo do mês" className="grid grid-cols-2 gap-2.5 md:grid-cols-4 md:gap-4">
        <KpiCard label="Entrou" cents={summary.incomeCents} tone="income" />
        <KpiCard label="Saiu" cents={summary.expenseCents} tone="expense" />
        {summary.profitCents !== undefined && <KpiCard label="Sobrou" cents={summary.profitCents} tone="profit" />}
        <Link
          href="/pedidos?status=a-receber"
          aria-label="A receber hoje: ver pedidos com saldo"
          className="focus-visible:ring-ring/50 block rounded-lg outline-none focus-visible:ring-3"
        >
          <KpiCard label="A receber (hoje)" cents={receivable} tone="receivable" />
        </Link>
      </section>

      {toReview > 0 && (
        <Link
          href="/clientes?aba=revisar"
          className="bg-warning-soft border-warning/30 hover:border-warning focus-visible:ring-ring/50 flex min-h-11 items-center gap-3 rounded-lg border px-4 py-3 text-sm outline-none transition-colors focus-visible:ring-3"
        >
          <HexMark size="sm" />
          <span className="flex-1">
            <b className="text-warning">
              {toReview === 1 ? "1 cliente passou" : `${toReview} clientes passaram`} do prazo de retenção.
            </b>{" "}
            <span className="text-muted-foreground">Revise e anonimize quem não precisa mais ficar guardado (LGPD).</span>
          </span>
          <span aria-hidden className="font-bold">→</span>
        </Link>
      )}

      <QuickActions
        form={{
          categories: options.categories,
          paymentMethods: options.paymentMethods,
          today,
          uploadEnabled: receiptUploadEnabled(),
          saveAction: saveTransactionAction,
        }}
        order={{ options: orderOptions, today, saveAction: saveOrderAction }}
      />

      <section className="grid gap-3">
        <h2 className="text-base font-extrabold">Próximas entregas</h2>
        <UpcomingDeliveries items={upcoming.map((o) => toViewRow(o, today))} />
      </section>
    </div>
  );
}
