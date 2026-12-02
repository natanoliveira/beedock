# Dados da plataforma — plano

Base: `spec.md` (RF-01…RF-09, CA-01…CA-09).

## Arquivos
| Camada | Arquivo | O quê |
|---|---|---|
| Banco | `prisma/schema.prisma` | model `PlatformSettings` (RF-02) |
| Banco | `prisma/migrations/20261202000000_platform_settings/migration.sql` | CREATE TABLE + `CHECK (id = 'platform')` + `REVOKE DELETE ... FROM beedock_app` (default privileges dão DELETE) |
| Domínio | `features/legal/placeholders.ts` (+ `.test.ts`) | tabela campo↔marcador↔rótulo, formatação (CNPJ, WhatsApp), `fillLegalPlaceholders` puro (RF-04, RF-05) |
| Domínio | `features/legal/settings.ts` | `getPlatformSettings`, `updatePlatformSettings` (assertMaster + upsert + `appendPlatformAudit` só diff) (RF-09) |
| Domínio | `features/legal/schemas.ts` | `platformSettingsSchema` (zod, RF-02); publish segue validando `[PREENCHER` |
| Domínio | `features/legal/service.ts` | `publishLegalDocumentTx` preenche marcadores, recusa faltantes/desconhecidos (RF-04/05); `legalOverview` devolve `settingsUpdatedAt` e `missing` (RF-06/07) |
| Domínio | `features/legal/actions.ts` | `savePlatformSettingsAction` (RF-01) |
| Domínio | `features/legal/templates.ts` | `[PREENCHER]` → marcadores (RF-03) |
| UI | `components/organisms/PlatformSettingsForm/` | formulário (FormField/AppInput, padrão LegalPublisher) |
| UI | `app/(plataforma)/plataforma/dados/page.tsx` | página (requireMaster) (RF-01) |
| UI | `components/organisms/PlatformNav` | item "Dados" (RF-01) |
| UI | `app/(plataforma)/plataforma/termos/page.tsx` + `LegalPublisher` | "Faltam para publicar" + aviso de nova versão (RF-06/07) |
| UI | `components/molecules/LegalLinks` + chamadores (`AuthTemplate`, `PublicLegalPage`) | linha de identificação (RF-08) |
| Testes | `tests/platform-settings.test.ts` | integração: permissão, auditoria diff, publish com marcadores (CA-02, CA-04/05/06, CA-09) — roda só com banco de teste |

## Ordem
1. Schema + migration → 2. placeholders puro + teste → 3. settings/schemas/action → 4. publish/overview → 5. templates → 6. página + form + menu → 7. termos (avisos) → 8. rodapé → 9. teste integração → build/review.

## Migration
- Aditiva (tabela nova), sem backfill: linha criada no primeiro salvar (upsert). Leitura sem linha = padrões (nome fantasia "BeeDock").
- Dev: `prisma migrate dev`. Prod: `prisma migrate deploy` com `DIRECT_URL` de prod (usuário roda).

## Riscos
- Rodapé público lê o banco em toda página de login/termos: 1 `findUnique` por PK; páginas já dinâmicas (nonce).
- Auditoria da plataforma: contatos mascarados pelo `PII_KEYS` (`email`, `phone`…) — `dpoEmail`/`supportWhatsapp` casam o regex (`email`, `whatsapp`).
- Versões já publicadas com texto manual não são alteradas.

## Rollback
- Código: reverter commit. Banco: migration nova `DROP TABLE "PlatformSettings"` (nada depende dela; versões publicadas já têm texto preenchido).
