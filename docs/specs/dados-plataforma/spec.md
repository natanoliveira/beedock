# Dados da plataforma — spec

Base: `analysis.md` (RN-01…RN-09).

## Requisitos
- RF-01 (RN-01): página `/plataforma/dados` (só MASTER, `requireMaster`) com formulário dos dados; item **"Dados"** no menu da plataforma (`PlatformNav`), depois de "Termos" (título da página: "Dados da plataforma").
- RF-02 (RN-02): campos e marcadores:

| Campo | Marcador | Regra |
|---|---|---|
| tradeName | `{{nome_fantasia}}` | obrigatório, 2–80, padrão "BeeDock" |
| legalName | `{{razao_social}}` | 2–150 |
| cnpj | `{{cnpj}}` | dígitos verificadores; guardado só dígitos, exibido formatado |
| address | `{{endereco}}` | até 200 |
| city | `{{cidade_uf}}` | até 80 (ex.: "Teresina/PI") |
| dpoName | `{{encarregado_nome}}` | 2–120 |
| dpoEmail | `{{encarregado_email}}` | e-mail |
| supportChannel | `{{suporte}}` | até 300 (canal e prazos) |
| supportWhatsapp | `{{suporte_whatsapp}}` | 10–11 dígitos; exibido `(85) 99999-9999` |
| commercialTerms | `{{condicoes_comerciais}}` | até 1000 |
| forum | `{{foro}}` | até 80 |

  Todos opcionais ao salvar (menos tradeName); obrigatoriedade só na publicação (RF-05).
- RF-03 (RN-03): `LEGAL_TEMPLATES` trocam `[PREENCHER: …]` pelos marcadores da tabela.
- RF-04 (RN-04): `publishLegalDocument` substitui os marcadores pelos valores formatados antes de gravar `content`.
- RF-05 (RN-05): publicar recusa (`FieldError("content")`) se houver: marcador de campo vazio, marcador fora da tabela (qualquer `{{…}}`), ou `[PREENCHER`. Mensagem lista os itens: "Preencha em Dados da plataforma: Razão social, CNPJ" / "Marcador desconhecido: {{x}}".
- RF-06 (RN-06): `/plataforma/termos` mostra por documento o aviso "Dados da plataforma mudaram depois da vN. Publique uma nova versão." quando `settings.updatedAt > current.publishedAt`.
- RF-07 (RN-09): `/plataforma/termos` mostra, acima dos editores, "Faltam para publicar: …" com link para `/plataforma/dados`, calculado sobre os marcadores dos rascunhos/versão em edição inicial.
- RF-08 (RN-07): rodapé público (`LegalLinks` no `AuthTemplate` e páginas `/termos`, `/privacidade`) mostra `nome fantasia · razão social · CNPJ 00.000.000/0000-00 · Encarregado: email`, omitindo vazios; nada salvo = rodapé como hoje.
- RF-09 (RN-08): salvar grava evento `platform.settings_update` na cadeia da plataforma, `before`/`after` só dos campos alterados (contatos mascarados como no resto da auditoria); nada mudou = não grava.

## Critérios de aceite
- CA-01: Dado MASTER, quando abre o menu da plataforma, então vê "Dados" e o link abre `/plataforma/dados`.
- CA-02: Dado usuário não MASTER, quando acessa `/plataforma/dados` ou chama a action, então é barrado como as demais páginas da plataforma.
- CA-03: Dado CNPJ inválido / e-mail inválido / WhatsApp com 9 dígitos, quando salva, então erro no campo e nada gravado.
- CA-04: Dado todos os dados preenchidos, quando publica o rascunho, então a versão gravada não contém `{{` e traz os valores formatados.
- CA-05: Dado razão social vazia e texto com `{{razao_social}}`, quando publica, então recusa citando "Razão social" e nenhuma versão é criada.
- CA-06: Dado texto com `{{qualquer}}` ou `[PREENCHER`, quando publica, então recusa citando o item.
- CA-07: Dado versão vigente publicada e dados alterados depois, quando abre `/plataforma/termos`, então vê o aviso de nova versão; sem alteração posterior, não vê.
- CA-08: Dado dados salvos, quando abre `/login`, `/termos` ou `/privacidade`, então o rodapé mostra os dados atuais; campo vazio não aparece.
- CA-09: Dado salvar com mudança, então existe `platform.settings_update` com só os campos alterados; salvar sem mudança não cria evento.

## Modelo de dados
```prisma
model PlatformSettings {
  id               String   @id @default("platform") // linha única
  tradeName        String   @default("BeeDock")
  legalName        String?
  cnpj             String?
  address          String?
  city             String?
  dpoName          String?
  dpoEmail         String?
  supportChannel   String?
  supportWhatsapp  String?
  commercialTerms  String?
  forum            String?
  updatedAt        DateTime @updatedAt
  updatedById      String?
}
```
- Sem RLS (dado da plataforma, lido no rodapé público). `beedock_app`: SELECT, INSERT, UPDATE (sem DELETE). `CHECK (id = 'platform')`.
- Migration nova; nenhuma alteração em `LegalDocument`.

## Contratos
- `features/platform-settings/` (ou `features/legal/settings.ts`):
  - `getPlatformSettings(): Promise<PlatformSettings | null>` (público, sem auditoria; usado no rodapé).
  - `updatePlatformSettings(actor, input)`: `assertMaster(actor, "platform.settings_update")`, upsert + `appendPlatformAudit` na mesma tx.
  - `fillLegalPlaceholders(content, settings): { content, missing: string[], unknown: string[] }` (função pura).
- Action `savePlatformSettingsAction(_prev, fd): FormState` (padrão `toFormState`, `fieldErrors` com nomes dos campos, `values` para repopular; `revalidatePath` de `/plataforma/dados`, `/plataforma/termos`, `/termos`, `/privacidade`, `/login`).

## Erros e permissões
- Não MASTER: `ForbiddenError` via `assertMaster` (auditado como negação, padrão da plataforma).
- Validação: `FieldError`/`fieldErrors` por campo; publicação: `FieldError("content", …)`.
- Leitura pública só dos campos do rodapé (nome fantasia, razão social, CNPJ, e-mail do encarregado).
