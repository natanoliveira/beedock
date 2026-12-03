import type { FormState } from "@/lib/form-state";

export type LegalPublisherProps = {
  type: "TERMS" | "PRIVACY";
  title: string;
  current: { version: number; publishedAt: Date } | null;
  acceptedCount: number;
  activeUsers: number;
  history: { version: number; publishedAt: Date }[];
  /** Texto vigente, ou o modelo quando não há versão. */
  initialContent: string;
  /** Rascunho com {{marcadores}}, para recomeçar quando há versão vigente (texto já preenchido). */
  template: string;
  /** Dados da plataforma alterados depois da versão vigente. */
  staleData: boolean;
  publishAction: (prev: FormState, fd: FormData) => Promise<FormState>;
};
