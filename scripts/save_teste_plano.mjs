#!/usr/bin/env node
// save_teste_plano.mjs — grava o plano de teste manual do Modo C ao lado do plano de
// implementação original, em plans/<dir>/<basename>-Teste.md, com trava anti-sobrescrita.
//
// Diferença chave em relação a save_plano.mjs: o destino não é uma pasta nova — é a pasta
// EXISTENTE do plano de implementação original (passada via --dir), pra manter o plano de teste
// ao lado do plano.md que ele testa, em vez de isolado numa árvore separada (plans/testes/).
//
// Uso:
//   node save_teste_plano.mjs --dir <pasta-do-plano-original> --content-file <arquivo.md> [--plans-root <dir>] [--json]
//   cat teste.md | node save_teste_plano.mjs --dir <pasta-do-plano-original> --stdin [--json]
//
// Garantias (não dependem do julgamento do modelo):
//   - NUNCA sobrescreve: se plans/<dir>/<basename>-Teste.md já existe, cria
//     plans/<dir>/<basename>-Teste-<uid>.md com um UID curto único.
//   - Confina a escrita a plans/<dir>/ e exige extensão .md.
//   - Valida que o conteúdo tem título (# ) e ao menos uma fase (### Fase N — …), senão aborta.
//
// Saída: caminho absoluto do arquivo gravado (ou JSON com --json).

import fs from 'node:fs';
import path from 'node:path';
import { vincularConversa } from './vincular_conversa.mjs';

function parseArgs(argv) {
  const args = { json: false, stdin: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') args.json = true;
    else if (a === '--stdin') args.stdin = true;
    else if (a === '--content-file') args.contentFile = argv[++i];
    else if (a === '--dir') args.dir = argv[++i];
    else if (a === '--plans-root') args.plansRoot = argv[++i];
    else fail(`Argumento desconhecido: ${a}`);
  }
  return args;
}

function fail(msg) {
  console.error(`save_teste_plano: ${msg}`);
  process.exit(1);
}

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf-8');
  } catch {
    return '';
  }
}

// Resolve o plansRoot subindo a partir do cwd, nesta ordem de preferência:
//   1. docs/formato-planos.md presente (projeto com spec local, ex. louvafit-site) → <dir>/plans
//   2. uma pasta plans/ já existente em algum ancestral → essa pasta
//   3. raiz do repo git (.git) → <git-root>/plans
//   4. fallback: <cwd>/plans
function resolvePlansRoot(start) {
  let dir = path.resolve(start);
  let gitRoot = null;
  for (;;) {
    if (fs.existsSync(path.join(dir, 'docs', 'formato-planos.md'))) return path.join(dir, 'plans');
    if (fs.existsSync(path.join(dir, 'plans'))) return path.join(dir, 'plans');
    if (!gitRoot && fs.existsSync(path.join(dir, '.git'))) gitRoot = dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return path.join(gitRoot || process.cwd(), 'plans');
}

function shortUid() {
  return (Date.now().toString(36) + Math.random().toString(36).slice(2)).slice(-5);
}

function main() {
  const args = parseArgs(process.argv);

  if (!args.dir) fail('forneça --dir <pasta-do-plano-de-implementação-original> (relativa a plans/)');
  const dir = String(args.dir).trim().replace(/^\/+|\/+$/g, '');
  if (!dir) fail('--dir inválido');

  let content;
  if (args.contentFile) content = fs.readFileSync(args.contentFile, 'utf-8');
  else if (args.stdin) content = readStdin();
  else fail('forneça --content-file <arquivo> ou --stdin');

  content = content.replace(/\r\n/g, '\n'); // normaliza CRLF (Windows)
  if (!content.trim()) fail('conteúdo vazio');

  // Validação estrutural: título + ao menos uma fase (mesma regra do Modo A / planoParser.ts).
  if (!/^#\s+.+/m.test(content)) fail('conteúdo sem título (# ) na primeira linha');
  if (!/^###\s+Fase\s+/im.test(content)) fail('conteúdo sem fases (### Fase N — …) — não é um plano de teste formatado');

  // Resolve plansRoot. Diferente do save_plano.mjs, aqui NÃO criamos a pasta se faltar: o --dir
  // tem que apontar pra um plano de implementação que já existe (ver checagem abaixo).
  let plansRoot = args.plansRoot ? path.resolve(args.plansRoot) : resolvePlansRoot(process.cwd());
  if (!fs.existsSync(plansRoot)) fail(`pasta plans/ não existe: ${plansRoot} — passe --plans-root explicitamente.`);

  const targetDir = path.resolve(plansRoot, dir);

  // Confinamento: targetDir tem que ficar dentro de plansRoot.
  const relDir = path.relative(plansRoot, targetDir);
  if (relDir.startsWith('..') || path.isAbsolute(relDir)) fail('--dir fora de plans/ — recusado');
  if (!fs.existsSync(targetDir)) fail(`pasta do plano original não existe: plans/${dir}`);

  const basename = path.basename(targetDir);

  // Trava anti-sobrescrita: como o arquivo entra na MESMA pasta do plano.md original, a
  // colisão é resolvida no nome do arquivo (não numa subpasta nova).
  let filename = `${basename}-Teste.md`;
  let target = path.join(targetDir, filename);
  let guard = 0;
  while (fs.existsSync(target)) {
    filename = `${basename}-Teste-${shortUid()}.md`;
    target = path.join(targetDir, filename);
    if (++guard > 50) fail('não consegui achar um nome de arquivo livre (colisões demais)');
  }

  if (path.extname(target) !== '.md') fail('destino não é .md — recusado');

  fs.writeFileSync(target, content, 'utf-8');
  vincularConversa(target);

  if (args.json) {
    process.stdout.write(JSON.stringify({ path: target, dir: targetDir, filename }, null, 2) + '\n');
  } else {
    process.stdout.write(target + '\n');
  }
}

main();
