# Modo E — dividir plano grande em sub-planos

Objetivo: quando um plano fica grande demais pra ser executado (ou lido) de uma vez, quebrá-lo em
sub-planos independentes com um índice no topo, em vez de um arquivo único que ninguém acompanha.
Como os Modos C e D, é uma **proposta** — nunca automático.

1. **Gatilho**: no Modo A, antes de salvar, ou no Modo B, quando um plano em execução cresceu —
   quando o plano passar de **~6 fases ou ~40 itens**. Não pergunte de novo se o usuário já optou
   por manter esse plano inteiro numa interação anterior.
2. **Pergunte** via `AskUserQuestion` ("Sim, dividir em sub-planos" / "Não, manter num arquivo só").
3. **Se "Não"**: siga normalmente, sem dividir. A pergunta pode voltar mais tarde se o plano crescer
   ainda mais, mas não nesta mesma interação.
4. **Se "Sim"**, `plans/<dir>/plano.md` vira o **índice**:
   - Mantém `## Context` e `## Perguntas e decisões do planejamento` (se houver).
   - Ganha uma fase `### Fase 1 — Sub-planos`, com um item por sub-plano, na ordem de execução:
     `- [ ] 1.1 <nome do sub-plano> → 01-<slug>.md`.
   - As demais fases originais (as que vão virar sub-plano) saem do índice.
5. **Cada sub-plano** é um plano válido por si só, com sua própria estrutura completa (título,
   metadata, `## Context` de um parágrafo dizendo o que aquele pedaço entrega, e suas próprias
   fases `### Fase N — …`) — não um fragmento. Isso é o que permite a ferramenta `/planos` abrir e
   acompanhar cada um separadamente.
6. **Regra de corte**: sub-plano é fatia vertical, igual fase (ver a regra de corte por entrega
   completa em [modo-a-formatar.md](modo-a-formatar.md)). Nunca divida por camada técnica
   ("01-banco", "02-services", "03-telas").
7. **Salve cada sub-plano com o script**, na pasta do índice:
   ```bash
   node "$HOME/.claude/skills/formatar-plano/scripts/save_subplano.mjs" \
     --dir <pasta-do-indice> --content-file <arquivo-temp.md> --json
   ```
   O script numera automaticamente (`01-`, `02-`, …, pegando o maior já existente na pasta + 1) e
   nunca sobrescreve — em colisão, avança o número.
8. **Marque o item do índice** (`- [x] 1.1 ...`) quando o sub-plano correspondente chegar a 100%.
   Bumpe `Atualizado:` do índice na mesma edição (regra normal do Modo B).
9. **Os Modos C e D valem para a pasta inteira**, não por sub-plano: o plano de teste manual e o
   arquivamento em `plans/concluidos/` acontecem uma vez, quando **todos** os sub-planos (e,
   portanto, o índice) chegarem a 100% — não a cada sub-plano concluído individualmente.
