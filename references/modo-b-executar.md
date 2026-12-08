# Modo B — acompanhar execução

Objetivo: manter o `.md` do plano em execução como um documento vivo, sem quebrar o parser nem
colidir com a ferramenta `/planos`.

1. **Localize o plano** correspondente à tarefa atual em `plans/**` (normalmente o que você acabou
   de criar no Modo A, ou o que o usuário aprovou). Se a mensagem citou o plano só pelo nome (sem
   caminho), atualize antes o topo com os links desta conversa (se a skill `link-conversa` estiver
   instalada), e então leia-o:
   ```bash
   node "$HOME/.claude/skills/link-conversa/scripts/link-conversa.mjs" --plano "<caminho do plano.md>"
   ```
2. **Antes de implementar um item marcado `(consultar: <skill>)`**, acione a skill citada e só
   depois escreva código. Se a consulta mudar a decisão em relação ao que o item dizia (outro
   arquivo, outra tabela, outra abordagem), registre isso no `## Registro de execução` (passo 5
   abaixo) — não silenciosamente troque o plano.
3. **Ao concluir um item ou fase**, marque a checkbox no corpo: `- [ ]` → `- [x]`. Isso é uma edição
   direta sancionada pelo `CLAUDE.md`. Não altere o texto do item além da checkbox; não remova nada.
4. **Bumpe `Atualizado:`** na **mesma edição** — troque a data/hora do campo `Atualizado` para agora
   (`date "+%Y-%m-%d %H:%M:%S"`). Preserve o campo `Criado`. Essa é a regra de datas do projeto para
   edições diretas do `.md`.
   **Painel do LouvaFit:** o hook `painel_hook.mjs` (Edit/Write em `plans/**.md`) roda sozinho o
   `garantir`: cria a tarefa se faltar, grava o % (`progresso` até 99%, `plano_progresso` real) e a
   conversa atual em `link_programacao`, reabre a tarefa Concluída se o plano ganhou itens novos ou
   desmarcados, e põe a tarefa em **Fazendo agora** (sessão em `tarefa_sessoes`, sem duplicar a
   aberta hoje; o banco fecha à meia-noite). Editar qualquer outro arquivo na conversa vinculada
   também dá play na tarefa pausada (no máximo uma checagem a cada 10 min).
   Se a checkbox foi marcada por outro meio (sed, script, Codex), rode à mão:
   `node "$HOME/.claude/skills/formatar-plano/scripts/tarefa_painel.mjs" garantir --plano "<caminho>"`
   (conversa de `CLAUDE_CODE_SESSION_ID`; outra conversa: `--sessao <id>`; `--sem-play` não abre
   sessão). O script nunca conclui a tarefa (isso é decisão humana).
5. **Registre andamento, pendências e bugs** numa seção própria — crie/estenda uma seção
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
6. **Status final**: quando **todos** os itens estiverem `- [x]`, adicione uma seção `## Status Final`
   resumindo a conclusão (o que ficou pronto, o que ficou fora de escopo). Logo em seguida, siga
   para o **Modo C** (propor plano de teste manual) e, depois de resolvido, para o **Modo D**
   (propor arquivar em `plans/concluidos/`) — nessa ordem, porque o Modo D move a pasta inteira e
   o teste do Modo C precisa existir antes disso pra ser levado junto.

**Segurança do Modo B:** só edita um plano **existente** — nunca cria, duplica ou renumera itens.
Se não encontrar o plano correspondente, pergunte ao usuário em vez de criar um novo.
