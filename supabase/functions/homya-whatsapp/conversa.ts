// Mya no WhatsApp (piloto, 12/12/2026) — o que acontece com cada mensagem. Puro: a Meta, o banco, o Auth e a IA chegam de fora
// (Deps), então tudo roda no Jest com a Meta simulada e pessoas fictícias. Quem liga as peças reais é o index.ts.
//
// Caminho de uma mensagem:
//  1. receberWebhook: confere a assinatura nos bytes originais, lê o lote, separa os status, guarda cada mensagem na fila
//     (deduplicada pelo id da Meta, conteúdo no cofre) e só então responde 200.
//  2. processarFila: uma mensagem por vez por remetente (a ordem e o token de renovação não se atropelam), até 3 tentativas.
//  3. tratar: código de conexão > vínculo > comandos > botões > pedido livre para a Mya. Sem vínculo válido, nada da conta aparece.
//  4. Gravação nunca é direta: vira proposta (uso único, 15 min, presa à pessoa, ao vínculo, à casa e ao conteúdo) com
//     Confirmar/Cancelar; ao confirmar, o acesso à casa é conferido de novo; o "Pronto" só sai depois que o banco gravou;
//     Desfazer por 10 minutos, também de uso único.
import type { Armazem, Item, Proposta, Vinculo } from './armazem.ts';
import type { Delegacao } from './delegacao.ts';
// @ts-ignore o Deno exige a extensão .ts; o Jest aceita
import { assinaturaValida, dentroDaJanela, hex, lerWebhook, mensagemComBotoes, mensagemComLista, mensagemDeTexto, type Botao, type Destino, type Json, type Mensagem } from './meta.ts';
// @ts-ignore o Deno exige a extensão .ts; o Jest aceita
import { previa, type Casa, type Motor, type Sessao } from './motor.ts';
// @ts-ignore o Deno exige a extensão .ts; o Jest aceita
import { acharCodigo, chaveDaFila, chavesDe, impressao, rotuloDoRemetente, type Chaves, type Cofre } from './seguranca.ts';

export type Deps = {
  armazem: Armazem;
  motor: Motor;
  delegacao: Delegacao;
  cofre: Cofre;
  pimenta: string;
  /** Manda uma mensagem pela Cloud API. true = a Meta aceitou. */
  enviar(corpo: Json): Promise<boolean>;
  agora(): Date;
  /** Só códigos de evento, nunca texto, telefone, BSUID ou token. */
  log(evento: string): void;
};
export type CfgWebhook = { segredoDoApp: string; waba: string; numeroId: string; ligado: boolean };

export const VALIDADE_PROPOSTA_MS = 15 * 60_000;
export const VALIDADE_DESFAZER_MS = 10 * 60_000;
export const HISTORICO_MS = 30 * 60_000;
export const MAX_HISTORICO = 6;
export const MAX_POR_DIA = 40; // pedidos à Mya por vínculo por dia (além da cota do plano e do teto geral)
export const MAX_CODIGOS_POR_HORA = 5; // tentativas de código por remetente
export const MAX_AVISOS_SEM_VINCULO = 1; // a cada 10 minutos, para quem não está conectado

