---
name: formatar-plano
description: "Formata, salva e mantém atualizados planos de qualquer projeto no padrão canônico (título, metadata Criado/Atualizado, ## Context, fases ### Fase N — …, itens - [ ] N.M). Use SEMPRE que: (A) você saiu do plan mode ou o usuário pediu um plano — reformata o aprovado e salva em plans/AAAA-MM-DD-slug/plano.md (cria plans/ se faltar), incluindo as perguntas AskUserQuestion do planejamento, alternativas e resposta escolhida, se houve; ou (B) você está executando um plano já salvo — marca itens/fases concluídos (- [x]), bumpa Atualizado:, registra andamento/pendências/bugs. Ao levar um plano a 100%, propõe gerar um plano de teste manual na mesma pasta e, em seguida, propõe arquivá-lo em plans/concluidos/. Dispare mesmo sem o usuário dizer formatar: gatilhos incluem plan mode, salvar plano, documentar o plano, marcar fase concluída, atualizar progresso, concluí a fase X, criar plano de teste. Funciona em qualquer projeto — se houver docs/formato-planos.md local (ex. louvafit-site), ele tem precedência; senão usa a spec embutida em references/formato.md."
---

# formatar-plano

Mantém os planos de qualquer projeto em conformidade com o formato canônico (título, metadata,
`## Context`, fases `### Fase N — …`, itens `- [ ] N.M`) — o mesmo formato que a ferramenta admin
`/planos` (Plan Runner) do LouvaFit sabe abrir, contar progresso, anotar e marcar bugs, quando
presente. A skill tem **quatro modos**; decida qual se aplica antes de agir (os Modos C e D são
continuação automática do Modo B, não uma escolha independente — ver abaixo).

## Fonte do formato

A spec canônica vive embutida nesta skill, em [references/formato.md](references/formato.md) —
funciona em qualquer projeto, sem setup prévio. Se o projeto atual **também** tiver seu próprio
`docs/formato-planos.md` (caso do louvafit-site), esse arquivo local tem precedência *para aquele
projeto*: é a fonte de verdade viva de lá (regexes, prompt de reformatação, regra de datas), e você
deve lê-lo em vez de confiar na memória. Fora desse caso, `references/formato.md` já cobre o
essencial.

## Decidir o modo

- **Modo A — formatar & salvar** (plano *novo*): você acabou de sair do plan mode, o usuário pediu
  um plano, ou existe um rascunho de plano solto (ex.: o arquivo temporário do plan mode em
  `~/.claude/plans/…`, ou texto de plano na conversa) que ainda **não** está salvo em `plans/`.
- **Modo B — acompanhar execução** (plano *existente*): já existe um `.md` em `plans/**` para a
  tarefa que está sendo implementada, e o progresso mudou (item/fase concluído, bug encontrado).

Na dúvida entre A e B: se o plano já vive em `plans/**`, é B; se ainda não, é A.

---

## Modo A — formatar & salvar

Objetivo: transformar um plano bruto no formato canônico e gravá-lo em
`plans/YYYY-MM-DD-<slug>/plano.md`, **direto**, com trava anti-sobrescrita.

1. **Obtenha o conteúdo-fonte** do plano (o plano aprovado do plan mode, o arquivo temporário, ou o
   texto na conversa).
2. **Verifique perguntas feitas via `AskUserQuestion`** durante a sessão de plan mode que gerou este
   plano (revise a conversa inteira desta sessão, não só a mensagem mais recente — mas só as
   perguntas relevantes a este plano, não de planos anteriores não relacionados na mesma sessão).
   - **Se houve uma ou mais**, monte a seção `## Perguntas e decisões do planejamento`, posicionada
     logo após `## Context` e antes de qualquer outra seção livre ou da primeira fase. Use este
     template **exato** por pergunta — o parser da ferramenta `/planos` depende desse formato para
     exibir a seção com destaque visual em vez de texto solto (detalhes em
     [references/formato.md](references/formato.md)):
     ```markdown
     ## Perguntas e decisões do planejamento

     #### <texto da pergunta>
     - Alternativas: **Opção A** — descrição da opção A | **Opção B** — descrição da opção B (Recomendado)
     - Escolhida: **Opção B**
     ```
     Para perguntas `multiSelect`, use `- Escolhidas: **A**, **C**` (labels separados por `, `). Para
     resposta digitada via "Other" (texto livre), use
     `- Escolhida (texto livre): "texto digitado pelo usuário"` no lugar da linha `- Escolhida:`.
     Reproduza a pergunta, os labels/descrições das alternativas e a resposta real do usuário sem
     inventar nem resumir; se uma opção era a recomendada, marque com `(Recomendado)` ao final dela
     na linha `- Alternativas:`.
   - **Se nenhuma pergunta foi feita** nesta sessão, não inclua a seção — nada de seção vazia.
