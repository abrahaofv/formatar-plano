# formatar-plano

Skill do Claude Code que mantém os planos de qualquer projeto num formato canônico único, e os
acompanha do nascimento ao arquivamento.

Ela é **model-invoked**: dispara sozinha quando o contexto pede (saiu do plan mode, concluiu uma
fase, pediu um plano de teste), sem precisar de comando digitado.

## O que ela faz

| Modo | Quando dispara | O que faz |
|---|---|---|
| **A — formatar & salvar** | Plano novo, recém-aprovado no plan mode | Reestrutura no formato canônico e grava em `plans/AAAA-MM-DD-<slug>/plano.md` |
| **B — acompanhar execução** | Item ou fase concluído durante a implementação | Marca `- [x]`, bumpa `Atualizado:`, registra andamento e bugs |
| **C — plano de teste manual** | O plano chegou a 100% | Propõe e gera um roteiro de QA na mesma pasta |
| **D — arquivar** | Depois do Modo C | Propõe mover a pasta para `plans/concluidos/` |

O formato que ela produz é o mesmo que o **plan-reader** (ferramenta `/planos`) sabe abrir, contar
progresso, anotar e marcar bugs.

## Requisitos

Node.js. Os três scripts de gravação são Node puro, sem nenhuma dependência — não há `npm install`.

## Instalar em outra máquina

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

## Arquivos

| Caminho | Papel |
|---|---|
| `SKILL.md` | Definição da skill: gatilhos, os modos e as regras invioláveis |
| `references/formato.md` | Spec canônica do formato de plano (embutida, vale em qualquer projeto) |
| `scripts/save_plano.mjs` | Grava o plano com slug/data corretos e trava anti-sobrescrita por UID |
| `scripts/save_teste_plano.mjs` | Grava o plano de teste manual ao lado do plano de implementação |
| `scripts/mover_concluidos.mjs` | Move a pasta inteira do plano para `plans/concluidos/` |
| `scripts/planmode_hook.mjs` | Hook `PostToolUse`/`ExitPlanMode` que lembra a skill |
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
