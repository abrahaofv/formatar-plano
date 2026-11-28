#!/usr/bin/env node
// save_subplano.mjs — grava um sub-plano do Modo E dentro da pasta do plano-índice, em
// plans/<dir>/NN-<slug>.md, com numeração automática e trava anti-sobrescrita.
//
// Diferença chave em relação a save_plano.mjs: o destino não é uma pasta nova — é a pasta
// EXISTENTE do plano-índice (passada via --dir), e o nome do arquivo carrega um prefixo
// numérico de ordem de execução (01, 02, …) em vez de data.
//
// Uso:
//   node save_subplano.mjs --dir <pasta-do-indice> --content-file <arquivo.md> [--seq N] [--plans-root <dir>] [--json]
//   cat subplano.md | node save_subplano.mjs --dir <pasta-do-indice> --stdin [--seq N] [--json]
//
// Garantias (não dependem do julgamento do modelo):
//   - Numeração automática: pega o maior NN-*.md já existente na pasta e usa NN+1 (começa em 01).
//     --seq força um número específico, mas ainda respeita a trava abaixo.
//   - NUNCA sobrescreve: se plans/<dir>/NN-<slug>.md já existe, avança NN até achar um livre.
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
    else if (a === '--seq') args.seq = argv[++i];
    else if (a === '--plans-root') args.plansRoot = argv[++i];
    else fail(`Argumento desconhecido: ${a}`);
  }
  return args;
}

function fail(msg) {
  console.error(`save_subplano: ${msg}`);
  process.exit(1);
}

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf-8');
  } catch {
    return '';
  }
}

// Mesma ordem de preferência de save_plano.mjs / save_teste_plano.mjs.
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

// Mesma slugificação de save_plano.mjs.
function slugify(title) {
  const base = String(title)
    .replace(/`/g, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return base || 'subplano';
}

function extractTitle(content) {
  const m = content.match(/^#\s+(.+?)\s*$/m);
  return m ? m[1] : null;
}

function nextSeq(targetDir) {
  let max = 0;
  if (fs.existsSync(targetDir)) {
    for (const name of fs.readdirSync(targetDir)) {
      const m = name.match(/^(\d{2})-.*\.md$/);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    }
  }
  return max + 1;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

function main() {
  const args = parseArgs(process.argv);

  if (!args.dir) fail('forneça --dir <pasta-do-plano-índice> (relativa a plans/)');
  const dir = String(args.dir).trim().replace(/^\/+|\/+$/g, '');
  if (!dir) fail('--dir inválido');

  let content;
  if (args.contentFile) content = fs.readFileSync(args.contentFile, 'utf-8');
  else if (args.stdin) content = readStdin();
  else fail('forneça --content-file <arquivo> ou --stdin');

  content = content.replace(/\r\n/g, '\n');
  if (!content.trim()) fail('conteúdo vazio');

  if (!/^#\s+.+/m.test(content)) fail('conteúdo sem título (# ) na primeira linha');
  if (!/^###\s+Fase\s+/im.test(content)) fail('conteúdo sem fases (### Fase N — …) — não é um sub-plano formatado');

  const title = extractTitle(content);
  if (!title) fail('não foi possível determinar o título');

  let plansRoot = args.plansRoot ? path.resolve(args.plansRoot) : resolvePlansRoot(process.cwd());
  if (!fs.existsSync(plansRoot)) fail(`pasta plans/ não existe: ${plansRoot} — passe --plans-root explicitamente.`);

  const targetDir = path.resolve(plansRoot, dir);

  const relDir = path.relative(plansRoot, targetDir);
  if (relDir.startsWith('..') || path.isAbsolute(relDir)) fail('--dir fora de plans/ — recusado');
  if (!fs.existsSync(targetDir)) fail(`pasta do plano-índice não existe: plans/${dir}`);

  const slug = slugify(title);
  let seq = args.seq ? parseInt(args.seq, 10) : nextSeq(targetDir);
  if (!Number.isFinite(seq) || seq < 1) fail('--seq inválido');

  let filename = `${pad2(seq)}-${slug}.md`;
  let target = path.join(targetDir, filename);
  let guard = 0;
  while (fs.existsSync(target)) {
    seq += 1;
    filename = `${pad2(seq)}-${slug}.md`;
    target = path.join(targetDir, filename);
    if (++guard > 50) fail('não consegui achar um número livre (colisões demais)');
  }

  if (path.extname(target) !== '.md') fail('destino não é .md — recusado');

  fs.writeFileSync(target, content, 'utf-8');
  vincularConversa(target);

  if (args.json) {
    process.stdout.write(JSON.stringify({ path: target, dir: targetDir, filename, seq, slug, title }, null, 2) + '\n');
  } else {
    process.stdout.write(target + '\n');
  }
}

main();
