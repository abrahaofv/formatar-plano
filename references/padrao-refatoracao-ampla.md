# Padrão: refatoração ampla (expandir → migrar → contrair)

Quando a mudança é mecânica mas atinge muitos pontos de uma vez (renomear uma coluna usada em 30
arquivos, trocar um helper compartilhado, unificar dois utilitários duplicados), ela não cabe numa
fatia vertical: qualquer edição única quebra tudo ao mesmo tempo e nenhuma fase fecha funcionando.
Estruture em três fases:

- **Expandir** — criar a forma nova ao lado da antiga, sem remover nada. Os dois caminhos
  funcionam, nada quebra.
- **Migrar em lotes** — um item por lote (por pasta, por módulo, dimensionado pelo tamanho do
  estrago), cada um bloqueado pelo item de expandir. Cada lote precisa deixar o projeto buildando
  sozinho — o caminho antigo ainda existe.
- **Contrair** — remover a forma antiga, agora sem nenhum chamador, bloqueado por todos os itens
  de migração.

Nunca junte expandir e contrair na mesma fase. Se nem os lotes conseguem ficar verdes sozinhos,
mantenha a sequência e adicione um item final de "integrar e verificar" bloqueado por todos eles.

## Exemplo

```markdown
### Fase 3 — Unificar phoneUtils.ts e telefone.ts (expandir)

- [ ] 3.1 Criar `lib/telefoneUnificado.ts` com a função nova, cobrindo os casos das duas

### Fase 4 — Migrar chamadores em lotes

- [ ] 4.1 Migrar Captura.tsx e Inscricao.tsx para o helper novo (bloqueado por: 3.1)
- [ ] 4.2 Migrar CardModal.tsx e KanbanColumn.tsx para o helper novo (bloqueado por: 3.1)

### Fase 5 — Contrair

- [ ] 5.1 Remover `phoneUtils.ts` e `telefone.ts` (bloqueado por: 4.1, 4.2)
```

Cada fase de migração é, ela mesma, uma fatia vertical — entrega um conjunto de chamadores
funcionando com a forma nova, verificável sozinho, sem esperar as demais.
