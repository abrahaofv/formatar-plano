#!/usr/bin/env node
// mover_concluidos.mjs — arquiva um plano (Modo D): move a pasta INTEIRA de
// plans/<dir>/ para plans/concluidos/<dir>/, preservando o nome e levando junto qualquer
// arquivo colocado nela (ex.: o -Teste.md do Modo C).
//
// Diferente de save_plano.mjs/save_teste_plano.mjs (que gravam conteúdo novo), este script move
// uma pasta já existente — a trava anti-sobrescrita atua no NOME DA PASTA de destino, não num
// arquivo.
//
// Uso:
//   node mover_concluidos.mjs --dir <pasta-do-plano> [--plans-root <dir>] [--json]
//
// Garantias (não dependem do julgamento do modelo):
//   - NUNCA sobrescreve: se plans/concluidos/<dir>/ já existe, move para
//     plans/concluidos/<dir>-<uid>/ com um UID curto único (só o último segmento do caminho
//     ganha o sufixo — parents intermediários, ex. "mobile/", são preservados).
//   - Confina origem e destino a dentro de plans/ e recusa mover o que já está em concluidos/
//     ou ignorados/ (mesma convenção de pastas mutuamente exclusivas da ferramenta /planos).
//   - Limpeza best-effort: se a pasta-mãe da origem ficar vazia após o move (e não for a própria
//     plans/), remove ela — mesma semântica non-recursiva do POST /planos/move do local-server.
//
// Saída: caminho absoluto da pasta final (ou JSON com --json).

import fs from 'node:fs';
import path from 'node:path';
import { vincularPasta } from './vincular_conversa.mjs';

function parseArgs(argv) {
  const args = { json: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') args.json = true;
    else if (a === '--dir') args.dir = argv[++i];
    else if (a === '--plans-root') args.plansRoot = argv[++i];
    else fail(`Argumento desconhecido: ${a}`);
  }
  return args;
}

function fail(msg) {
  console.error(`mover_concluidos: ${msg}`);
  process.exit(1);
}

// Mesma ordem de preferência dos outros scripts desta skill.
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

  if (!args.dir) fail('forneça --dir <pasta-do-plano> (relativa a plans/)');
  const dir = String(args.dir).trim().replace(/^\/+|\/+$/g, '');
  if (!dir) fail('--dir inválido');
  if (dir === 'concluidos' || dir.startsWith('concluidos/')) fail('esse plano já está em concluidos/');
  if (dir === 'ignorados' || dir.startsWith('ignorados/')) fail('plano está em ignorados/ — restaure antes de arquivar');

  let plansRoot = args.plansRoot ? path.resolve(args.plansRoot) : resolvePlansRoot(process.cwd());
  if (!fs.existsSync(plansRoot)) fail(`pasta plans/ não existe: ${plansRoot} — passe --plans-root explicitamente.`);

  const srcDir = path.resolve(plansRoot, dir);
  const relSrc = path.relative(plansRoot, srcDir);
  if (relSrc.startsWith('..') || path.isAbsolute(relSrc)) fail('--dir fora de plans/ — recusado');
  if (!fs.existsSync(srcDir) || !fs.statSync(srcDir).isDirectory()) fail(`pasta não encontrada: plans/${dir}`);

  // Trava anti-sobrescrita: só o último segmento do caminho ganha o sufixo em colisão —
  // parents intermediários (ex. "mobile/") são preservados.
  const parentRel = path.dirname(dir); // "." quando dir não tem subpasta
  const baseName = path.basename(dir);
  let finalDirRel = dir;
  let destDir = path.join(plansRoot, 'concluidos', finalDirRel);
  let guard = 0;
  while (fs.existsSync(destDir)) {
    const suffixed = `${baseName}-${shortUid()}`;
    finalDirRel = parentRel === '.' ? suffixed : path.join(parentRel, suffixed);
    destDir = path.join(plansRoot, 'concluidos', finalDirRel);
    if (++guard > 50) fail('não consegui achar um nome de pasta livre em concluidos/ (colisões demais)');
  }

  const relDest = path.relative(plansRoot, destDir);
  if (relDest.startsWith('..') || path.isAbsolute(relDest)) fail('destino fora de plans/ — recusado');

  fs.mkdirSync(path.dirname(destDir), { recursive: true });
  fs.renameSync(srcDir, destDir);
  vincularPasta(destDir);

  // Limpeza best-effort da pasta-mãe da origem, se ficou vazia (nunca a própria plans/).
  const srcParent = path.dirname(srcDir);
  if (srcParent !== plansRoot) {
    try {
      if (fs.readdirSync(srcParent).length === 0) fs.rmdirSync(srcParent);
    } catch {
      // não falha o move por causa da limpeza
    }
  }

  if (args.json) {
    process.stdout.write(JSON.stringify({ path: destDir, dir: `concluidos/${finalDirRel.split(path.sep).join('/')}` }, null, 2) + '\n');
  } else {
    process.stdout.write(destDir + '\n');
  }
}

main();
