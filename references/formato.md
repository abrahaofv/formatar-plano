# Formato de plano — resumo operacional

> Este arquivo é a spec canônica **por padrão**, embutida na skill `formatar-plano` e válida em
> qualquer projeto. Se o projeto atual também tiver seu próprio `docs/formato-planos.md` (caso do
> louvafit-site), esse arquivo local tem precedência — é a fonte de verdade viva *daquele projeto*,
> e vence em caso de divergência.
>
> **Outras cópias desta spec** (mesma regra nova precisa entrar nas três, ou o projeto com cópia
> local ignora a mudança): `louvafit-site/docs/formato-planos.md` e
> `plan-reader/docs/formato-planos.md` (fallback do plan-reader para projetos sem cópia própria).

## Estrutura canônica

```markdown
# Título do Plano

> **Criado:** YYYY-MM-DD HH:mm:ss · **Atualizado:** YYYY-MM-DD HH:mm:ss

## Context

Problema/necessidade, o que foi decidido, resultado esperado.

## <Seções livres opcionais>

Arquitetura, decisões, regras. Quantas `##` forem necessárias.

### Fase 1 — Nome da fase

- [ ] 1.1 Item acionável
- [ ] 1.2 Outro item

### Fase 2 — Nome da próxima fase

- [ ] 2.1 Item acionável
```

## Regras do formato (impostas pelo parser `src/lib/planoParser.ts` no LouvaFit, onde presente)

- **Título**: primeira linha, `# `.
- **Metadata**: blockquote logo abaixo do título. Regex canônica:
  `/\*\*Criado:\*\*\s*(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}:\d{2}))?.*?\*\*Atualizado:\*\*\s*(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}:\d{2}))?/`
  A hora é opcional na leitura, mas toda escrita nova grava data+hora.
- **Fases**: `### Fase N — Nome` (o parser casa `^###\s+Fase\s+`). Use o em-dash `—`.
- **Itens**: `- [ ]` / `- [x]`, opcionalmente prefixados por `N.M ` (id estável entre edições),
  podendo terminar com `(bloqueado por: N.M)`.
- **Formatado** = tem ao menos uma fase (`phases.length > 0`). Sem fases → seção "Sem formatação".

## Dependência entre itens

Fases são sequenciais por convenção, mas nem toda dependência real respeita essa ordem. Quando um
item só puder começar depois de outro que não é o anterior imediato, marque no fim da linha:

`- [ ] 3.2 Migrar os imports para o helper novo (bloqueado por: 1.4)`

- Só quando a ordem das fases não capturar a dependência — item que depende do anterior na mesma
  fase não precisa de marcador.
- Sempre o id `N.M` de quem bloqueia, nunca prosa ("depois do banco"). Vários:
  `(bloqueado por: 1.4, 2.1)`.
- É texto puro no fim do item: o parser trata como parte do texto, não quebra o `/planos` nem a
  contagem de progresso.

## Marcador de consulta a skills do projeto

Quando um item cria arquivo novo, tabela, policy, RPC ou rota — decisão estrutural que uma skill de
arquitetura ou segurança do projeto (quando existir uma disponível na sessão) deveria opinar antes
do código ser escrito — marque no fim da linha:

`- [ ] 2.1 Definir onde vive o service novo (consultar: louvafit-architect)`

- Um marcador por skill relevante; mais de uma cabe no mesmo item: `(consultar: louvafit-architect,
  louvafit-security)`.
- Só em projetos que têm skill aplicável disponível na sessão — nenhum projeto sem isso ganha
  marcador vazio ou genérico.
- Convive com `(bloqueado por: N.M)` no mesmo item, nessa ordem:
  `(bloqueado por: 1.4) (consultar: louvafit-architect)`.
- Também é texto puro — mesma garantia do marcador de dependência, não quebra o parser nem a
  contagem de progresso.

## Bloco gerenciado (NÃO editar à mão — com 1 exceção)

```
<!-- planos-runner:anotacoes -->
...gerado pela ferramenta /planos...
<!-- /planos-runner:anotacoes -->
```
É onde a UI `/planos` guarda notas/bugs por item (formato:
`- [itemId] nota|bug (timestampISO) [resolvido]: texto`). A skill não reordena, apaga nem edita
texto/timestamp/itemId aqui. Para registrar bugs/pendências durante a execução, use uma seção
livre `## Registro de execução`.

**Exceção:** ao corrigir e validar (ex. build passando) o bug/nota relatado, pode apender
` [resolvido]` ao final da linha correspondente — só essa tag, só na linha já corrigida. Se a
validação depende de verificação manual no navegador (login, dado real) que você não pode fazer,
não marque — deixe para o usuário e documente no `## Registro de execução`.

## Topo com o caminho e os links da conversa

Gerado pela skill `link-conversa` (opcional) logo abaixo da linha de metadata, uma informação por
linha:

```markdown
> **Arquivo:** `C:\git\projeto\plans\2026-11-27-exemplo\plano.md`
> **Conversa:** Título da conversa · 27/11/2026 22:05
> **VS Code:** [abrir](vscode://anthropic.claude-code/open?session=<id>) `vscode://anthropic.claude-code/open?session=<id>`
> **Terminal:** `cd "C:\git"; claude --resume <id>`
> **Anterior:** Título · data · [abrir](vscode://…) · `cd "C:\git"; claude --resume <id>`
```

- Não editar à mão: o script reconhece o bloco pelos rótulos e só altera o que vem antes do
  primeiro `##`.
- Não usa `**Criado:**`/`**Atualizado:**` e não conta como edição (`Atualizado` não muda).
- A conversa atual muda quando outra conversa cita o caminho do plano na mensagem ou altera o
  arquivo; ficam até 5 anteriores. Ao arquivar, o caminho é atualizado.
- Os links valem só no computador onde a conversa aconteceu. Plano sem o bloco continua válido.

## Regra de datas

- Criar plano: `Criado` e `Atualizado` = agora.
- Editar o `.md` direto (fora da ferramenta): bumpar `Atualizado` = agora na mesma edição; `Criado`
  imutável.
- Editar pela ferramenta `/planos`: bump automático (não é o caso desta skill).
- Sempre obter a hora real: `date "+%Y-%m-%d %H:%M:%S"`. Nunca inventar.

## Convenção de pastas

- Ativos: `plans/YYYY-MM-DD-<kebab-do-titulo>/plano.md`.
- Concluídos (ao arquivar): mover a pasta para `plans/concluidos/YYYY-MM-DD-<slug>/`.
- Colisão de nome: nunca sobrescrever — adicionar sufixo UID: `plans/YYYY-MM-DD-<slug>-<uid>/`.

## Seção opcional: Perguntas e decisões do planejamento

Gravada pela skill (Modo A) quando a sessão de plan mode que originou o plano usou `AskUserQuestion`
uma ou mais vezes. Fica logo após `## Context`, antes de qualquer outra seção livre ou da primeira
fase. Formato estruturado (não prosa livre) para que a ferramenta `/planos` consiga extrair e
exibir com destaque visual em vez de texto corrido:

```markdown
## Perguntas e decisões do planejamento

#### <texto da pergunta 1>
- Alternativas: **Opção A** — descrição da opção A | **Opção B** — descrição da opção B (Recomendado)
- Escolhida: **Opção B**

#### <texto da pergunta 2, multiSelect>
- Alternativas: **A** — descrição | **B** — descrição | **C** — descrição
- Escolhidas: **A**, **C**

#### <texto da pergunta 3, resposta livre via "Other">
- Alternativas: **A** — descrição | **B** — descrição
- Escolhida (texto livre): "texto digitado pelo usuário"
```

- Cada pergunta é um heading `#### ` (h4) — não colide com `### Fase` nem com outras seções `##`.
- `- Alternativas:` lista as opções oferecidas separadas por ` | `, cada uma `**Label** — descrição`,
  com `(Recomendado)` ao final quando aplicável.
- Resposta: `- Escolhida:` (single-select), `- Escolhidas:` (multiSelect, labels separados por `, `),
  ou `- Escolhida (texto livre): "..."` (resposta digitada via "Other").
- Sem nenhuma outra formatação dentro do bloco — é o que garante a extração confiável.
- Se nenhuma pergunta foi feita na sessão, a seção não é incluída (nunca uma seção vazia).
- Seção somente-leitura: não é editável pela ferramenta `/planos`, só exibida. Se o conteúdo não
  bater exatamente com esse formato, a ferramenta simplesmente trata como texto livre normal — não
  quebra nada.

## Planos de teste manual (Modo C)

Gerados quando um plano de implementação chega a 100% e o usuário aceita a proposta de plano de
teste. O plano de teste entra **na mesma pasta** do plano de implementação original, ao lado do
`plano.md` — não em uma árvore separada. Isso mantém os dois documentos juntos: quem abre a pasta
do plano (no explorador de arquivos ou na ferramenta `/planos`) já vê o teste do lado.

- Caminho: `plans/<dir>/<dir>-Teste.md`, onde `<dir>` é o nome **literal** da pasta do plano de
  implementação original (ex.: `2026-07-10-campo-conclusao`, com a data — não uma nova
  slugificação do título).
- Colisão de nome: nunca sobrescrever — sufixo UID no nome do arquivo:
  `plans/<dir>/<dir>-Teste-<uid>.md`.
- Gravado via `scripts/save_teste_plano.mjs --dir <dir> --content-file <arquivo>`.
- Mesma exigência estrutural do Modo A: título `# ` + ao menos uma fase `### Fase N — …`.
- Convenções antigas (arquivo solto em `plans/testes/<slug>-testes.md`, ou a subpasta dedicada
  `plans/testes/<slug>/<slug>-Teste.md` de uma versão anterior deste Modo C) ficaram obsoletas —
  planos de teste já existentes nesses formatos continuam válidos onde estão, só não é mais assim
  que novos são criados.

**Seção `## Protocolo de segurança`** — incluir quando a implementação tocou Supabase (services,
hooks, migrations, tabelas); omitir em mudanças puramente estáticas/UI. Texto padrão (estilo do
plano de teste mais recente/enxuto do projeto, `2026-07-09-correcao-tarefas-testes.md`):

```markdown
## Protocolo de segurança

- Banco de produção — usar prefixo __e2e_test_DELETE_ME__ em dados criados durante o teste
- Limpar dados de teste após validar (desfazer/deletar)
- Não alterar dados existentes de produção
```
