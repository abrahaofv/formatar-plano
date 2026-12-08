#!/usr/bin/env node
// tarefa_painel.mjs — liga um plano .md à tarefa no painel do LouvaFit (/admin/tarefas, tabela `tarefas`).
//
// Uso:
//   node tarefa_painel.mjs sync     --plano <plano.md> [--antes <caminho antigo>] [--json]
//   node tarefa_painel.mjs criar    --plano <plano.md> [--json]
//   node tarefa_painel.mjs vincular --plano <plano.md> --tarefa <id> [--json]
//   node tarefa_painel.mjs abertas  [--json]   (tarefas de Programação abertas e sem plano)
//   node tarefa_painel.mjs garantir --plano <plano.md> [--sessao <id>] [--json]
//   node tarefa_painel.mjs play     --sessao <id> [--json]
//
// sync     grava o % do plano nas tarefas vinculadas (progresso = min(99, pct); plano_progresso = pct),
//          a mesma regra da tela de tarefas (useSincronizarPlanos). Nunca toca tarefa Concluída/Cancelada.
//          Com --antes, as tarefas que apontavam para o caminho antigo passam a apontar para o novo (Modo D).
// criar    cria a tarefa: categoria Programação, Em andamento, fazer hoje, plano e conversa vinculados,
//          descrição = ## Context. Não duplica se já houver tarefa com aquele plano.
// vincular liga o plano a uma tarefa existente e roda o sync.
// garantir o que o hook roda a cada edição de plano: sync se já há tarefa; senão vincula a tarefa aberta
//          da mesma conversa; senão cria (só para plano.md com # e ### Fase, fora de concluidos/teste).
//          Também grava a conversa atual, reabre tarefa Concluída cujo plano ganhou pendências e dá play.
// play     "Fazendo agora" na tarefa aberta cuja conversa (link_programacao) é a sessão dada. O hook roda
//          a cada edição de arquivo da conversa, com cache de 10 min.
//
// Credenciais: VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY do .env do louvafit-site (painel.config.json
// ou LOUVAFIT_ENV mudam o caminho). A chave nunca é impressa. Falha de rede ou .env ausente: avisa numa
// linha e sai com 0 — o plano continua sendo o que importa.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(AQUI, '..', 'painel.config.json');
const ENCERRADAS = new Set(['Concluído', 'Cancelado']);
const TIMEOUT_MS = 8000;

// ---------- argumentos ----------

function parseArgs(argv) {
  const args = { cmd: argv[2], json: false };
  for (let i = 3; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') args.json = true;
    else if (a === '--plano') args.plano = argv[++i];
    else if (a === '--antes') args.antes = argv[++i];
    else if (a === '--tarefa') args.tarefa = argv[++i];
    else if (a === '--sessao') args.sessao = argv[++i];
    else if (a === '--quiet') args.quiet = true;
    else if (a === '--sem-play') args.semPlay = true;
    else sair(`argumento desconhecido: ${a}`, 1);
  }
  return args;
}

let ARGS = { json: false };

function sair(msg, code = 0) {
  if (ARGS.json) process.stdout.write(JSON.stringify({ ok: code === 0, aviso: msg }) + '\n');
  else if (!ARGS.quiet || code !== 0) console.error(`tarefa_painel: ${msg}`);
  process.exit(code);
}

function saida(obj, texto) {
  if (ARGS.json) process.stdout.write(JSON.stringify({ ok: true, ...obj }) + '\n');
  else if (texto && !ARGS.quiet) console.log(texto);
}

// ---------- config e credenciais ----------

function lerConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
  } catch {
    return {};
  }
}

function lerEnv(arquivo) {
  const env = {};
  for (const linha of fs.readFileSync(arquivo, 'utf-8').split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    env[m[1]] = m[2].replace(/^"(.*)"$/, '$1').replace(/^'(.*)'$/, '$1');
  }
  return env;
}

function credenciais(config) {
  const arquivo = process.env.LOUVAFIT_ENV || config.envPath || 'C:/git/louvafit-site/.env';
  if (!fs.existsSync(arquivo)) sair(`.env do painel não encontrado (${arquivo}); tarefa não atualizada.`);
  const env = lerEnv(arquivo);
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL;
  const chave = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) sair(`.env sem VITE_SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY (${arquivo}); tarefa não atualizada.`);
  return { url: url.replace(/\/$/, ''), chave };
}

