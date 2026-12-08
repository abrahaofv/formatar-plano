# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), versionamento
conforme [SemVer](https://semver.org/lang/pt-BR/).

## [2.3.0] — 2026-12-08

### Adicionado

- `tarefa_painel.mjs garantir`: todo plano ganha tarefa sem pergunta. Atualiza a vinculada, liga a
  tarefa aberta da mesma conversa ou cria (só `plano.md` com título e `### Fase`, fora de
  `concluidos/`, `-Teste.md` e `_template`). Grava a conversa atual em `link_programacao`.
- Reabertura: tarefa Concluída cujo plano caiu abaixo do `plano_progresso` gravado (itens novos ou
  desmarcados) volta para Em andamento.
- `tarefa_painel.mjs play --sessao`: "Fazendo agora" na tarefa aberta da conversa. O hook roda a cada
  edição de arquivo fora de `plans/`, com cache de 10 min por conversa (`.cache/play.json`).
- `--sem-play`; `--sessao` cai em `CLAUDE_CODE_SESSION_ID` quando omitido.

### Mudado

- Hook `painel_hook.mjs` roda `garantir` (antes `sync`) e dá play em toda edição do plano, não só
  quando o % muda.
- Modo A, passo 8: sem pergunta; roda `garantir` e relata a tarefa.

## [2.2.0] — 2026-12-07

### Adicionado

- **Tarefa no painel do LouvaFit**: `scripts/tarefa_painel.mjs` (`sync`, `criar`, `vincular`,
  `abertas`) grava o % do plano direto na tarefa vinculada, sem depender da tela /admin/tarefas
  aberta nem do Leitor de Planos. Mesma regra da tela: andamento até 99%, `plano_progresso` real,
  tarefa Concluída/Cancelada intocada.
- `scripts/painel_hook.mjs`: hook `PostToolUse` em Edit/Write de `plans/**.md` que roda o `sync`.
- Modo A pergunta se cria ou vincula a tarefa no painel (Programação, Em andamento, fazer hoje,
  plano + conversa + `## Context` como descrição). Modo B documenta o `sync` manual; Modo D repassa
  o caminho novo ao arquivar.
- **Fazendo agora**: quando o % do plano muda (e ao criar a tarefa), abre a sessão do responsável
  em `tarefa_sessoes`, sem duplicar a que já está aberta hoje. Desliga com `"fazendoAgora": false`
  no `painel.config.json`.
- `painel.config.json` (ignorado no git) com o e-mail do responsável e o caminho do `.env`.

## [2.1.0] — 2026-11-27

### Adicionado

- **Topo dos planos** com o caminho completo do arquivo e os links para reabrir a conversa (VS Code
  e terminal), com até 5 conversas anteriores. Depende da skill irmã `link-conversa`, opcional.
- `scripts/vincular_conversa.mjs`, chamado por `save_plano.mjs`, `save_subplano.mjs`,
  `save_teste_plano.mjs` e `mover_concluidos.mjs` (ao arquivar, o caminho do topo é atualizado).
- Modo B: atualizar o topo ao retomar um plano citado só pelo nome.

## [2.0.0] — 2026-09-04

Nasceu de uma comparação com o pacote público `mattpocock/skills` — decidiu-se **não** virar uma
caixa de ferramentas (múltiplas skills orquestradas): o fator de reuso das peças aqui é 1, então a
extração só traria indireção. O problema real que aquele modelo resolve (custo de contexto) foi
resolvido dividindo o **arquivo**, não a skill.

### Alterado (breaking pra quem editava o `SKILL.md` direto)

- **`SKILL.md` virou um roteador curto** (~80 linhas, era 262) que só decide o modo e aponta pra
  `references/modo-*.md`. Cada modo (A, B, C, D) foi extraído pra seu próprio arquivo — lido só
  quando aquele modo se aplica, em vez de carregar tudo em toda invocação.
- **Modo A** ganhou uma **entrevista em rodadas** antes de formatar (fronteira de perguntas
  respondíveis agora, uma rodada via `AskUserQuestion` com recomendação em cada uma, recalcula e
  repete) quando o plano bruto tem decisão em aberto — inspirada no `grilling` do
  `mattpocock/skills`, adaptada como técnica interna em vez de skill separada.
- **Fases passam a preferir corte por entrega completa** (ponta a ponta, demonstrável) em vez de
  corte por camada técnica, com duas exceções documentadas: fase de fundação e refatoração ampla.
- **Modo B** ganhou um passo novo: antes de implementar item marcado `(consultar: <skill>)`, aciona
  a skill citada.

### Adicionado

- **Modo E** — dividir plano grande (~6 fases/~40 itens) em sub-planos independentes
  (`plans/<dir>/NN-<slug>.md`), com `plano.md` virando índice. Novo script
  `scripts/save_subplano.mjs` (numeração automática, trava anti-sobrescrita).
- **Marcador `(bloqueado por: N.M)`** em itens — dependência que a ordem das fases não captura.
- **Marcador `(consultar: <skill>)`** em itens que criam arquivo/tabela/policy/RPC/rota — resolve o
  problema de skills de arquitetura/segurança do projeto (ex. `louvafit-architect`) dispararem
  sozinhas mas não confiavelmente na hora de implementar: virou checkbox no plano.
- **`references/padrao-refatoracao-ampla.md`** — padrão expandir → migrar em lotes → contrair, para
  mudanças que atingem muitos pontos de uma vez e não cabem em fatia vertical.
- **Repositório GitHub próprio, privado** — <https://github.com/abrahaofv/formatar-plano> — com
  esta versão marcando o fim da reestruturação. `README.md` novo documentando instalação em outra
  máquina.

### Fora desta versão, registrado como backlog

Convenção de tratamento de erros (domain error / panic / infrastructure, baseada no material de
Scott Wlaschin sobre Railway Oriented Programming) e modelagem de tipo — decidido que pertencem ao
`louvafit-architect`, não a esta skill; ver o plano da v2.0 para o racional completo.

## [1.0.0] — 2026-09-04

Primeiro commit do histórico. Registra a skill exatamente como ela já era antes de qualquer
alteração — a versão não marca um lançamento novo, marca o **ponto de retorno** a partir do qual as
mudanças passam a ser rastreáveis.

### Incluído

- **Quatro modos** no `SKILL.md`: A (formatar e salvar plano novo), B (acompanhar execução marcando
  itens e bumpando `Atualizado:`), C (gerar plano de teste manual ao chegar a 100%) e D (arquivar em
  `plans/concluidos/`). C e D nascem como continuação automática do B.
- **Spec canônica embutida** em `references/formato.md`, com precedência para o
  `docs/formato-planos.md` do projeto atual quando ele existe.
- **Seção `## Perguntas e decisões do planejamento`**, gravada pelo Modo A no formato estruturado que
  o parser do plan-reader extrai e exibe com destaque.
- **Três scripts Node sem dependências**, todos com trava anti-sobrescrita por UID e escrita
  confinada a `plans/`: `save_plano.mjs`, `save_teste_plano.mjs` e `mover_concluidos.mjs`.
- **Hook de plan mode** (`scripts/planmode_hook.mjs`), acionado por `PostToolUse`/`ExitPlanMode`.
- **Suíte de avaliação** com 4 casos em `evals/evals.json`.
- **Template offline** em `assets/template-plano.md`.

[2.0.0]: https://github.com/abrahaofv/formatar-plano/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/abrahaofv/formatar-plano/releases/tag/v1.0.0
