# Modo C — gerar plano de teste manual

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
