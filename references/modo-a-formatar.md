# Modo A — formatar & salvar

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
     [formato.md](formato.md)):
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
   [formato.md](formato.md)** (spec embutida da skill) para reestruturar:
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
