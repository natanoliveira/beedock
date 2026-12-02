# Dados da plataforma — análise

## Objetivo
MASTER preenche num formulário os dados que hoje são `[PREENCHER]` nos rascunhos legais. Os textos usam marcadores; ao publicar, os marcadores viram os valores. Rodapé público mostra os dados atuais.

## Contexto atual
- `features/legal/templates.ts`: rascunhos com `[PREENCHER: ...]`, usados só como conteúdo inicial em `/plataforma/termos` (`LegalPublisher`).
- `LegalDocument` (type, version, content, publishedAt): imutável; `LegalAcceptance` liga aceite à versão. Nova versão = novo aceite (`/aceite`).
- `LegalLinks` no `AuthTemplate` e `AppShellTemplate`; páginas públicas `/termos` e `/privacidade` (`PublicLegalPage`).
- Plataforma não tem tabela de configurações; sem RLS de tenant (dados da plataforma).

## Regras de negócio
- RN-01: Só MASTER lê/edita os dados em `/plataforma/dados` (item "Dados da plataforma" no menu da plataforma).
- RN-02: Campos: nome fantasia (padrão "BeeDock"), razão social, CNPJ, endereço completo, cidade/UF, encarregado (nome, e-mail), canal de suporte e prazos (texto), WhatsApp de suporte, condições comerciais (texto), foro (comarca/UF).
- RN-03: Textos dos rascunhos usam marcadores `{{chave}}` (ex.: `{{razao_social}}`) no lugar de `[PREENCHER]`.
- RN-04: Ao publicar, cada marcador é trocado pelo valor atual; o conteúdo gravado na versão já vem preenchido e fica imutável (o aceito é exatamente o lido).
- RN-05: Publicar é recusado se o texto tiver marcador de campo vazio, marcador desconhecido ou `[PREENCHER` restante (erro diz quais).
- RN-06: Salvar os dados não republica. Se os dados mudaram depois da versão vigente de um documento, `/plataforma/termos` avisa "dados mudaram desde a vN — publique nova versão".
- RN-07: Rodapé público (login, `/termos`, `/privacidade`) mostra os dados atuais: nome fantasia · razão social · CNPJ · encarregado (e-mail). Campos vazios são omitidos; sem dados = rodapé atual.
- RN-08: Toda alteração dos dados é auditada (cadeia da plataforma), com before/after dos campos alterados.
- RN-09: `/plataforma/termos` lista os dados que faltam para publicar, com link para `/plataforma/dados`.

## Decisões tomadas
- Substituir ao publicar (não ao exibir) — integridade do aceite.
- Formulário em página própria `/plataforma/dados`.
- Mudança de dado só avisa; nenhuma republicação automática.
- Campos extras confirmados: endereço completo, WhatsApp de suporte, nome fantasia.
- Aviso de RN-06 compara a última alteração dos dados com `publishedAt` da versão vigente (sem guardar snapshot por versão).

## Fora de escopo
- Editor de marcadores/visual dos termos (segue textarea do `LegalPublisher`).
- Multi-idioma; dados por empresa (são da plataforma).
- Validação de CNPJ na Receita (só dígitos verificadores).

## Casos de borda
- Nenhum dado salvo ainda: `/plataforma/dados` vazio com nome fantasia "BeeDock"; publicar recusado pelos marcadores vazios.
- Versão vigente publicada antes deste módulo (com texto manual): sem marcadores; aviso RN-06 só se dados mudarem depois dela.
- MASTER edita o texto e remove um marcador: permitido (texto é dele); só valida os que restarem.
- Marcador com espaço/maiúscula (`{{ Razao_Social }}`): tratar como desconhecido → recusa (RN-05).
- Dois MASTERs salvando ao mesmo tempo: última gravação vence; ambos auditados.
- E-mail/WhatsApp/CNPJ inválidos: erro no campo.

## Perguntas em aberto
- (nenhuma)