export const TEXTOS = {
  ajuda:
    'Oi! Eu sou a Mya, do Homya. Por aqui eu consigo:\n• dizer o que você tem hoje e amanhã\n• mostrar seus compromissos e a lista de compras\n' +
    '• criar tarefa, compromisso, anotação e pôr itens nas compras (sempre com Confirmar antes)\n\n' +
    'Palavras que eu entendo: *casa* (trocar de casa), *padrão* (a casa de sempre), *desconectar* (tirar este WhatsApp do Homya) e *suporte*.\n' +
    'Finanças, fotos, áudios e grupos ainda não funcionam por aqui.',
  suporte: 'Para falar com a gente, abra o app Homya › Seu perfil › Ajuda, ou escreva para homya.app@gmail.com.',
  semVinculo: 'Este WhatsApp não está conectado a uma conta do Homya. Para conectar, abra o app Homya › Sua Mya › Conectar WhatsApp.',
  codigoOk: 'Recebi o código. Agora volte ao app Homya e toque em *Confirmar* para terminar.',
  codigoRuim: 'Esse código venceu ou já foi usado. Gere outro no app, em Sua Mya › Conectar WhatsApp.',
  muitosCodigos: 'Muitas tentativas. Espere uma hora e gere um código novo no app.',
  soTexto: 'Por enquanto eu só entendo mensagens de texto.',
  piloto: 'A Mya no WhatsApp está em teste e ainda não foi liberada para a sua conta.',
  revogado: 'A conexão deste WhatsApp com o Homya acabou (foi desligada no app ou ficou 30 dias sem uso). Para voltar, conecte de novo em Sua Mya.',
  fora: 'Não consegui falar com o Homya agora. Tente de novo em instantes.',
  limiteDia: 'Você chegou ao limite de pedidos por WhatsApp de hoje. Amanhã eu volto, e no app a Mya segue igual.',
  semCasa: 'Sua conta ainda não tem casa no Homya. Abra o app uma vez para criar.',
  qualCasa: 'Você tem mais de uma casa. Em qual eu mexo?',
  qualPadrao: 'Qual casa fica como a de sempre?',
  desconectar: 'Quer tirar este WhatsApp do Homya? Depois disso eu não leio nem mudo mais nada da sua conta por aqui.',
  desconectado: 'Pronto, este WhatsApp não está mais conectado ao Homya. Para voltar, conecte de novo em Sua Mya.',
  ficou: 'Tudo bem, continua conectado.',
  jaFeito: 'Isso já foi feito.',
  fazendo: 'Já estou fazendo isso. Se não aparecer no app em instantes, confira lá antes de pedir de novo.',
  cancelada: 'Esse pedido foi cancelado.',
  vencida: 'Esse pedido venceu. Se ainda quiser, mande de novo.',
  naoAchada: 'Não achei esse pedido.',
  cancelou: 'Cancelado. Nada foi mudado.',
  semAcesso: 'Você não tem mais acesso a essa casa, então não mudei nada.',
  desfeito: 'Desfeito.',
  desfazerVencido: 'Não dá mais para desfazer por aqui. Mude no app.',
} as const;

const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z ]/g, '').trim().replace(/\s+/g, ' ');
export type Comando = 'ajuda' | 'suporte' | 'desconectar' | 'casa' | 'padrao' | null;
export function comandoDe(texto: string | null): Comando {
  if (!texto || texto.length > 30) return null;
  const t = normalizar(texto);
  if (['ajuda', 'menu', 'comandos', 'help'].includes(t)) return 'ajuda';
  if (['suporte', 'atendimento', 'falar com alguem'].includes(t)) return 'suporte';
  if (['desconectar', 'desvincular', 'sair', 'parar'].includes(t)) return 'desconectar';
  if (['casa', 'trocar casa', 'trocar de casa', 'mudar de casa'].includes(t)) return 'casa';
  if (['padrao', 'casa padrao', 'casa de sempre'].includes(t)) return 'padrao';
  return null;
}

/** O id dos botões: "<ação>:<proposta>:<marca>" (a marca prende o botão ao conteúdo), "casa:<id>", "pad:<id>", "sair:sim|nao". */
export type Toque = { acao: 'ok' | 'no' | 'un'; id: string; marca: string } | { acao: 'casa' | 'pad'; id: string } | { acao: 'sair'; sim: boolean };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function lerToque(id: string | null): Toque | null {
  if (!id) return null;
  const p = id.split(':');
  if ((p[0] === 'ok' || p[0] === 'no' || p[0] === 'un') && p.length === 3 && UUID.test(p[1]) && /^[0-9a-f]{8}$/.test(p[2])) return { acao: p[0], id: p[1], marca: p[2] };
  if ((p[0] === 'casa' || p[0] === 'pad') && p.length === 2 && UUID.test(p[1])) return { acao: p[0], id: p[1] };
  if (p[0] === 'sair' && p.length === 2 && (p[1] === 'sim' || p[1] === 'nao')) return { acao: 'sair', sim: p[1] === 'sim' };
  return null;
}

/** A marca do conteúdo: os 8 primeiros do SHA-256 de pessoa + vínculo + casa + itens. */
export async function marcaDe(user: string, vinculo: string, casa: string, itens: Item[]): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([user, vinculo, casa, itens])));
  return hex(b).slice(0, 8);
}

/* ---------- 1. o webhook ---------- */

export type Recebido = { status: number; filas: string[]; mensagens: number; status_meta: number; repetidas: number };

