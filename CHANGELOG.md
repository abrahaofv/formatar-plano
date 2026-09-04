# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), versionamento
conforme [SemVer](https://semver.org/lang/pt-BR/).

## [Não lançado]

Em andamento: reestruturação da skill em roteador + referências por modo, entrevista em rodadas
antes de formatar, corte de fases por entrega completa, marcador de dependência entre itens, padrão
de refatoração ampla, Modo E (dividir plano grande em sub-planos) e marcador de consulta a skills do
projeto. Fecha como `v2.0.0`.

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

[Não lançado]: https://github.com/abrahaofv/formatar-plano/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/abrahaofv/formatar-plano/releases/tag/v1.0.0
