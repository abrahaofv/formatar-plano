# Modo A — formatar & salvar

Objetivo: transformar um plano bruto no formato canônico e gravá-lo em
`plans/YYYY-MM-DD-<slug>/plano.md`, **direto**, com trava anti-sobrescrita.

1. **Obtenha o conteúdo-fonte** do plano (o plano aprovado do plan mode, o arquivo temporário, ou o
   texto na conversa).
2. **Feche as decisões em aberto antes de formatar (entrevista em rodadas).** Se o plano bruto ainda
   tem pontos ambíguos, escolhas não feitas ou suposições silenciosas, entreviste o usuário **antes**
   de formatar — plano salvo com decisão em aberto vira retrabalho.
   - Monte a **fronteira**: todas as perguntas que já dá pra responder agora, sem depender da
     resposta de outra pergunta ainda aberta. Pergunta cuja resposta muda conforme outra pergunta
     desta mesma rodada pertence à rodada **seguinte**, não a esta.
   - Faça a fronteira inteira numa rodada só, via `AskUserQuestion`, com sua recomendação marcada em
     cada pergunta.
   - Com as respostas, recalcule a fronteira (o que foi respondido destrava o que dependia dele) e
     faça a próxima rodada. Acabou quando não sobra pergunta.
   - **Fatos são com você, decisões são com o usuário**: se a pergunta se responde lendo código,
     arquivo ou config, vá ler em vez de perguntar. Só leve ao usuário o que só ele sabe (preferência,
     prioridade, escopo, contexto de negócio).
   - Se o plano veio de uma sessão de plan mode em que essas perguntas já foram feitas, não repita —
     as respostas já dadas viram a seção `## Perguntas e decisões do planejamento` (passo 3 abaixo).
3. **Verifique perguntas feitas via `AskUserQuestion`** durante a sessão de plan mode que gerou este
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
4. **Leia `docs/formato-planos.md` do projeto atual, se existir; senão siga
   [formato.md](formato.md)** (spec embutida da skill) para reestruturar:
   - Linha 1: `# Título` curto e descritivo.
   - `## Context` (1–2 parágrafos) explicando problema/decisão/resultado esperado.
   - `## Perguntas e decisões do planejamento` (só se houver, ver passo 3 acima).
   - Seções `##` livres opcionais (arquitetura, decisões, regras).
   - Fases `### Fase N — Nome` (em-dash `—`, não hífen) agrupando o conteúdo por assunto real.
     **Prefira cortar por entrega completa, não por camada técnica**: cada fase atravessa todas as
     camadas que precisa (banco + service + tela + teste) e termina em algo demonstrável sozinho —
     "Fase 1 — Primeiro canal funcionando ponta a ponta", não "Fase 1 — todas as migrations /
     Fase 2 — todos os services / Fase 3 — toda a UI". Duas exceções legítimas: fase de fundação
     sem nada a demonstrar ainda (scaffolding, dependência nova), e refatoração ampla (ver
     [padrao-refatoracao-ampla.md](padrao-refatoracao-ampla.md)).
   - Itens `- [ ] N.M Texto`, numerados sequencialmente dentro da fase. Quando um item só puder
     começar depois de outro que **não** é o anterior imediato, marque no fim da linha:
     `(bloqueado por: N.M)` (ver [formato.md](formato.md#dependência-entre-itens)).
   - **Marcador de consulta a skills do projeto**: se o item cria arquivo novo, tabela, policy, RPC
     ou rota, verifique se há skill de arquitetura ou segurança disponível na sessão para este
     projeto (ex.: `louvafit-architect`, `louvafit-security`) e, se houver, marque
     `(consultar: <skill>)` no fim da linha — mais de uma cabe no mesmo item, separadas por vírgula
     (ver [formato.md](formato.md#marcador-de-consulta-a-skills-do-projeto)). Nenhum marcador em
     projeto sem skill aplicável.
   - **Preserve todo o conteúdo** — cada bullet/ação do original vira um item; não invente nem resuma.
   - **Não** inclua o bloco `<!-- planos-runner:anotacoes -->` (é a ferramenta `/planos` que cria).
5. **Preencha a linha de metadata** logo abaixo do título, com data+hora atuais nos dois campos.
   Obtenha a hora real (não chute):
   ```bash
   date "+%Y-%m-%d %H:%M:%S"
   ```
   Linha exata: `> **Criado:** YYYY-MM-DD HH:mm:ss · **Atualizado:** YYYY-MM-DD HH:mm:ss`
6. **Salve com o script** (garante slug/data corretos e nunca sobrescreve). Escreva o markdown num
   arquivo temporário e rode, a partir da raiz do projeto:
   ```bash
   node "$HOME/.claude/skills/formatar-plano/scripts/save_plano.mjs" \
     --content-file <arquivo-temp.md> --json
   ```
   O script deriva o slug do título, resolve o caminho `plans/YYYY-MM-DD-<slug>/plano.md` (criando
   `plans/` automaticamente se ainda não existir no projeto), e **se já existir**, cria
   `plans/YYYY-MM-DD-<slug>-<uid>/plano.md` em vez de sobrescrever. Ele valida que o conteúdo tem
   título + fase e confina a escrita a `plans/`. Imprime o caminho final.
7. O script já escreveu no topo o caminho completo e os links desta conversa (skill
   `link-conversa`); **releia o arquivo antes de editá-lo**.
8. **Tarefa no painel do LouvaFit** (vale para plano de qualquer projeto). Depois de salvo, pergunte
   via `AskUserQuestion` "Criar a tarefa deste plano no painel do LouvaFit?" com as opções
   **Criar tarefa (Recomendado)** — nasce em Programação, Em andamento, fazer hoje, com plano, conversa
   e descrição (o `## Context`) vinculados, já em "Fazendo agora"; **Vincular a uma tarefa existente**; **Não**.
   - Criar: `node "$HOME/.claude/skills/formatar-plano/scripts/tarefa_painel.mjs" criar --plano "<caminho>"`.
     O script não duplica: se já houver tarefa com aquele plano, só informa.
   - Vincular: liste as candidatas com `tarefa_painel.mjs abertas` (Programação, abertas, sem plano),
     pergunte qual (`AskUserQuestion`) e rode `tarefa_painel.mjs vincular --plano "<caminho>" --tarefa <id>`.
   - Registre o resultado (nome e id da tarefa, ou "sem tarefa") em `## Registro de execução` do plano.
   - Se o script avisar que o `.env` do painel não existe nesta máquina, siga sem a tarefa e diga isso.
   Daí em diante o hook `painel_hook.mjs` mantém o andamento da tarefa a cada edição do plano.
9. **Relate** ao usuário o caminho salvo. Não peça confirmação antes de salvar (decisão do usuário:
   salvar direto), mas o script já garante que nada existente é sobrescrito.
