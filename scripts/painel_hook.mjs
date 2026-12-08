#!/usr/bin/env node
// painel_hook.mjs — hook PostToolUse (matcher Edit|Write) do settings.json global.
//
// Quando o arquivo editado é um plano (…\plans\…\*.md), roda `tarefa_painel.mjs sync` para gravar o %
// do plano na tarefa vinculada do painel do LouvaFit, sem depender da tela de tarefas aberta.
// Qualquer outro arquivo: sai na hora. Nunca falha o hook (exit 0 sempre); quando atualiza uma
// tarefa, devolve uma linha de contexto para o modelo saber.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function lerEntrada() {
  try {
    const raw = fs.readFileSync(0, 'utf-8');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const entrada = lerEntrada();
const arquivo = entrada?.tool_input?.file_path || '';
const ehPlano = /[\\/]plans[\\/].+\.md$/i.test(arquivo)
  && !/-Teste\.md$/i.test(arquivo)
  && !/[\\/]_template/i.test(arquivo);
if (!ehPlano || !fs.existsSync(arquivo)) process.exit(0);

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), 'tarefa_painel.mjs');
const r = spawnSync(process.execPath, [script, 'sync', '--plano', arquivo, '--json'], {
  encoding: 'utf-8',
  timeout: 12000,
});

let resultado = null;
try {
  resultado = JSON.parse((r.stdout || '').trim().split('\n').pop());
} catch {
  process.exit(0);
}

const atualizadas = resultado?.atualizadas ?? [];
if (atualizadas.length > 0) {
  const texto = atualizadas
    .map(t => `Painel do LouvaFit: tarefa "${t.nome}" atualizada para ${t.progresso ?? '—'}% (plano ${resultado.pct}%)`
      + (t.fazendoAgora ? ' e posta em "Fazendo agora".' : '.'))
    .join(' ');
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: texto },
  }));
}
process.exit(0);