export async function receberWebhook(d: Deps, cfg: CfgWebhook, bytes: Uint8Array, assinatura: string | null): Promise<Recebido> {
  const vazio = { filas: [], mensagens: 0, status_meta: 0, repetidas: 0 };
  if (!(await assinaturaValida(bytes, assinatura, cfg.segredoDoApp))) { d.log('wa.assinatura_invalida'); return { status: 401, ...vazio }; }
  let corpo: unknown;
  try { corpo = JSON.parse(new TextDecoder().decode(bytes)); } catch { d.log('wa.json_invalido'); return { status: 400, ...vazio }; }
  // desligado: aceita (a Meta para de reenviar) e não guarda nada
  if (!cfg.ligado) { d.log('wa.desligado'); return { status: 200, ...vazio }; }
  const lido = lerWebhook(corpo, cfg);
  for (const s of lido.status) if (s.estado === 'failed') d.log(`wa.status_falhou:${s.erro ?? '?'}`);
  const filas = new Set<string>();
  let repetidas = 0;
  for (const m of lido.mensagens) {
    if (m.grupo) { d.log('wa.grupo_ignorado'); continue; } // grupos ficam fora do piloto
    const chaves = await chavesDe(d.pimenta, m.de);
    const fila = chaveDaFila(chaves);
    const novo = await d.armazem.guardarEntrada({ id: await impressao(d.pimenta, 'msg', m.wamid), fila, quando: m.quando, conteudo: await d.cofre.cifrar(JSON.stringify(m)) });
    if (novo) filas.add(fila); else repetidas++;
  }
  if (lido.ignorados) d.log(`wa.ignorados:${lido.ignorados}`);
  return { status: 200, filas: [...filas], mensagens: lido.mensagens.length, status_meta: lido.status.length, repetidas };
}

/* ---------- 2. a fila ---------- */

/** Processa a fila de um remetente (ou as pendentes de qualquer um, sem fila), uma por vez. */
export async function processarFila(d: Deps, fila?: string, maximo = 10): Promise<number> {
  let n = 0;
  for (; n < maximo; n++) {
    const e = await d.armazem.pegarEntrada(fila);
    if (!e) break;
    let ok = false;
    try {
      const bruto = await d.cofre.decifrar(e.conteudo);
      if (bruto) await tratar(d, JSON.parse(bruto) as Mensagem);
      ok = true; // conteúdo ilegível também fecha: tentar de novo não muda nada
    } catch {
      d.log('wa.falha_ao_tratar');
    }
    await d.armazem.fecharEntrada(e.id, ok);
  }
  return n;
}

/* ---------- 3. cada mensagem ---------- */

const destinoDe = (m: Mensagem): Destino => ({ bsuid: m.de.bsuid, telefone: m.de.telefone });