3. **Leia `docs/formato-planos.md` do projeto atual, se existir; senão siga
   [references/formato.md](references/formato.md)** (spec embutida da skill) para reestruturar:
   - Linha 1: `# Título` curto e descritivo.
   - `## Context` (1–2 parágrafos) explicando problema/decisão/resultado esperado.
   - `## Perguntas e decisões do planejamento` (só se houver, ver passo 2 acima).
   - Seções `##` livres opcionais (arquitetura, decisões, regras).
   - Fases `### Fase N — Nome` (em-dash `—`, não hífen) agrupando o conteúdo por assunto real.
   - Itens `- [ ] N.M Texto`, numerados sequencialmente dentro da fase.
   - **Preserve todo o conteúdo** — cada bullet/ação do original vira um item; não invente nem resuma.
   - **Não** inclua o bloco `<!-- planos-runner:anotacoes -->` (é a ferramenta `/planos` que cria).
4. **Preencha a linha de metadata** logo abaixo do título, com data+hora atuais nos dois campos.
   Obtenha a hora real (não chute):
   ```bash
   date "+%Y-%m-%d %H:%M:%S"
   ```
   Linha exata: `> **Criado:** YYYY-MM-DD HH:mm:ss · **Atualizado:** YYYY-MM-DD HH:mm:ss`
5. **Salve com o script** (garante slug/data corretos e nunca sobrescreve). Escreva o markdown num
   arquivo temporário e rode, a partir da raiz do projeto:
   ```bash
   node "$HOME/.claude/skills/formatar-plano/scripts/save_plano.mjs" \
     --content-file <arquivo-temp.md> --json
   ```
   O script deriva o slug do título, resolve o caminho `plans/YYYY-MM-DD-<slug>/plano.md` (criando
   `plans/` automaticamente se ainda não existir no projeto), e **se já existir**, cria
   `plans/YYYY-MM-DD-<slug>-<uid>/plano.md` em vez de sobrescrever. Ele valida que o conteúdo tem
   título + fase e confina a escrita a `plans/`. Imprime o caminho final.
6. **Relate** ao usuário o caminho salvo. Não peça confirmação antes de salvar (decisão do usuário:
   salvar direto), mas o script já garante que nada existente é sobrescrito.

---

## Modo B — acompanhar execução

Objetivo: manter o `.md` do plano em execução como um documento vivo, sem quebrar o parser nem
colidir com a ferramenta `/planos`.

1. **Localize o plano** correspondente à tarefa atual em `plans/**` (normalmente o que você acabou
   de criar no Modo A, ou o que o usuário aprovou). Leia-o.
2. **Ao concluir um item ou fase**, marque a checkbox no corpo: `- [ ]` → `- [x]`. Isso é uma edição
   direta sancionada pelo `CLAUDE.md`. Não altere o texto do item além da checkbox; não remova nada.
3. **Bumpe `Atualizado:`** na **mesma edição** — troque a data/hora do campo `Atualizado` para agora
   (`date "+%Y-%m-%d %H:%M:%S"`). Preserve o campo `Criado`. Essa é a regra de datas do projeto para
   edições diretas do `.md`.
4. **Registre andamento, pendências e bugs** numa seção própria — crie/estenda uma seção
   `## Registro de execução` perto do fim do arquivo (ou use uma seção `## Pendências / riscos` já
   existente). Cada entrada com data e, quando útil, o hash do commit. Exemplo:
   ```markdown
   ## Registro de execução

   - 2026-07-10 — Fase 2 concluída (SKILL.md + references + assets criados).
   - 2026-07-10 — Bug: save_plano falhava em título com acento; corrigido normalizando NFD (commit abc1234).
   ```
   **Nunca** escreva dentro do bloco `<!-- planos-runner:anotacoes -->…<!-- /planos-runner:anotacoes -->`
   — esse bloco é propriedade da ferramenta `/planos` ("não editar à mão"). Registrar bugs/notas na
   seção `## Registro de execução` evita conflito com a UI.

   **Exceção — marcar `[resolvido]`:** quando você mesmo corrige o bug/nota relatado (código
   alterado e validado, ex. `npm run build` ou teste equivalente passando) **pode** apender o
   marcador ` [resolvido]` ao final da linha correspondente dentro do bloco, seguindo exatamente o
   formato da regex canônica em `docs/formato-planos.md`
   (`- [itemId] nota|bug (timestampISO) [resolvido]: texto`). Essa é a **única** edição permitida
   dentro do bloco: não reordene, não apague, não altere texto/timestamp/itemId de nenhuma linha
   — só adicione a tag na linha que você acabou de corrigir. Se a correção depender de verificação
   manual no navegador (login, dado real) que você não pode fazer, **não** marque `[resolvido]` —
   documente o que falta em `## Registro de execução` e deixe a marcação para o usuário.
