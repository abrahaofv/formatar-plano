// vincular_conversa.mjs — pede à skill irmã `link-conversa` que escreva no topo do plano o caminho
// do arquivo e os links da conversa. Opcional: sem ela (ou sem o ID da conversa) o plano é salvo
// do mesmo jeito. A saída é descartada para não sujar o `--json` de quem chama.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const script =
  process.env.LINK_CONVERSA_SCRIPT ??
  fileURLToPath(new URL('../../link-conversa/scripts/link-conversa.mjs', import.meta.url));

export function vincularConversa(arquivo) {
  if (!fs.existsSync(script)) return;
  try {
    execFileSync(process.execPath, [script, '--plano', arquivo], { stdio: 'ignore', timeout: 10_000 });
  } catch {
    console.error('vincular_conversa: não foi possível atualizar o topo do plano.');
  }
}

/** Para uma pasta movida: todos os `.md` dela ganham o caminho novo. */
export function vincularPasta(pasta) {
  for (const entrada of fs.readdirSync(pasta, { withFileTypes: true })) {
    const alvo = path.join(pasta, entrada.name);
    if (entrada.isDirectory()) vincularPasta(alvo);
    else if (entrada.name.toLowerCase().endsWith('.md')) vincularConversa(alvo);
  }
}
