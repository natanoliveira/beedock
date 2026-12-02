# Dados da plataforma — tarefas

Uma por vez; parar e reportar entre tasks.

- [x] T1 — Schema e migration (RF-02 modelo)
  - Arquivos: `prisma/schema.prisma`, `prisma/migrations/20261202000000_platform_settings/migration.sql`
  - Pronto: `prisma validate` ok; SQL com CHECK de linha única e `REVOKE DELETE`; aplicada no dev (usuário confirma qual banco)
- [ ] T2 — Marcadores puros (RF-03/04/05) [P com T1]
  - Arquivos: `features/legal/placeholders.ts`, `features/legal/placeholders.test.ts`
  - Pronto: teste unitário cobre preenchido, campo vazio (CA-05), desconhecido e `[PREENCHER` (CA-06), formatação CNPJ/WhatsApp
- [ ] T3 — Salvar dados (RF-02, RF-09) — dep. T1
  - Arquivos: `features/legal/schemas.ts`, `features/legal/settings.ts`, `features/legal/actions.ts`
  - Pronto: zod com erros por campo (CA-03); upsert + auditoria só do diff, sem evento se nada mudou (CA-09); não-MASTER barrado (CA-02)
- [ ] T4 — Publicar com marcadores + overview (RF-04/05/06/07) — dep. T2, T3
  - Arquivos: `features/legal/service.ts`, `features/legal/templates.ts`
  - Pronto: versão gravada sem `{{` (CA-04); recusa lista faltantes (CA-05/06); overview traz `settingsUpdatedAt` e `missing`
- [ ] T5 — Página, formulário e menu (RF-01) — dep. T3
  - Arquivos: `app/(plataforma)/plataforma/dados/page.tsx`, `components/organisms/PlatformSettingsForm/`, `components/organisms/PlatformNav/index.tsx`
  - Pronto: item "Dados" no menu (CA-01); salvar repopula e mostra erros; preview em `previews/` antes
- [ ] T6 — Avisos em /plataforma/termos (RF-06/07) — dep. T4
  - Arquivos: `app/(plataforma)/plataforma/termos/page.tsx`, `components/organisms/LegalPublisher/`
  - Pronto: "Faltam para publicar" com link; aviso de nova versão só quando dados mudaram depois (CA-07)
- [ ] T7 — Rodapé público (RF-08) — dep. T3
  - Arquivos: `components/molecules/LegalLinks/index.tsx`, `components/templates/AuthTemplate`, `app/(public)/_components/PublicLegalPage.tsx`
  - Pronto: login/termos/privacidade mostram os dados atuais, omitindo vazios (CA-08)
- [ ] T8 — Teste de integração (CA-02, CA-04/05/06, CA-09) — dep. T3, T4
  - Arquivos: `tests/platform-settings.test.ts`
  - Pronto: passa no banco de teste (precisa do branch Neon de teste; não rodar em produção)

Cobertura: RF-01 T5 · RF-02 T1/T3 · RF-03 T2/T4 · RF-04 T2/T4 · RF-05 T2/T4 · RF-06 T4/T6 · RF-07 T4/T6 · RF-08 T7 · RF-09 T3 · CA-01 T5 · CA-02 T3/T8 · CA-03 T3 · CA-04..06 T2/T4/T8 · CA-07 T6 · CA-08 T7 · CA-09 T3/T8.
