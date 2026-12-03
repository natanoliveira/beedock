import type { ReactNode } from "react";

export type AuthTemplateProps = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  footer?: string;
  /** Dados da plataforma no rodapé (nome · razão social · CNPJ · encarregado). */
  platformLine?: string | null;
  children: ReactNode;
};