export async function tratar(d: Deps, m: Mensagem): Promise<void> {
  const destino = destinoDe(m);
  const agoraSeg = Math.floor(d.agora().getTime() / 1000);
  // a janela de atendimento: depois de 24 h da mensagem da pessoa não se responde (o piloto não usa modelo)
  if (!dentroDaJanela(m.quando, agoraSeg)) { d.log('wa.fora_da_janela'); return; }
  const responder = (t: string, botoes?: Botao[]) => enviar(d, botoes?.length ? mensagemComBotoes(destino, t, botoes) : mensagemDeTexto(destino, t));
  const chaves = await chavesDe(d.pimenta, m.de);

  // o código de conexão vale mesmo sem vínculo (é assim que o vínculo nasce)
  const codigo = acharCodigo(m.texto);
  if (codigo) return void (await receberCodigo(d, chaves, m, codigo, responder));

  const v = await d.armazem.acharVinculo(chaves);
  if (!v) {
    // nada da conta aparece; e só um aviso a cada 10 minutos, para não virar custo nem spam
    if (await d.armazem.contar(`aviso:${chaveDaFila(chaves)}`, 600, MAX_AVISOS_SEM_VINCULO)) await responder(TEXTOS.semVinculo);
    return;
  }
  // a Meta mandou o BSUID e o telefone juntos, e o vínculo é só do telefone: o BSUID passa a valer (nunca o contrário por suposição)
  if (!v.chave_b && chaves.b && chaves.t && v.chave_t === chaves.t) await d.armazem.atualizarVinculo(v.id, { chave_b: chaves.b });

  const cmd = comandoDe(m.texto);
  if (cmd === 'ajuda') return void (await responder(TEXTOS.ajuda));
  if (cmd === 'suporte') return void (await responder(TEXTOS.suporte));
  if (cmd === 'desconectar') return void (await responder(TEXTOS.desconectar, [{ id: 'sair:sim', titulo: 'Desconectar' }, { id: 'sair:nao', titulo: 'Cancelar' }]));

  const toque = lerToque(m.botao);
  if (toque?.acao === 'sair') {
    if (!toque.sim) return void (await responder(TEXTOS.ficou));
    return void (await desconectar(d, v, responder));
  }

  if (m.outro) return void (await responder(TEXTOS.soTexto));
  if (m.botao && !toque) return void (await responder(TEXTOS.naoAchada));

  // daqui para baixo tudo usa a conta da pessoa: o token delegado, conferido no Auth agora
  const acesso = await tokenDe(d, v);
  if ('erro' in acesso) return void (await responder(acesso.erro === 'revogado' ? TEXTOS.revogado : TEXTOS.fora));
  const sessao = await d.motor.sessao(acesso.token);
  if (!sessao || sessao.user !== v.user_id) { d.log('wa.sessao_diferente'); return void (await responder(TEXTOS.fora)); }
  if (!sessao.homya2) return void (await responder(TEXTOS.piloto));
  await d.armazem.atualizarVinculo(v.id, { uso: true });

  const casas = await d.motor.casas(acesso.token);
  if (!casas) return void (await responder(TEXTOS.fora));
  if (!casas.length) return void (await responder(TEXTOS.semCasa));

  if (cmd === 'casa' || cmd === 'padrao') return void (await perguntarCasa(d, destino, casas, cmd === 'casa' ? 'casa' : 'pad'));
  if (toque?.acao === 'casa' || toque?.acao === 'pad') {
    const c = casas.find(x => x.id === toque.id); // o id do botão só vale se a casa é da pessoa AGORA
    if (!c) return void (await responder(TEXTOS.semAcesso));
    await d.armazem.atualizarVinculo(v.id, toque.acao === 'casa' ? { casa_atual: c.id, historico_cifrado: null, historico_ate: null } : { casa_padrao: c.id, casa_atual: c.id, historico_cifrado: null, historico_ate: null });
    return void (await responder(toque.acao === 'casa' ? `Agora estou na casa "${c.name}". Pode mandar o pedido.` : `"${c.name}" ficou como a casa de sempre.`));
  }
  if (toque && 'marca' in toque) return void (await tocarProposta(d, v, sessao, acesso.token, casas, toque, responder));

  await pedidoLivre(d, v, sessao, acesso.token, casas, m, destino, responder);
}

type Responder = (t: string, botoes?: Botao[]) => Promise<boolean>;

async function enviar(d: Deps, corpo: Json | null): Promise<boolean> {
  if (!corpo) return false;
  const ok = await d.enviar(corpo).catch(() => false);
  if (!ok) d.log('wa.envio_falhou');
  return ok;
}

async function receberCodigo(d: Deps, k: Chaves, m: Mensagem, codigo: string, responder: Responder) {
  if (!(await d.armazem.contar(`codigo:${chaveDaFila(k)}`, 3600, MAX_CODIGOS_POR_HORA))) return void (await responder(TEXTOS.muitosCodigos));
  const r = await d.armazem.receberDesafio({
    codigo: await impressao(d.pimenta, 'cod', codigo), chave_b: k.b, chave_t: k.t,
    destino_cifrado: await d.cofre.cifrar(JSON.stringify(destinoDe(m))), rotulo_cifrado: await d.cofre.cifrar(rotuloDoRemetente(m.de)),
  });
  await responder(r ? TEXTOS.codigoOk : TEXTOS.codigoRuim);
}

/** O token de acesso da pessoa: renova pela autorização delegada e guarda o novo token de renovação (gira a cada uso). */
async function tokenDe(d: Deps, v: Vinculo): Promise<{ token: string } | { erro: 'revogado' | 'falha' }> {
  const refresh = await d.cofre.decifrar(v.refresh_cifrado);
  if (!refresh) { await d.armazem.revogarVinculo(v.id, null); return { erro: 'revogado' }; }
  const r = await d.delegacao.renovar(refresh);
  if ('erro' in r) {
    if (r.erro === 'revogado') await d.armazem.revogarVinculo(v.id, null);
    d.log(`wa.delegacao_${r.erro}`);
    return r;
  }
  if (!(await d.armazem.trocarRefresh(v.id, v.refresh_versao, await d.cofre.cifrar(r.refresh)))) d.log('wa.refresh_concorrente');
  return { token: r.acesso };
}

