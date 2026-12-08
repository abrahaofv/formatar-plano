---
name: formatar-plano
description: "Formata, salva e mantém atualizados planos de qualquer projeto no padrão canônico (título, metadata Criado/Atualizado, ## Context, fases ### Fase N — …, itens - [ ] N.M). Use SEMPRE que: (A) você saiu do plan mode ou o usuário pediu um plano — reformata o aprovado e salva em plans/AAAA-MM-DD-slug/plano.md (cria plans/ se faltar), incluindo as perguntas AskUserQuestion do planejamento, alternativas e resposta escolhida, se houve; ou (B) você está executando um plano já salvo — marca itens/fases concluídos (- [x]), bumpa Atualizado:, registra andamento/pendências/bugs. Ao levar um plano a 100%, propõe gerar um plano de teste manual na mesma pasta e, em seguida, propõe arquivá-lo em plans/concluidos/. Dispare mesmo sem o usuário dizer formatar: gatilhos incluem plan mode, salvar plano, documentar o plano, marcar fase concluída, atualizar progresso, concluí a fase X, criar plano de teste. Funciona em qualquer projeto — se houver docs/formato-planos.md local (ex. louvafit-site), ele tem precedência; senão usa a spec embutida em references/formato.md."
---

# formatar-plano

Mantém os planos de qualquer projeto em conformidade com o formato canônico (título, metadata,
`## Context`, fases `### Fase N — …`, itens `- [ ] N.M`) — o mesmo formato que a ferramenta admin
`/planos` (Plan Runner) do LouvaFit sabe abrir, contar progresso, anotar e marcar bugs, quando
presente.

A skill tem cinco modos. Decida qual se aplica e **leia só o arquivo daquele modo** — cada um vive
em `references/`, separado deste roteador. Carregar os cinco de uma vez para uma tarefa que só
precisa de um (ex.: marcar uma checkbox) desperdiça contexto à toa.

## Fonte do formato

A spec canônica vive embutida nesta skill, em [references/formato.md](references/formato.md) —
funciona em qualquer projeto, sem setup prévio. Se o projeto atual **também** tiver seu próprio
`docs/formato-planos.md` (caso do louvafit-site), esse arquivo local tem precedência *para aquele
projeto*: é a fonte de verdade viva de lá (regexes, prompt de reformatação, regra de datas), e você
deve lê-lo em vez de confiar na memória.

## Decidir o modo

- **[Modo A — formatar & salvar](references/modo-a-formatar.md)** (plano *novo*): você acabou de
  sair do plan mode, o usuário pediu um plano, ou existe um rascunho de plano solto (ex.: o arquivo
  temporário do plan mode em `~/.claude/plans/…`, ou texto de plano na conversa) que ainda **não**
  está salvo em `plans/`.
- **[Modo B — acompanhar execução](references/modo-b-executar.md)** (plano *existente*): já existe
  um `.md` em `plans/**` para a tarefa sendo implementada, e o progresso mudou (item/fase concluído,
  bug encontrado).
- **[Modo C — plano de teste manual](references/modo-c-teste.md)**: nunca escolhido direto — nasce
  como continuação automática do Modo B, no momento em que um plano de implementação chega a 100%.
- **[Modo D — arquivar em concluídos](references/modo-d-arquivar.md)**: nunca escolhido direto —
  continuação automática do Modo B, logo depois do Modo C.
- **[Modo E — dividir plano grande em sub-planos](references/modo-e-dividir.md)**: proposto no Modo
  A antes de salvar, ou no Modo B quando um plano em execução cresceu demais (~6 fases ou ~40 itens).

Na dúvida entre A e B: se o plano já vive em `plans/**`, é B; se ainda não, é A. C e D só disparam
nessa ordem, na mesma interação em que você acabou de levar um plano a 100%. E é avaliado toda vez
que o Modo A vai salvar ou o Modo B constata que o plano cresceu.

Ao desenhar fases no Modo A, uma mudança que atinge muitos pontos de uma vez (renomear coluna
usada em dezenas de arquivos, unificar utilitário duplicado) não cabe em fatia vertical — ver
[references/padrao-refatoracao-ampla.md](references/padrao-refatoracao-ampla.md).

## Regras invioláveis (valem nos cinco modos)

- **Título** na linha 1 (`# `) e **fases** `### Fase N — Nome` são load-bearing — são as regras do
  formato em si (ver [references/formato.md](references/formato.md)). No LouvaFit, quem impõe isso
  é o parser `src/lib/planoParser.ts` da ferramenta `/planos` — um consumidor opcional do formato,
  não um requisito universal. Use o em-dash `—`.
