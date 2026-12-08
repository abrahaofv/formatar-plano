# formatar-plano

Skill no formato `SKILL.md` (compatível com **Claude Code** e **Codex CLI**) que mantém os planos
de qualquer projeto num formato canônico único, e os acompanha do nascimento ao arquivamento.

Ela é **model-invoked**: dispara sozinha quando o contexto pede (saiu do plan mode, concluiu uma
fase, pediu um plano de teste), sem precisar de comando digitado.

## O que ela faz

| Modo | Quando dispara | O que faz |
|---|---|---|
| **A — formatar & salvar** | Plano novo, recém-aprovado no plan mode | Reestrutura no formato canônico, faz a entrevista em rodadas se sobrou decisão em aberto, e grava em `plans/AAAA-MM-DD-<slug>/plano.md` |
| **B — acompanhar execução** | Item ou fase concluído durante a implementação | Marca `- [x]`, bumpa `Atualizado:`, registra andamento e bugs; aciona skills marcadas `(consultar: ...)` antes de implementar o item |
| **C — plano de teste manual** | O plano chegou a 100% | Propõe e gera um roteiro de QA na mesma pasta |
| **D — arquivar** | Depois do Modo C | Propõe mover a pasta para `plans/concluidos/` |
| **E — dividir em sub-planos** | Plano grande (~6 fases/~40 itens), no Modo A antes de salvar ou no Modo B quando cresceu | Propõe dividir em `plans/<dir>/NN-<slug>.md`, com `plano.md` virando índice |

O formato que ela produz é o mesmo que o **plan-reader** (ferramenta `/planos`) sabe abrir, contar
progresso, anotar e marcar bugs.

## Requisitos

Node.js. Os três scripts de gravação são Node puro, sem nenhuma dependência — não há `npm install`.

Opcional: a skill irmã `link-conversa` (`~/.claude/skills/link-conversa/`) escreve no topo de cada
plano o caminho do arquivo e os links para reabrir a conversa. Sem ela, tudo funciona sem o bloco.

## Instalar no Claude Code

**1. Clonar na pasta de skills** (o caminho importa: é onde o Claude Code procura):

```bash
git clone https://github.com/abrahaofv/formatar-plano.git ~/.claude/skills/formatar-plano
```

**2. Registrar o hook do plan mode.** O `scripts/planmode_hook.mjs` cutuca a skill assim que um
plano é aprovado. Ele é acionado pelo `~/.claude/settings.json`, que **não faz parte deste repo** e
usa caminho absoluto — então precisa ser adicionado à mão, em `PostToolUse`:

```json
{
  "matcher": "ExitPlanMode",
  "hooks": [
    {
      "type": "command",
      "command": "node \"C:\\Users\\<voce>\\.claude\\skills\\formatar-plano\\scripts\\planmode_hook.mjs\"",
      "timeout": 10
    }
  ]
}
```

Sem esse passo a skill continua funcionando — só deixa de ser lembrada automaticamente ao sair do
plan mode.

**3. (Opcional) Atalho para o dia a dia.** Se você trabalha a partir de outra pasta, uma junction
deixa o repo visível de lá sem mover a pasta real (o carregador de skills nunca atravessa o link):

```bash
cmd //c mklink /J "C:\git\formatar-plano" "C:\Users\<voce>\.claude\skills\formatar-plano"
```

## Instalar no Codex CLI

O Codex CLI lê o mesmo formato `SKILL.md` (manifesto + `scripts/`/`references/`/`assets/`
opcionais), mas escaneia pastas diferentes das do Claude Code — nível de usuário em
`~/.agents/skills/`, ou por repositório em `.agents/skills/` (ver
[developers.openai.com/codex/skills](https://developers.openai.com/codex/skills.md)). Em vez de
clonar uma segunda cópia (que dessincroniza da primeira sem aviso), aponte uma junction para a
mesma pasta real já clonada para o Claude Code:

```bash
cmd //c mklink /J "C:\Users\<voce>\.agents\skills\formatar-plano" "C:\Users\<voce>\.claude\skills\formatar-plano"
```

Codex detecta mudanças na skill automaticamente; se uma atualização não aparecer, reinicie a
sessão do Codex. Não há hook de plan mode no Codex (isso é específico do Claude Code) — os Modos A
e E continuam funcionando por gatilho de descrição normalmente, só a lembrança extra pós-plan-mode
não existe lá.

## Arquivos

| Caminho | Papel |
|---|---|
| `SKILL.md` | Roteador: gatilhos, como decidir entre os cinco modos, regras invioláveis |
| `references/formato.md` | Spec canônica do formato de plano (embutida, vale em qualquer projeto) |
| `references/modo-a-formatar.md` | Modo A — entrevista em rodadas, corte por entrega completa, formatar e salvar |
| `references/modo-b-executar.md` | Modo B — acompanhar execução, consultar skills marcadas no item |
| `references/modo-c-teste.md` | Modo C — gerar plano de teste manual ao chegar a 100% |
| `references/modo-d-arquivar.md` | Modo D — arquivar em `plans/concluidos/` |
| `references/modo-e-dividir.md` | Modo E — dividir plano grande em sub-planos |
| `references/padrao-refatoracao-ampla.md` | Padrão expandir → migrar em lotes → contrair, para mudanças que não cabem em fatia vertical |
| `scripts/save_plano.mjs` | Grava o plano com slug/data corretos e trava anti-sobrescrita por UID |
| `scripts/save_teste_plano.mjs` | Grava o plano de teste manual ao lado do plano de implementação |
| `scripts/save_subplano.mjs` | Grava um sub-plano do Modo E na pasta do plano-índice, numeração automática |
| `scripts/mover_concluidos.mjs` | Move a pasta inteira do plano para `plans/concluidos/` |
| `scripts/vincular_conversa.mjs` | Chama a skill `link-conversa` para escrever o caminho e os links da conversa no topo |
| `scripts/tarefa_painel.mjs` | Cria, vincula e atualiza a tarefa do plano no painel do LouvaFit (Supabase `tarefas`) |
| `scripts/painel_hook.mjs` | Hook `PostToolUse`/`Edit\|Write` : plano editado → `garantir` a tarefa; outro arquivo → `play` na tarefa da conversa |
| `scripts/planmode_hook.mjs` | Hook `PostToolUse`/`ExitPlanMode` que lembra a skill (só Claude Code) |
| `evals/evals.json` | Casos de avaliação da skill |
| `assets/template-plano.md` | Template de plano em branco (fallback offline) |

## Onde vive a spec do formato

`references/formato.md` é a fonte de verdade **por padrão** e funciona em qualquer projeto. Mas se o
projeto atual tiver seu próprio `docs/formato-planos.md`, **ele tem precedência** ali — é a spec
viva daquele projeto.

Hoje existem três cópias em uso, e uma regra nova precisa entrar nas três:

- `references/formato.md` (esta skill)
- `louvafit-site/docs/formato-planos.md`
- `plan-reader/docs/formato-planos.md`