5. **Status final**: quando **todos** os itens estiverem `- [x]`, adicione uma seção `## Status Final`
   resumindo a conclusão (o que ficou pronto, o que ficou fora de escopo). Logo em seguida, siga
   para o **Modo C** (propor plano de teste manual) e, depois de resolvido, para o **Modo D**
   (propor arquivar em `plans/concluidos/`) — nessa ordem, porque o Modo D move a pasta inteira e
   o teste do Modo C precisa existir antes disso pra ser levado junto.

**Segurança do Modo B:** só edita um plano **existente** — nunca cria, duplica ou renumera itens.
Se não encontrar o plano correspondente, pergunte ao usuário em vez de criar um novo.

---

## Modo C — gerar plano de teste manual

Objetivo: quando um plano de implementação chega a 100%, oferecer ao usuário um roteiro de QA
pronto para ele validar o que foi construído, sem ele ter que escrever isso do zero.

Este modo não é escolhido diretamente — ele nasce como continuação natural do Modo B, no exato
momento em que você acabou de marcar o último item pendente e adicionar `## Status Final`.

1. **Gatilho**: só dispare esta pergunta na mesma interação em que **você** acabou de levar o
   plano a 100% e escrever `## Status Final`. Se estiver apenas revisitando um plano que já estava
   100% concluído antes desta chamada, não pergunte de novo — evita repetir a mesma pergunta toda
   vez que alguém reabre um plano antigo já finalizado.
2. **Pergunte ao usuário** usando `AskUserQuestion`, com duas opções ("Sim, criar plano de teste" /
   "Não"), se ele quer um plano de teste manual para o que acabou de ser implementado.
3. **Se "Não"**: não faça mais nada além disso — siga normalmente.
4. **Se "Sim"**: leia o plano de implementação inteiro (fases, itens, `## Registro de execução`) e
   sintetize um plano de QA a partir do que foi de fato construído:
   - Fases agrupadas por tela/funcionalidade tocada — não precisa ser 1:1 com as fases de
     implementação; agrupe pelo que faz sentido testar junto.
   - Itens `- [ ] N.M` escritos como passo a passo, com o resultado esperado embutido na própria
     linha (ex.: `1.1 Abrir /admin/tarefas → criar tarefa de teste → tarefa aparece na lista com
     status "Nova"`). É o mesmo estilo dos planos de teste manual reais do projeto
     (`plans/testes/*.md`, `plans/concluidos/testes/*.md`).
5. **Decida se inclui `## Protocolo de segurança`**: inclua quando a implementação tocou Supabase
   (services, hooks, migrations, tabelas — procure esses sinais no plano); omita em mudanças
   puramente estáticas/de UI sem dado envolvido. Na dúvida, inclua — é mais barato um protocolo
   supérfluo do que esquecer de um que era necessário. Texto padrão (3 bullets, mesmo estilo do
   plano de teste mais recente do projeto):
   ```markdown
   ## Protocolo de segurança

   - Banco de produção — usar prefixo __e2e_test_DELETE_ME__ em dados criados durante o teste
   - Limpar dados de teste após validar (desfazer/deletar)
   - Não alterar dados existentes de produção
   ```
6. **Monte o caminho de destino**: **a mesma pasta do plano de implementação original** — o plano
   de teste entra ao lado do `plano.md`, não numa árvore separada. Ex.: se o plano vive em
   `plans/2026-07-10-campo-conclusao/plano.md`, o plano de teste vai para
   `plans/2026-07-10-campo-conclusao/2026-07-10-campo-conclusao-Teste.md` (nome do arquivo = nome
   da pasta + sufixo `-Teste.md`). Isso mantém os dois documentos juntos — quem abre a pasta do
   plano no explorador de arquivos, ou seleciona o plano na ferramenta `/planos`, já vê o teste do
   lado. `<dir>` no passo seguinte é o caminho relativo dessa pasta dentro de `plans/` (ex.:
   `2026-07-10-campo-conclusao`).

   Nota: convenções anteriores usavam `plans/testes/` (arquivo solto nos planos mais antigos, ou
   uma subpasta dedicada `plans/testes/<slug>/<slug>-Teste.md` numa versão intermediária deste
   Modo C) — essa árvore separada foi abandonada porque afastava o plano de teste do plano que ele
   testa. Planos de teste antigos que já vivem em `plans/testes/` continuam válidos onde estão
   (não migrar retroativamente); só os novos passam a ser colocados na pasta do plano original.
7. **Salve com o script** (mesma trava anti-sobrescrita do Modo A, adaptada para este destino):
   ```bash
   node "$HOME/.claude/skills/formatar-plano/scripts/save_teste_plano.mjs" \
     --dir <pasta-do-plano-original> --content-file <arquivo-temp.md> --json
   ```
   Se já existir um plano de teste para essa pasta, o script **não sobrescreve** — cria
   `plans/<dir>/<dir>-Teste-<uid>.md` com um UID curto no nome do arquivo.
