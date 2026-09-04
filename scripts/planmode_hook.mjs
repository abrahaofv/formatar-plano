#!/usr/bin/env node
// planmode_hook.mjs — hook PostToolUse (matcher ExitPlanMode) que nudga a skill formatar-plano.
//
// Vive no settings.json GLOBAL: dispara em qualquer projeto, sempre — a skill formatar-plano é
// project-agnostic (spec embutida em references/formato.md, plans/ criada automaticamente se não
// existir).

import fs from 'node:fs';

function readStdinJson() {
  try {
    const raw = fs.readFileSync(0, 'utf-8');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

readStdinJson(); // consome stdin (não usado além disso — o nudge dispara incondicionalmente)

const context = [
  'O usuário acabou de aprovar um plano em plan mode.',
  'Use a skill `formatar-plano` (Modo A) para reformatar o plano aprovado no padrão canônico',
  '(título, metadata Criado/Atualizado, ## Context, fases ### Fase N — …, itens - [ ] N.M) e',
  'salvá-lo direto via `scripts/save_plano.mjs` em plans/YYYY-MM-DD-<slug>/plano.md',
  '(o script cria plans/ se faltar e tem trava anti-sobrescrita por UID).',
  'Em seguida, durante a execução, use o Modo B para marcar itens concluídos e bumpar Atualizado:.',
].join(' ');

process.stdout.write(JSON.stringify({
  hookSpecificOutput: {
    hookEventName: 'PostToolUse',
    additionalContext: context,
  },
}));
process.exit(0);