async function desconectar(d: Deps, v: Vinculo, responder: Responder) {
  const refresh = await d.cofre.decifrar(v.refresh_cifrado);
  if (refresh) {
    const r = await d.delegacao.renovar(refresh);
    if (!('erro' in r)) await d.delegacao.revogar(r.acesso); // o Auth apaga o acesso deste cliente
  }
  await d.armazem.revogarVinculo(v.id, null); // e o servidor apaga o token de qualquer jeito
  await responder(TEXTOS.desconectado);
}

async function perguntarCasa(d: Deps, destino: Destino, casas: Casa[], acao: 'casa' | 'pad') {
  const pergunta = acao === 'casa' ? TEXTOS.qualCasa : TEXTOS.qualPadrao;
  if (casas.length <= 3) return void (await enviar(d, mensagemComBotoes(destino, pergunta, casas.map(c => ({ id: `${acao}:${c.id}`, titulo: c.name })))));
  // mais de 3: a lista da Meta (até 10 linhas)
  await enviar(d, mensagemComLista(destino, pergunta, 'Escolher', casas.map(c => ({ id: `${acao}:${c.id}`, titulo: c.name }))));
}

/** A casa do pedido: a escolhida nesta conversa, a de sempre, ou a única. Com várias e nenhuma escolhida, pergunta. */
export function casaDoVinculo(v: Pick<Vinculo, 'casa_atual' | 'casa_padrao'>, casas: Casa[]): Casa | 'perguntar' {
  return casas.find(c => c.id === v.casa_atual) ?? casas.find(c => c.id === v.casa_padrao) ?? (casas.length === 1 ? casas[0] : 'perguntar');
}

async function lerHistorico(d: Deps, v: Vinculo) {
  if (!v.historico_cifrado || !v.historico_ate || v.historico_ate < d.agora().toISOString()) return [];
  const t = await d.cofre.decifrar(v.historico_cifrado);
  try { return t ? (JSON.parse(t) as { papel: 'pessoa' | 'homya'; texto: string }[]).slice(-MAX_HISTORICO) : []; } catch { return []; }
}

async function pedidoLivre(d: Deps, v: Vinculo, sessao: Sessao, token: string, casas: Casa[], m: Mensagem, destino: Destino, responder: Responder) {
  const casa = casaDoVinculo(v, casas);
  if (casa === 'perguntar') return void (await perguntarCasa(d, destino, casas, 'casa'));
  if (!m.texto?.trim()) return void (await responder(TEXTOS.soTexto));
  if (!(await d.armazem.contar(`ia:${v.id}`, 86400, MAX_POR_DIA))) return void (await responder(TEXTOS.limiteDia));
  const tz = await d.motor.fuso(token, casa);
  const historico = await lerHistorico(d, v);
  const r = await d.motor.responder({ token, sessao, casa, casas, tz, historico, texto: m.texto, agora: d.agora() });
  // a conversa curta fica no cofre por 30 minutos (para "sim, às 15h"); nada vai para log
  const novo = [...historico, { papel: 'pessoa' as const, texto: m.texto.slice(0, 1000) }, { papel: 'homya' as const, texto: r.texto.slice(0, 1000) }].slice(-MAX_HISTORICO);
  await d.armazem.atualizarVinculo(v.id, {
    casa_atual: casa.id, historico_cifrado: await d.cofre.cifrar(JSON.stringify(novo)), historico_ate: new Date(d.agora().getTime() + HISTORICO_MS).toISOString(),
  });
  if (!r.itens.length) return void (await responder(r.texto));
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(d.agora());
  const marca = await marcaDe(sessao.user, v.id, casa.id, r.itens);
  const id = await d.armazem.criarProposta({
    vinculo_id: v.id, user_id: sessao.user, casa_id: casa.id, itens: r.itens, marca, expira: new Date(d.agora().getTime() + VALIDADE_PROPOSTA_MS).toISOString(),
  });
  const corpo = `${r.texto}\n\n${previa(r.itens, casa.name, hoje)}`;
  await responder(corpo.length > 1000 ? previa(r.itens, casa.name, hoje) : corpo, [{ id: `ok:${id}:${marca}`, titulo: 'Confirmar' }, { id: `no:${id}:${marca}`, titulo: 'Cancelar' }]);
}

const MOTIVO: Record<string, string> = {
  feita: TEXTOS.jaFeito, parcial: TEXTOS.jaFeito, falhou: TEXTOS.jaFeito, desfeita: TEXTOS.jaFeito,
  aplicando: TEXTOS.fazendo, desfazendo: TEXTOS.fazendo, cancelada: TEXTOS.cancelada, aberta: TEXTOS.naoAchada,
  vencida: TEXTOS.vencida, nao_achada: TEXTOS.naoAchada,
};