- **Bloco `anotacoes` é gerado pela ferramenta `/planos` e, em geral, intocável** — a única exceção
  é apender ` [resolvido]` a uma linha específica depois de corrigir e validar aquele bug/nota (ver
  Modo B). Fora isso, não editar à mão.
- **Datas por máquina**: sempre obtenha a hora real via `date`; nunca invente. `Criado` é imutável
  após a criação; `Atualizado` = agora em toda edição direta.
- **Não dependa do local-server nem do OpenRouter** — você mesmo formata inline. O endpoint
  `POST /planos/format` continua existindo para a UI admin, em paralelo; não é chamado por esta skill.
- **Topo com o caminho e os links da conversa**: os scripts de salvar e arquivar chamam a skill
  `link-conversa` sozinhos, e hooks atualizam o link quando outra conversa cita ou altera o plano.
  Não escreva nem corrija esse bloco à mão (ver [references/formato.md](references/formato.md)).
  Se a skill não estiver instalada, o plano é salvo sem o bloco.
- **Tarefa no painel do LouvaFit**: todo plano tem tarefa, sem perguntar. No Modo A, depois de
  salvar, rode `tarefa_painel.mjs garantir` (cria se faltar, liga à tarefa aberta da mesma conversa
  ou atualiza a existente). Daí em diante o hook `painel_hook.mjs` roda o `garantir` a cada edição
  do plano (%, conversa atual, reabre Concluída se o plano ganhou pendências, "Fazendo agora") e,
  a cada edição de outro arquivo na conversa vinculada, dá play na tarefa pausada (no máximo a cada
  10 min). O Modo D repassa o novo caminho ao arquivar. Tudo via `scripts/tarefa_painel.mjs`.
  A skill nunca marca a tarefa como Concluída.
- **Confinar a `plans/`** — o script `save_plano.mjs` recusa caminhos fora de `plans/` e exige `.md`.

## Arquivos desta skill

- `references/formato.md` — spec canônica do formato de plano.
- `references/modo-a-formatar.md`, `modo-b-executar.md`, `modo-c-teste.md`, `modo-d-arquivar.md`,
  `modo-e-dividir.md` — um arquivo por modo, lido só quando aquele modo se aplica.
- `references/padrao-refatoracao-ampla.md` — expandir → migrar em lotes → contrair, para mudanças
  que não cabem em fatia vertical.
- `scripts/save_plano.mjs` — grava com slug/data + trava anti-sobrescrita (UID). Node, sem deps.
- `scripts/save_teste_plano.mjs` — grava o plano de teste manual do Modo C na mesma pasta do
  plano de implementação original (`plans/<dir>/<dir>-Teste.md`), trava anti-sobrescrita por UID
  no nome do arquivo. Node, sem deps.
- `scripts/save_subplano.mjs` — grava um sub-plano do Modo E na pasta do plano-índice
  (`plans/<dir>/NN-<slug>.md`), numeração automática e trava anti-sobrescrita. Node, sem deps.
- `scripts/mover_concluidos.mjs` — move a pasta inteira do plano (Modo D) de `plans/<dir>/` para
  `plans/concluidos/<dir>/`, trava anti-sobrescrita por UID no nome da pasta de destino, limpeza
  best-effort da pasta-mãe se ficar vazia. Node, sem deps.
- `scripts/vincular_conversa.mjs` — usado pelos scripts de gravação e arquivamento para pedir à
  skill `link-conversa` o topo com o caminho e os links da conversa (opcional).
- `scripts/tarefa_painel.mjs` — `garantir`/`play`/`sync`/`criar`/`vincular`/`abertas`: liga o plano à tarefa no
  painel do LouvaFit (tabela `tarefas` no Supabase). Credenciais do `.env` do louvafit-site;
  `painel.config.json` (fora do git) guarda o e-mail do responsável. Falha de rede = aviso, exit 0.
- `scripts/painel_hook.mjs` — hook `PostToolUse`/`Edit|Write` (settings.json global): plano editado →
  `garantir`; outro arquivo → `play` da conversa (cache de 10 min em `.cache/play.json`).
- `scripts/planmode_hook.mjs` — hook `PostToolUse`/`ExitPlanMode` (registrado no `settings.json`
  global) que lembra a skill assim que um plano é aprovado.
- `assets/template-plano.md` — cópia do `plans/_template-plano.md` (fallback offline).