let CRED;

async function rest(metodo, caminho, corpo) {
  const res = await fetch(`${CRED.url}/rest/v1/${caminho}`, {
    method: metodo,
    headers: {
      apikey: CRED.chave,
      Authorization: `Bearer ${CRED.chave}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const texto = await res.text();
  if (!res.ok) throw new Error(`${metodo} ${caminho.split('?')[0]} → HTTP ${res.status}: ${texto.slice(0, 300)}`);
  return texto ? JSON.parse(texto) : null;
}

// ---------- plano ----------

// Mesma forma que limparCaminhoPlano (louvafit-site src/lib/planReader.ts) grava no banco.
function limparCaminho(texto) {
  return String(texto ?? '')
    .trim()
    .replace(/^"(.*)"$/, '$1')
    .replace(/^'(.*)'$/, '$1')
    .replace(/^file:\/+/i, '')
    .trim();
}

function chaveCaminho(texto) {
  return limparCaminho(texto).replace(/\//g, '\\').toLowerCase();
}

function caminhoAbsoluto(texto) {
  return path.resolve(limparCaminho(texto)).replace(/\//g, '\\');
}

// Cópia de countChecklist de C:\git\plan-reader\local-server\plano-md.js — manter em sincronia,
// para o % daqui bater com o Leitor de Planos e com a tela de tarefas.
const MANAGED_BLOCK_RE = /<!-- planos-runner:anotacoes -->[\s\S]*?<!-- \/planos-runner:anotacoes -->/;
const FENCED_CODE_RE = /```[\s\S]*?```/g;

function countChecklist(rawContent) {
  const content = rawContent.replace(MANAGED_BLOCK_RE, '').replace(FENCED_CODE_RE, '');
  const lines = content.split('\n');
  const phaseIdxs = [];
  lines.forEach((l, i) => {
    if (/^###\s+Fase\s+/i.test(l)) phaseIdxs.push(i);
  });

  if (phaseIdxs.length === 0) {
    const doneAll = (content.match(/^[ \t]*-\s\[x\]/gim) || []).length;
    const totalAll = doneAll + (content.match(/^[ \t]*-\s\[ \]/gim) || []).length;
    return { done: doneAll, total: totalAll };
  }

  let done = 0;
  let total = 0;
  for (let p = 0; p < phaseIdxs.length; p++) {
    const bodyStart = phaseIdxs[p] + 1;
    let bodyEnd = p + 1 < phaseIdxs.length ? phaseIdxs[p + 1] : lines.length;
    if (p + 1 >= phaseIdxs.length) {
      for (let j = bodyStart; j < lines.length; j++) {
        if (/^##\s+/.test(lines[j]) && !/^###/.test(lines[j])) {
          bodyEnd = j;
          break;
        }
      }
    }
    for (let j = bodyStart; j < bodyEnd; j++) {
      const m = lines[j].match(/^(\s*)-\s\[( |x|X)\]\s/);
      if (!m) continue;
      total++;
      if (m[2].toLowerCase() === 'x') done++;
    }
  }
  return { done, total };
}

function lerPlano(caminho) {
  if (!fs.existsSync(caminho)) sair(`plano não encontrado: ${caminho}`, 1);
  const conteudo = fs.readFileSync(caminho, 'utf-8').replace(/\r\n/g, '\n');
  const { done, total } = countChecklist(conteudo);
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const titulo = (conteudo.match(/^#\s+(.+)$/m)?.[1] ?? path.basename(path.dirname(caminho))).trim();
  const ctx = conteudo.match(/^## Context[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/m)?.[1]?.trim() ?? '';
  // Conversa atual = linha **VS Code:** do bloco da link-conversa; as **Anterior:** são conversas passadas.
  const topo = conteudo.split(/^##\s/m)[0];
  const linhaVsCode = topo.split('\n').find(l => /^>\s*\*\*VS Code:\*\*/.test(l)) ?? topo;
  const conversa = linhaVsCode.match(URI_RE)?.[0] ?? null;
  const fases = /^###\s+Fase\s+/im.test(conteudo);
  return { conteudo, done, total, pct, titulo, contexto: ctx, conversa, fases, temTitulo: /^#\s+\S/m.test(conteudo) };
}

// Mesma regra de andamentoDoPlano (louvafit-site src/lib/planReader.ts): 100% concluiria a tarefa
// pelo trigger tarefas_progresso, e concluir é decisão de quem faz a tarefa.
const URI_RE = /vscode:\/\/anthropic\.claude-code\/open\?session=[0-9a-f-]+/i;
const SESSAO_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const uriDaSessao = id => (SESSAO_RE.test(String(id ?? '')) ? `vscode://anthropic.claude-code/open?session=${id}` : null);
const idDoLink = link => String(link ?? '').match(/open\?session=([0-9a-f-]+)/i)?.[1]?.toLowerCase() ?? null;

const andamentoDoPlano = pct => Math.min(99, Math.max(0, Math.round(pct)));

function hojeLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// ---------- comandos ----------

async function tarefasComPlano() {
  return rest('GET', 'tarefas?select=id,nome,status,progresso,plano_caminho,plano_progresso,link_programacao,arquivada'
    + '&arquivada=eq.false&plano_caminho=not.is.null');
}

// "Fazendo agora": abre a sessão do responsável em tarefa_sessoes, se ainda não houver uma aberta.
// O banco cuida do resto (início pela hora do servidor, e-mail de auth.users, "A fazer" → "Em andamento",
// fecha à meia-noite de SP). Uma sessão aberta por pessoa e tarefa, então checa antes de inserir.
async function iniciarFazendoAgora(tarefaId, config) {
  if (config.fazendoAgora === false || !config.responsavelEmail) return false;
  const { userId } = await donoDoPainel(config.responsavelEmail);
  const abertas = await rest('GET', `tarefa_sessoes?select=id,inicio&tarefa_id=eq.${tarefaId}&user_id=eq.${userId}&fim=is.null`);
  // Sessão aberta de outro dia é tratada como fechada pela tela; a trigger do insert a fecha de verdade.
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  if (abertas.some(s => new Date(s.inicio).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }) === hoje)) return false;
  await rest('POST', 'tarefa_sessoes', { tarefa_id: tarefaId, user_id: userId });
  return true;
}

async function playSeguro(tarefaId, config) {
  if (ARGS.semPlay) return false;
  try {
    return await iniciarFazendoAgora(tarefaId, config);
  } catch (err) {
    console.error(`tarefa_painel: tarefa gravada, mas "Fazendo agora" falhou: ${err.message}`);
    return false;
  }
}

// Atualiza as tarefas já ligadas ao plano. `conversa` é o link da conversa atual (ou null).
// playSempre: abre "Fazendo agora" em toda chamada (hook = estamos editando o plano); sem ele, só quando o % muda.
async function atualizarVinculadas(plano, planoAbs, antesAbs, conversa, config, { playSempre = false } = {}) {
  const alvos = new Set([chaveCaminho(planoAbs)]);
  if (antesAbs) alvos.add(chaveCaminho(antesAbs));
  const tarefas = (await tarefasComPlano()).filter(t => alvos.has(chaveCaminho(t.plano_caminho)));

  const atualizadas = [];
  for (const t of tarefas) {
    if (t.status === 'Cancelado') continue;
    const patch = {};
    const andamento = andamentoDoPlano(plano.pct);
    let reaberta = false;
    if (t.status === 'Concluído') {
      // Concluída só volta a andar se o plano ganhou pendências desde o último % gravado
      // (itens novos ou desmarcados). Concluir com o plano incompleto é decisão de quem faz a tarefa.
      const gravado = Number.isFinite(t.plano_progresso) ? t.plano_progresso : 100;
      if (!(plano.pct < gravado && plano.pct < 100)) {
        // Sem pendências novas: a tarefa fica como está, mas segue o plano se ele mudou de pasta (Modo D).
        if (chaveCaminho(t.plano_caminho) !== chaveCaminho(planoAbs)) {
          await rest('PATCH', `tarefas?id=eq.${t.id}`, { plano_caminho: planoAbs });
          atualizadas.push({ id: t.id, nome: t.nome, plano_caminho: planoAbs, reaberta: false, fazendoAgora: false });
        }
        continue;
      }
      Object.assign(patch, { status: 'Em andamento', concluido_em: null, progresso: andamento });
      reaberta = true;
    } else if (t.progresso !== andamento) patch.progresso = andamento;
    if (t.plano_progresso !== plano.pct) patch.plano_progresso = plano.pct;
    if (chaveCaminho(t.plano_caminho) !== chaveCaminho(planoAbs)) patch.plano_caminho = planoAbs;
    if (conversa && idDoLink(t.link_programacao) !== idDoLink(conversa)) patch.link_programacao = conversa;

    const mudouPct = patch.plano_progresso !== undefined || patch.progresso !== undefined;
    if (Object.keys(patch).length > 0) await rest('PATCH', `tarefas?id=eq.${t.id}`, patch);
    // Só abre sessão quando estamos trabalhando no plano, não numa simples troca de caminho (Modo D).
    const fazendoAgora = (playSempre || mudouPct) && !antesAbs ? await playSeguro(t.id, config) : false;
    if (Object.keys(patch).length === 0 && !fazendoAgora) continue;
    atualizadas.push({ id: t.id, nome: t.nome, ...patch, reaberta, fazendoAgora });
  }
  return { tarefas, atualizadas };
}

function textoAtualizadas(plano, tarefas, atualizadas) {
  if (tarefas.length === 0) return null;
  if (atualizadas.length === 0) return `Painel: ${tarefas.length} tarefa(s) já em ${plano.pct}%.`;
  return atualizadas.map(t => (t.progresso === undefined && t.plano_caminho)
    ? `Painel: "${t.nome}" agora aponta para o plano em ${t.plano_caminho}.`
    : `Painel: "${t.nome}" ${t.reaberta ? 'reaberta, ' : ''}→ ${andamentoDoPlano(plano.pct)}% (plano ${plano.pct}%, ${plano.done}/${plano.total})`
    + (t.link_programacao ? ', conversa atualizada' : '')
    + (t.fazendoAgora ? ', em "Fazendo agora".' : '.')).join('\n');
}

async function cmdSync(planoAbs, antesAbs, config) {
  const plano = lerPlano(planoAbs);
  const { tarefas, atualizadas } = await atualizarVinculadas(plano, planoAbs, antesAbs, plano.conversa, config);
  saida(
    { pct: plano.pct, done: plano.done, total: plano.total, vinculadas: tarefas.length, atualizadas },
    textoAtualizadas(plano, tarefas, atualizadas),
  );
}

// Plano que pode ganhar tarefa sozinho: plano.md com título e fases, fora de concluídos, testes e modelos.
function podeCriarSozinho(planoAbs, plano) {
  const p = planoAbs.replace(/\//g, '\\');
  return /\\plano\.md$/i.test(p)
    && !/\\plans\\concluidos\\/i.test(p)
    && !/-Teste\.md$/i.test(p)
    && !/\\_template/i.test(p)
    && plano.temTitulo && plano.fases;
}

async function cmdGarantir(planoAbs, sessao, config) {
  const plano = lerPlano(planoAbs);
  // A conversa que está editando o plano é a atual, mesmo que o hook da link-conversa ainda não tenha
  // reescrito o topo (os hooks rodam em paralelo).
  const conversa = uriDaSessao(sessao) ?? plano.conversa;
  const { tarefas, atualizadas } = await atualizarVinculadas(plano, planoAbs, null, conversa, config, { playSempre: true });
  if (tarefas.length > 0) {
    saida({ acao: 'sync', pct: plano.pct, done: plano.done, total: plano.total, vinculadas: tarefas.length, atualizadas },
      textoAtualizadas(plano, tarefas, atualizadas));
    return;
  }
  if (!podeCriarSozinho(planoAbs, plano)) {
    saida({ acao: 'nada', pct: plano.pct, vinculadas: 0, atualizadas: [] }, null);
    return;
  }
  // Tarefa aberta da mesma conversa, ainda sem plano: liga em vez de criar outra.
  const id = idDoLink(conversa);
  if (id) {
    const [daConversa] = await rest('GET', `tarefas?select=id,nome,status&arquivada=eq.false&plano_caminho=is.null`
      + `&status=not.in.(Concluído,Cancelado)&link_programacao=ilike.*${id}*&order=atualizado_em.desc&limit=1`);
    if (daConversa) {
      const patch = { plano_caminho: planoAbs, plano_progresso: plano.pct, progresso: andamentoDoPlano(plano.pct) };
      await rest('PATCH', `tarefas?id=eq.${daConversa.id}`, patch);
      const fazendoAgora = await playSeguro(daConversa.id, config);
      saida({ acao: 'vinculada', pct: plano.pct, atualizadas: [{ id: daConversa.id, nome: daConversa.nome, ...patch, vinculada: true, fazendoAgora }] },
        `Painel: plano ligado à tarefa "${daConversa.nome}" (${daConversa.id}) da mesma conversa, ${patch.progresso}%`
          + (fazendoAgora ? ', em "Fazendo agora".' : '.'));
      return;
    }
  }
  return cmdCriar(planoAbs, config, { conversa, plano });
}

// "Estamos programando": edição de qualquer arquivo na conversa vinculada à tarefa dá play nela.
async function cmdPlay(sessao, config) {
  if (!SESSAO_RE.test(String(sessao ?? ''))) sair('falta --sessao <id da conversa>', 1);
  const linhas = await rest('GET', `tarefas?select=id,nome,status&arquivada=eq.false`
    + `&status=not.in.(Concluído,Cancelado)&link_programacao=ilike.*${sessao.toLowerCase()}*&order=atualizado_em.desc&limit=1`);
  const t = linhas?.[0];
  if (!t) {
    saida({ acao: 'play', tarefa: null, atualizadas: [] }, null);
    return;
  }
  const fazendoAgora = await playSeguro(t.id, config);
  saida({ acao: 'play', tarefa: t.id, atualizadas: fazendoAgora ? [{ id: t.id, nome: t.nome, fazendoAgora }] : [] },
    fazendoAgora ? `Painel: "${t.nome}" em "Fazendo agora".` : null);
}

async function donoDoPainel(email) {
  const linhas = await rest('GET', `tarefas?select=user_id,criado_por_avatar_url&criado_por_email=eq.${encodeURIComponent(email)}`
    + '&order=criado_em.desc&limit=1');
  if (linhas?.[0]?.user_id) return { userId: linhas[0].user_id, avatar: linhas[0].criado_por_avatar_url ?? null };
  const res = await fetch(`${CRED.url}/auth/v1/admin/users?per_page=200`, {
    headers: { apikey: CRED.chave, Authorization: `Bearer ${CRED.chave}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const json = await res.json();
  const u = (json.users ?? []).find(x => (x.email ?? '').toLowerCase() === email.toLowerCase());
  if (!u) throw new Error(`usuário ${email} não encontrado no Supabase Auth`);
  return { userId: u.id, avatar: u.user_metadata?.avatar_url ?? null };
}

async function cmdCriar(planoAbs, config, { conversa: conversaDada, plano: planoLido } = {}) {
  const email = config.responsavelEmail;
  if (!email) sair(`defina "responsavelEmail" em ${CONFIG_PATH}`, 1);
  const plano = planoLido ?? lerPlano(planoAbs);
  const conversa = conversaDada ?? plano.conversa;

  const existente = (await tarefasComPlano()).find(t => chaveCaminho(t.plano_caminho) === chaveCaminho(planoAbs));
  if (existente) {
    saida({ criada: false, tarefa: existente }, `Painel: já existe a tarefa "${existente.nome}" (${existente.id}) com este plano; nada criado.`);
    return;
  }

  const categoria = (await rest('GET', `tarefa_categorias?select=id&nome=eq.${encodeURIComponent(config.categoria || 'Programação')}`))?.[0];
  const dono = await donoDoPainel(email);
  const [nova] = await rest('POST', 'tarefas', {
    nome: plano.titulo.slice(0, 200),
    status: 'Em andamento',
    fazer_em: hojeLocal(),
    responsavel_emails: [email],
    categoria_id: categoria?.id ?? null,
    descricao: plano.contexto.slice(0, 8000) || null,
    plano_caminho: planoAbs,
    plano_progresso: plano.pct,
    progresso: andamentoDoPlano(plano.pct),
    link_programacao: conversa,
    user_id: dono.userId,
    criado_por_email: email,
    criado_por_avatar_url: dono.avatar,
  });
  const fazendoAgora = await playSeguro(nova.id, config);
  saida(
    { acao: 'criada', criada: true, pct: plano.pct, tarefa: { id: nova.id, nome: nova.nome, conversa, pct: plano.pct, fazendoAgora },
      atualizadas: [{ id: nova.id, nome: nova.nome, progresso: andamentoDoPlano(plano.pct), criada: true, fazendoAgora }] },
    `Painel: tarefa "${nova.nome}" criada (${nova.id}), ${andamentoDoPlano(plano.pct)}%`
      + (conversa ? ', conversa vinculada' : ', sem link de conversa no topo do plano')
      + (fazendoAgora ? ', em "Fazendo agora".' : '.'),
  );
}

async function cmdVincular(planoAbs, id) {
  const plano = lerPlano(planoAbs);
  const [t] = await rest('GET', `tarefas?select=id,nome,status,link_programacao&id=eq.${encodeURIComponent(id)}`);
  if (!t) sair(`tarefa ${id} não encontrada`, 1);
  const patch = { plano_caminho: planoAbs, plano_progresso: plano.pct };
  if (!ENCERRADAS.has(t.status)) patch.progresso = andamentoDoPlano(plano.pct);
  if (!t.link_programacao && plano.conversa) patch.link_programacao = plano.conversa;
  await rest('PATCH', `tarefas?id=eq.${t.id}`, patch);
  saida({ tarefa: { id: t.id, nome: t.nome, ...patch } }, `Painel: "${t.nome}" vinculada ao plano, ${patch.progresso !== undefined ? patch.progresso + "%" : t.status} (plano ${plano.pct}%).`);
}

async function cmdAbertas(config) {
  const categoria = (await rest('GET', `tarefa_categorias?select=id&nome=eq.${encodeURIComponent(config.categoria || 'Programação')}`))?.[0];
  const filtroCat = categoria ? `&categoria_id=eq.${categoria.id}` : '';
  const linhas = await rest('GET', `tarefas?select=id,nome,status,progresso&arquivada=eq.false&plano_caminho=is.null`
    + `&status=not.in.(Concluído,Cancelado)${filtroCat}&order=atualizado_em.desc&limit=20`);
  saida({ tarefas: linhas }, linhas.map(t => `${t.id}  [${t.status}, ${t.progresso}%]  ${t.nome}`).join('\n') || 'Nenhuma tarefa aberta sem plano.');
}

// ---------- main ----------

async function main() {
  ARGS = parseArgs(process.argv);
  const config = lerConfig();
  if (!['sync', 'criar', 'vincular', 'abertas', 'garantir', 'play'].includes(ARGS.cmd)) {
    sair('uso: tarefa_painel.mjs sync|criar|vincular|abertas|garantir|play --plano <plano.md> [--tarefa <id>] [--antes <caminho>] [--sessao <id>] [--json]', 1);
  }
  if (!['abertas', 'play'].includes(ARGS.cmd) && !ARGS.plano) sair('falta --plano <caminho do plano.md>', 1);
  CRED = credenciais(config);
  const planoAbs = ARGS.plano ? caminhoAbsoluto(ARGS.plano) : null;

  if (ARGS.cmd === 'sync') return cmdSync(planoAbs, ARGS.antes ? caminhoAbsoluto(ARGS.antes) : null, config);
  if (ARGS.cmd === 'criar') return cmdCriar(planoAbs, config);
  if (ARGS.cmd === 'abertas') return cmdAbertas(config);
  // Sem --sessao, usa a conversa do Claude Code que rodou o comando (variável que ele exporta no Bash).
  const sessao = ARGS.sessao ?? process.env.CLAUDE_CODE_SESSION_ID;
  if (ARGS.cmd === 'garantir') return cmdGarantir(planoAbs, sessao, config);
  if (ARGS.cmd === 'play') return cmdPlay(sessao, config);
  if (!ARGS.tarefa) sair('falta --tarefa <id>', 1);
  return cmdVincular(planoAbs, ARGS.tarefa);
}

main().catch(err => sair(`painel não atualizado: ${err.message}`));