async function tocarProposta(d: Deps, v: Vinculo, sessao: Sessao, token: string, casas: Casa[], t: { acao: 'ok' | 'no' | 'un'; id: string; marca: string }, responder: Responder) {
  const agora = d.agora().toISOString();
  if (t.acao === 'no') {
    const r = await d.armazem.tomarProposta({ id: t.id, vinculo_id: v.id, marca: t.marca, de: ['aberta'], para: 'cancelada', agora, prazo: 'expira' });
    return void (await responder(r.ok ? TEXTOS.cancelou : MOTIVO[r.estado]));
  }
  if (t.acao === 'un') {
    const r = await d.armazem.tomarProposta({ id: t.id, vinculo_id: v.id, marca: t.marca, de: ['feita', 'parcial'], para: 'desfazendo', agora, prazo: 'desfazer_ate' });
    if (!r.ok) return void (await responder(r.estado === 'vencida' ? TEXTOS.desfazerVencido : r.estado === 'desfeita' ? 'Isso já foi desfeito.' : MOTIVO[r.estado]));
    return void (await desfazer(d, r.proposta, sessao, token, casas, responder));
  }
  const r = await d.armazem.tomarProposta({ id: t.id, vinculo_id: v.id, marca: t.marca, de: ['aberta'], para: 'aplicando', agora, prazo: 'expira' });
  if (!r.ok) return void (await responder(MOTIVO[r.estado]));
  const p = r.proposta;
  // revalida tudo ao confirmar: a pessoa, a casa (o acesso pode ter mudado) e o conteúdo (a marca)
  const casa = casas.find(c => c.id === p.casa_id);
  if (p.user_id !== sessao.user || !casa || (await marcaDe(p.user_id, p.vinculo_id, p.casa_id, p.itens)) !== p.marca) {
    await d.armazem.fecharProposta(p.id, 'falhou');
    return void (await responder(TEXTOS.semAcesso));
  }
  const tz = await d.motor.fuso(token, casa);
  let res;
  try {
    res = await d.motor.aplicar({ token, sessao, casa, casas, tz, itens: p.itens });
  } catch {
    // não sabemos se gravou: a proposta fica "aplicando" (nunca roda de novo) e a pessoa confere no app
    d.log('wa.aplicar_excecao');
    return void (await responder(TEXTOS.fazendo));
  }
  const feitos = res.filter(x => x.ok);
  const volta = res.map(x => x.desfazer).filter((x): x is Item => !!x);
  const estado = feitos.length === res.length ? 'feita' : feitos.length ? 'parcial' : 'falhou';
  // o banco já gravou (cada resultado ok só volta depois do insert); agora fecha a proposta e só então diz "Pronto"
  await d.armazem.fecharProposta(p.id, estado, volta.length ? volta : null, volta.length ? new Date(d.agora().getTime() + VALIDADE_DESFAZER_MS).toISOString() : null);
  const linhas = res.map(x => `${x.ok ? '✓' : '✗'} ${x.texto}`).join('\n');
  const cabeca = estado === 'feita' ? 'Pronto.' : estado === 'parcial' ? 'Fiz uma parte:' : 'Não deu certo, nada foi mudado:';
  await responder(`${cabeca}\n${linhas}`, volta.length ? [{ id: `un:${p.id}:${p.marca}`, titulo: 'Desfazer' }] : undefined);
}

async function desfazer(d: Deps, p: Proposta, sessao: Sessao, token: string, casas: Casa[], responder: Responder) {
  const casa = casas.find(c => c.id === p.casa_id);
  if (p.user_id !== sessao.user || !casa || !p.desfazer?.length) { await d.armazem.fecharProposta(p.id, 'feita', p.desfazer); return void (await responder(TEXTOS.semAcesso)); }
  const tz = await d.motor.fuso(token, casa);
  const res = await d.motor.aplicar({ token, sessao, casa, casas, tz, itens: [...p.desfazer].reverse() });
  const tudo = res.every(x => x.ok);
  await d.armazem.fecharProposta(p.id, tudo ? 'desfeita' : 'parcial', null, null);
  await responder(tudo ? TEXTOS.desfeito : `Desfiz só uma parte:\n${res.map(x => `${x.ok ? '✓' : '✗'} ${x.texto}`).join('\n')}`);
}
