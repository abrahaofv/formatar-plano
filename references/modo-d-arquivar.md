# Modo D — arquivar em concluídos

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
5. **Atualize a tarefa do painel** para o novo caminho (senão ela perde o vínculo):
   ```bash
   node "$HOME/.claude/skills/formatar-plano/scripts/tarefa_painel.mjs" sync \
     --plano "<novo caminho>\plano.md" --antes "<caminho antigo>\plano.md"
   ```
6. **Relate** ao usuário o caminho final devolvido pelo script.
