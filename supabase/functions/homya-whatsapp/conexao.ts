// Mya no WhatsApp (piloto) — conectar e desconectar pelo app (Sua Mya › WhatsApp). Puro: roda no Jest.
//  1. criar: o app (com a sessão da pessoa e a flag homya_2) pede um código; o banco guarda só o HMAC; o app abre o wa.me com o texto pronto.
//  2. a pessoa manda o código pelo WhatsApp (conversa.ts: receberCodigo) e o desafio fica "recebido", com o rótulo do remetente no cofre.
//  3. o app mostra "WhatsApp de Fulano · final 42" e a pessoa toca em Confirmar: abre a tela de permissão do Homya (OAuth, PKCE).
//  4. retorno: o servidor troca o código do OAuth, confere que o token é da MESMA pessoa do desafio, cria o vínculo e avisa no WhatsApp.
import type { Armazem } from './armazem.ts';
import type { Delegacao } from './delegacao.ts';
// @ts-ignore o Deno exige a extensão .ts; o Jest aceita
import { mensagemDeTexto, type Destino, type Json } from './meta.ts';
import type { Casa, Motor } from './motor.ts';
// @ts-ignore o Deno exige a extensão .ts; o Jest aceita
import { gerarCodigo, gerarVerificador, impressao, linkWaMe, VALIDADE_DESAFIO_MS, type Cofre } from './seguranca.ts';

export type DepsConexao = {
  armazem: Armazem; delegacao: Delegacao; motor: Motor; cofre: Cofre; pimenta: string;
  numeroDoHomya: string; enviar(corpo: Json): Promise<boolean>; agora(): Date; log(e: string): void;
};

export const CONECTADO = 'Pronto! Este WhatsApp está conectado ao Homya. Mande *ajuda* para ver o que eu faço por aqui.';

export async function criarConexao(d: DepsConexao, user: string): Promise<{ id: string; codigo: string; link: string; expira: string } | { erro: 'limite' | 'sem_numero' }> {
  if (!d.numeroDoHomya) return { erro: 'sem_numero' };
  const codigo = gerarCodigo();
  const expira = new Date(d.agora().getTime() + VALIDADE_DESAFIO_MS).toISOString();
  const r = await d.armazem.criarDesafio({ user_id: user, codigo: await impressao(d.pimenta, 'cod', codigo), verificador_cifrado: await d.cofre.cifrar(gerarVerificador()), expira });
  if ('erro' in r) return r;
  return { id: r.id, codigo, link: linkWaMe(d.numeroDoHomya, codigo), expira };
}

export async function estadoDaConexao(d: DepsConexao, user: string, id: string): Promise<{ estado: string; rotulo: string | null } | null> {
  const x = await d.armazem.lerDesafio(id, user);
  if (!x) return null;
  return { estado: x.estado, rotulo: x.estado === 'recebido' && x.rotulo_cifrado ? await d.cofre.decifrar(x.rotulo_cifrado) : null };
}

/** O endereço da tela de permissão: só depois que o código chegou pelo WhatsApp. */
export async function confirmarConexao(d: DepsConexao, user: string, id: string): Promise<{ endereco: string } | null> {
  const x = await d.armazem.lerDesafio(id, user);
  if (!x || x.estado !== 'recebido') return null;
  const verificador = await d.cofre.decifrar(x.verificador_cifrado);
  return verificador ? { endereco: await d.delegacao.enderecoDePermissao({ state: x.id, verificador }) } : null;
}

/** O retorno do OAuth. Devolve só "ok" ou "erro" (o app mostra o resultado); nenhum detalhe vai para o endereço. */
export async function retornoDaPermissao(d: DepsConexao, code: string | null, state: string | null): Promise<'ok' | 'erro'> {
  if (!code || !state || !/^[0-9a-f-]{36}$/.test(state)) return 'erro';
  const x = await d.armazem.lerDesafio(state, null);
  if (!x || x.estado !== 'recebido') return 'erro';
  const verificador = await d.cofre.decifrar(x.verificador_cifrado);
  const t = verificador ? await d.delegacao.trocarCodigo(code, verificador) : null;
  if (!t) { d.log('wa.troca_falhou'); return 'erro'; }
  const s = await d.motor.sessao(t.acesso);
  // o token tem de ser da MESMA pessoa que pediu o código (outra conta logada no navegador não leva o WhatsApp de ninguém)
  if (!s || s.user !== x.user_id || !s.homya2) { d.log('wa.troca_outra_pessoa'); await d.delegacao.revogar(t.acesso); return 'erro'; }
  const v = await d.armazem.ativarVinculo({ desafio_id: x.id, user_id: x.user_id, refresh_cifrado: await d.cofre.cifrar(t.refresh) });
  if (!v) return 'erro';
  // o aviso no WhatsApp: a pessoa acabou de mandar o código, então está dentro da janela de atendimento
  const vs = await d.armazem.vinculosDe(x.user_id);
  const novo = vs.find(y => y.id === v.id);
  const destino = novo ? await d.cofre.decifrar(novo.destino_cifrado) : null;
  if (destino) await d.enviar(mensagemDeTexto(JSON.parse(destino) as Destino, CONECTADO) as Json).catch(() => false);
  return 'ok';
}

export type ConexaoVisivel = { id: string; casa_padrao: string | null; ultimo_uso: string };
export async function minhasConexoes(d: DepsConexao, user: string): Promise<ConexaoVisivel[]> {
  return (await d.armazem.vinculosDe(user)).map(v => ({ id: v.id, casa_padrao: v.casa_padrao, ultimo_uso: v.ultimo_uso }));
}

export async function desconectarPeloApp(d: DepsConexao, user: string, id: string): Promise<boolean> {
  const v = (await d.armazem.vinculosDe(user)).find(x => x.id === id);
  if (!v) return false;
  // sem aviso no WhatsApp: seria mensagem proativa (fora do piloto); o app mostra o resultado
  return d.armazem.revogarVinculo(id, user);
}

/** A casa de sempre, escolhida no app: só uma casa da pessoa agora (as casas vêm do token dela, nunca do pedido). */
export async function escolherPadraoPeloApp(d: DepsConexao, user: string, id: string, casa: string, casasDaPessoa: Casa[]): Promise<boolean> {
  if (!casasDaPessoa.some(c => c.id === casa)) return false;
  if (!(await d.armazem.vinculosDe(user)).some(v => v.id === id)) return false;
  await d.armazem.atualizarVinculo(id, { casa_padrao: casa, casa_atual: casa });
  return true;
}
