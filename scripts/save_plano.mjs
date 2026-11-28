#!/usr/bin/env node
// save_plano.mjs — grava um plano no diretório plans/ do projeto atual com trava anti-sobrescrita.
//
// Uso:
//   node save_plano.mjs --content-file <arquivo.md> [--title "..."] [--plans-root <dir>] [--json]
//   cat plano.md | node save_plano.mjs --stdin [--title "..."] [--json]
//
// Garantias (não dependem do julgamento do modelo):
//   - NUNCA sobrescreve: se plans/YYYY-MM-DD-<slug>/plano.md já existe, cria
//     plans/YYYY-MM-DD-<slug>-<uid>/plano.md com um UID curto único.
//   - Confina a escrita a plans/ e exige extensão .md (espelha resolveSafe de routes/planos.js).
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
    else if (a === '--title') args.title = argv[++i];
    else if (a === '--plans-root') args.plansRoot = argv[++i];
    else fail(`Argumento desconhecido: ${a}`);
  }
  return args;
}

function fail(msg) {
  console.error(`save_plano: ${msg}`);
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
//   4. fallback: <cwd>/plans (criada na hora se não existir)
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

// kebab-case: minúsculas, sem acentos, só [a-z0-9-], colapsado, aparado, limitado.
function slugify(title) {
  const base = String(title)
    .replace(/`/g, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // remove diacríticos
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return base || 'plano';
}

function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function shortUid() {
  // base36 de timestamp + random → 5 chars, colisão improvável.
  return (Date.now().toString(36) + Math.random().toString(36).slice(2)).slice(-5);
}

function extractTitle(content) {
  const m = content.match(/^#\s+(.+?)\s*$/m);
  return m ? m[1] : null;
}

function main() {
  const args = parseArgs(process.argv);

  let content;
  if (args.contentFile) content = fs.readFileSync(args.contentFile, 'utf-8');
  else if (args.stdin) content = readStdin();
  else fail('forneça --content-file <arquivo> ou --stdin');

  content = content.replace(/\r\n/g, '\n'); // normaliza CRLF (Windows)
  if (!content.trim()) fail('conteúdo vazio');

  // Validação estrutural: título + ao menos uma fase.
  if (!/^#\s+.+/m.test(content)) fail('conteúdo sem título (# ) na primeira linha');
  if (!/^###\s+Fase\s+/im.test(content)) fail('conteúdo sem fases (### Fase N — …) — não é um plano formatado');

  const title = args.title || extractTitle(content);
  if (!title) fail('não foi possível determinar o título');

  // Resolve plansRoot (cria a pasta se ainda não existir).
  let plansRoot = args.plansRoot ? path.resolve(args.plansRoot) : resolvePlansRoot(process.cwd());
  if (!fs.existsSync(plansRoot)) fs.mkdirSync(plansRoot, { recursive: true });

  const slug = slugify(title);
  const base = `${today()}-${slug}`;

  // Trava anti-sobrescrita: procura um nome de pasta livre.
  let dirName = base;
  let targetDir = path.join(plansRoot, dirName);
  let guard = 0;
  while (fs.existsSync(targetDir) || fs.existsSync(path.join(targetDir, 'plano.md'))) {
    dirName = `${base}-${shortUid()}`;
    targetDir = path.join(plansRoot, dirName);
    if (++guard > 50) fail('não consegui achar um nome de pasta livre (colisões demais)');
  }

  // Confinamento: targetDir tem que ficar dentro de plansRoot.
  const rel = path.relative(plansRoot, targetDir);
  if (rel.startsWith('..') || path.isAbsolute(rel)) fail('caminho fora de plans/ — recusado');

  const target = path.join(targetDir, 'plano.md');
  if (path.extname(target) !== '.md') fail('destino não é .md — recusado');

  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(target, content, 'utf-8');
  vincularConversa(target);

  if (args.json) {
    process.stdout.write(JSON.stringify({ path: target, dir: targetDir, slug, title }, null, 2) + '\n');
  } else {
    process.stdout.write(target + '\n');
  }
}

main();
