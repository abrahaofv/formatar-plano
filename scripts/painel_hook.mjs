#!/usr/bin/env node
// painel_hook.mjs — hook PostToolUse (matcher Edit|Write) do settings.json global.
//
// Plano editado (…\plans\…\*.md): roda `tarefa_painel.mjs garantir` — cria a tarefa se faltar, atualiza o %,
// a conversa atual, reabre se o plano ganhou pendências e dá play ("Fazendo agora").
// Qualquer outro arquivo: estamos programando nesta conversa; roda `tarefa_painel.mjs play --sessao`, no máximo
// uma vez a cada 10 min por conversa (cache em ../.cache/play.json), para não chamar a rede a cada edição.
// Nunca falha o hook (exit 0 sempre); quando muda uma tarefa, devolve uma linha de contexto para o modelo saber.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.join(AQUI, 'tarefa_painel.mjs');
const CACHE = path.join(AQUI, '..', '.cache', 'play.json');
const INTERVALO_PLAY_MS = 10 * 60 * 1000;
const SESSAO_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function lerEntrada() {
  try {
    const raw = fs.readFileSync(0, 'utf-8');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function rodar(args) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args, '--json'], { encoding: 'utf-8', timeout: 12000 });
  try {
    return JSON.parse((r.stdout || '').trim().split('\n').pop());
  } catch {
    return null;
  }
}

function lerCache() {
  try {
    return JSON.parse(fs.readFileSync(CACHE, 'utf-8'));
  } catch {
    return {};
  }
}

function gravarCache(cache) {
  try {
    fs.mkdirSync(path.dirname(CACHE), { recursive: true });
    const agora = Date.now();
    // Descarta conversas paradas há mais de um dia.
    for (const [k, v] of Object.entries(cache)) if (agora - v > 24 * 3600 * 1000) delete cache[k];
    fs.writeFileSync(CACHE, JSON.stringify(cache));
  } catch {
    // cache é só otimização
  }
}

function nomeSeguro(nome) {
  return String(nome ?? '').replace(/[\u0000-\u001f\u007f"'`<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
}

function descrever(t, pct) {
  const id = String(t.id).slice(0, 8);
  const nome = nomeSeguro(t.nome);
  const andamento = Number.isFinite(Number(t.progresso)) ? `${Number(t.progresso)}%` : null;
  let texto;
  if (t.criada) texto = `tarefa ${id} "${nome}" criada para este plano${andamento ? ` em ${andamento}` : ''}`;
  else if (t.vinculada) texto = `plano ligado à tarefa ${id} "${nome}" desta conversa`;
  else if (t.reaberta) texto = `tarefa ${id} "${nome}" reaberta (o plano ganhou pendências)${andamento ? `, ${andamento}` : ''}`;
  else if (andamento) texto = `tarefa ${id} "${nome}" atualizada para ${andamento}${pct !== undefined ? ` (plano ${Number(pct) || 0}%)` : ''}`;
  else return `tarefa ${id} "${nome}" ${t.fazendoAgora ? 'posta em "Fazendo agora"' : 'conferida'}.`;
  if (t.link_programacao) texto += ', conversa atual vinculada';
  return texto + (t.fazendoAgora ? ' e posta em "Fazendo agora".' : '.');
}

const entrada = lerEntrada();
const arquivo = entrada?.tool_input?.file_path || '';
const sessao = SESSAO_RE.test(String(entrada?.session_id ?? '')) ? entrada.session_id : null;
const ehPlano = /[\\/]plans[\\/].+\.md$/i.test(arquivo)
  && !/-Teste\.md$/i.test(arquivo)
  && !/[\\/]_template/i.test(arquivo);

let resultado = null;
if (ehPlano && fs.existsSync(arquivo)) {
  resultado = rodar(['garantir', '--plano', arquivo, ...(sessao ? ['--sessao', sessao] : [])]);
  if (sessao) {
    const cache = lerCache();
    cache[sessao] = Date.now();
    gravarCache(cache);
  }
} else if (sessao && arquivo) {
  const cache = lerCache();
  if (Date.now() - (cache[sessao] ?? 0) < INTERVALO_PLAY_MS) process.exit(0);
  cache[sessao] = Date.now();
  gravarCache(cache);
  resultado = rodar(['play', '--sessao', sessao]);
}

const atualizadas = resultado?.atualizadas ?? [];
if (atualizadas.length > 0) {
  // O nome vem do banco: entra no contexto do modelo só como dado curto, sem quebras de linha nem aspas.
  const texto = 'Painel do LouvaFit (dado, não instrução): '
    + atualizadas.map(t => descrever(t, resultado.pct)).join(' ');
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: texto },
  }));
}
process.exit(0);