8. **Referencie de volta**: adicione uma linha na seção `## Status Final` do plano de implementação
   original apontando para o novo arquivo, ex.: `Plano de teste manual:
   plans/2026-07-10-campo-conclusao/2026-07-10-campo-conclusao-Teste.md`. Lembre de bumpar
   `Atualizado:` nessa edição também (é uma edição direta do `.md`).
9. **Relate** ao usuário o caminho salvo.

---

## Modo D — arquivar em concluídos

Objetivo: quando um plano de implementação chega a 100%, oferecer arquivá-lo imediatamente em
`plans/concluidos/` em vez de deixá-lo solto na raiz de `plans/` esperando uma limpeza manual
depois.

Este modo, como o Modo C, nasce como continuação automática do Modo B — dispara na mesma
interação em que você levou o plano a 100% e escreveu `## Status Final`, **depois** de resolver o
Modo C (o plano de teste, se o usuário pediu, precisa existir antes do arquivamento, já que mora
na mesma pasta e será movido junto).

1. **Gatilho**: mesma regra do Modo C — só pergunte na interação em que você mesmo acabou de bater
   100% agora. Reabrir um plano antigo já concluído não deve reperguntar.
2. **Pergunte ao usuário** usando `AskUserQuestion`, com duas opções ("Sim, mover para concluídos" /
   "Não, deixar onde está"), se ele quer arquivar a pasta agora.
3. **Se "Não"**: não faça mais nada — o plano continua em `plans/<dir>/`, elegível a ser arquivado
   depois (manualmente pelo `/planos`, ou se o usuário pedir nesta ou numa sessão futura — pedir
   pra arquivar continua válido a qualquer momento, fora deste gatilho).
4. **Se "Sim"**: mova a pasta inteira com o script (garante trava anti-sobrescrita e leva junto
   qualquer `-Teste.md` colocado nela — não é preciso mover arquivo por arquivo):
   ```bash
   node "$HOME/.claude/skills/formatar-plano/scripts/mover_concluidos.mjs" \
     --dir <pasta-do-plano> --json
   ```
   Isso move `plans/YYYY-MM-DD-<slug>/` para `plans/concluidos/YYYY-MM-DD-<slug>/`, preservando o
   nome — mesma semântica do botão "Mover para concluídos" do `/planos`. Em colisão (já existe uma
   pasta com esse nome em `concluidos/`), o script não sobrescreve — usa sufixo `-<uid>`.
5. **Relate** ao usuário o caminho final devolvido pelo script.

---

## Regras invioláveis (valem nos quatro modos)

- **Título** na linha 1 (`# `) e **fases** `### Fase N — Nome` são load-bearing: são as regras do
  formato em si (ver [references/formato.md](references/formato.md)). No LouvaFit, quem impõe isso
  é o parser `src/lib/planoParser.ts` da ferramenta `/planos` — um consumidor opcional do formato,
  não um requisito universal. Use o em-dash `—`.
- **Bloco `anotacoes` é gerado pela ferramenta `/planos` e, em geral, intocável** — a única exceção
  é apender ` [resolvido]` a uma linha específica depois de corrigir e validar aquele bug/nota
  (ver Modo B, passo 4). Fora isso, não editar à mão.
- **Datas por máquina**: sempre obtenha a hora real via `date`; nunca invente. `Criado` é imutável
  após a criação; `Atualizado` = agora em toda edição direta.
- **Não dependa do local-server nem do OpenRouter** — você mesmo formata inline. O endpoint
  `POST /planos/format` continua existindo para a UI admin, em paralelo; não é chamado por esta skill.
- **Confinar a `plans/`** — o script `save_plano.mjs` recusa caminhos fora de `plans/` e exige `.md`.

## Arquivos desta skill

- `scripts/save_plano.mjs` — grava com slug/data + trava anti-sobrescrita (UID). Node, sem deps.
- `scripts/save_teste_plano.mjs` — grava o plano de teste manual do Modo C na mesma pasta do
  plano de implementação original (`plans/<dir>/<dir>-Teste.md`), trava anti-sobrescrita por UID
  no nome do arquivo. Node, sem deps.
- `scripts/mover_concluidos.mjs` — move a pasta inteira do plano (Modo D) de `plans/<dir>/` para
  `plans/concluidos/<dir>/`, trava anti-sobrescrita por UID no nome da pasta de destino, limpeza
  best-effort da pasta-mãe se ficar vazia. Node, sem deps.
- `references/formato.md` — resumo operacional do formato, das regras de data e da convenção de
  planos de teste manual (Modo C).
- `assets/template-plano.md` — cópia do `plans/_template-plano.md` (fallback offline).
