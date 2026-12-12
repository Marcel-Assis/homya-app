/* Apoio dos testes do piloto da Mya no WhatsApp: a Meta simulada (assina e monta os lotes), o armazém em memória (as mesmas regras das
   funções wa_* da v213, conferidas no Postgres em supabase/tests/46_whatsapp_piloto.test.sql), o Auth simulado (tokens que giram e
   podem ser revogados) e um motor fictício com casas isoladas. Pessoas, números e textos são inventados (nada real). */
import type { Armazem, Desafio, EstadoProposta, Item, Proposta, Tomada, Vinculo } from '../../supabase/functions/homya-whatsapp/armazem';
import type { Delegacao, Tokens } from '../../supabase/functions/homya-whatsapp/delegacao';
import type { Casa, Motor, Resposta, Resultado, Sessao } from '../../supabase/functions/homya-whatsapp/motor';

export const SEGREDO_APP = 'segredo-de-teste-do-app';
export const WABA = '100000000000001';
export const NUMERO_ID = '200000000000002';
export const NUMERO_HOMYA = '+55 11 90000-0000';

let seq = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;

/* ---------- Meta simulada ---------- */
export function assinar(corpo: string, segredo = SEGREDO_APP) {
  const { createHmac } = jest.requireActual('crypto');
  return 'sha256=' + createHmac('sha256', segredo).update(corpo, 'utf8').digest('hex');
}
export type Pessoa = { bsuid: string | null; telefone: string | null; nome: string };
let wamid = 0;
export function mensagem(de: Pessoa, o: { texto?: string; botao?: string; tipo?: string; quando: number; id?: string; grupo?: boolean }) {
  const id = o.id ?? `wamid.TESTE${++wamid}`;
  const tipo = o.tipo ?? (o.botao ? 'interactive' : 'text');
  return {
    id, timestamp: String(o.quando), type: tipo,
    ...(de.telefone ? { from: de.telefone } : {}), ...(de.bsuid ? { from_user_id: de.bsuid } : {}), ...(o.grupo ? { group_id: 'grupo-teste' } : {}),
    ...(tipo === 'text' ? { text: { body: o.texto ?? '' } } : {}),
    ...(o.botao ? { interactive: { type: 'button_reply', button_reply: { id: o.botao, title: 'x' } } } : {}),
  };
}
export function lote(de: Pessoa, msgs: unknown[], o: { waba?: string; numeroId?: string; status?: unknown[] } = {}) {
  return JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [{
      id: o.waba ?? WABA,
      changes: [{
        field: 'messages',
        value: {
          messaging_product: 'whatsapp', metadata: { display_phone_number: '5511900000000', phone_number_id: o.numeroId ?? NUMERO_ID },
          contacts: [{ profile: { name: de.nome }, ...(de.telefone ? { wa_id: de.telefone } : {}), ...(de.bsuid ? { user_id: de.bsuid } : {}) }],
          messages: msgs, ...(o.status ? { statuses: o.status } : {}),
        },
      }],
    }],
  });
}

/* ---------- armazém em memória (as regras das funções wa_* da v213) ---------- */
type Entrada = { id: string; fila: string; quando: number; conteudo: string | null; estado: 'pendente' | 'tratando' | 'feita' | 'falhou'; tentativas: number; prazo: number | null; ordem: number };
type DesafioM = Desafio & { codigo: string; chave_b: string | null; chave_t: string | null; destino_cifrado: string | null; expira: number };
type VinculoM = Vinculo & { revogado: boolean };

export function armazemEmMemoria(agora: () => number) {
  const entradas = new Map<string, Entrada>();
  const desafios: DesafioM[] = [];
  const vinculos: VinculoM[] = [];
  const propostas = new Map<string, Proposta>();
  const contagens = new Map<string, number>();
  let ordem = 0;
  const ativo = (v: VinculoM) => !v.revogado && !!v.refresh_cifrado && new Date(v.ultimo_uso).getTime() > agora() - 30 * 86_400_000;
  const semInterno = ({ revogado: _r, ...v }: VinculoM): Vinculo => ({ ...v });

  const a: Armazem = {
    async guardarEntrada(e) {
      if (entradas.has(e.id)) return false;
      entradas.set(e.id, { ...e, estado: 'pendente', tentativas: 0, prazo: null, ordem: ++ordem });
      return true;
    },
    async pegarEntrada(fila) {
      const vivas = [...entradas.values()].filter(e => (e.estado === 'pendente' || (e.estado === 'tratando' && (e.prazo ?? 0) < agora())) && (!fila || e.fila === fila))
        .sort((x, y) => x.quando - y.quando || x.ordem - y.ordem);
      for (const e of vivas) {
        if ([...entradas.values()].some(y => y.fila === e.fila && y.estado === 'tratando' && (y.prazo ?? 0) >= agora())) continue;
        e.estado = 'tratando'; e.prazo = agora() + 90_000; e.tentativas++;
        return { id: e.id, fila: e.fila, conteudo: e.conteudo ?? '', tentativas: e.tentativas };
      }
      return null;
    },
    async fecharEntrada(id, ok) {
      const e = entradas.get(id)!;
      e.estado = ok ? 'feita' : e.tentativas >= 3 ? 'falhou' : 'pendente';
      if (ok || e.tentativas >= 3) e.conteudo = null;
      e.prazo = null;
    },
    async criarDesafio(d) {
      if (desafios.filter(x => x.user_id === d.user_id).length >= 5) return { erro: 'limite' };
      const x: DesafioM = { id: uuid(), user_id: d.user_id, codigo: d.codigo, verificador_cifrado: d.verificador_cifrado, estado: 'aberto', rotulo_cifrado: null, chave_b: null, chave_t: null, destino_cifrado: null, expira: Math.min(new Date(d.expira).getTime(), agora() + 600_000) };
      desafios.push(x);
      return { id: x.id };
    },
    async receberDesafio(d) {
      const x = desafios.find(y => y.codigo === d.codigo && y.estado === 'aberto' && y.expira > agora());
      if (!x || (!d.chave_b && !d.chave_t)) return null;
      Object.assign(x, { estado: 'recebido', chave_b: d.chave_b, chave_t: d.chave_t, destino_cifrado: d.destino_cifrado, rotulo_cifrado: d.rotulo_cifrado });
      return { id: x.id };
    },
    async lerDesafio(id, user) {
      const x = desafios.find(y => y.id === id && (user === null || y.user_id === user));
      if (!x) return null;
      const vale = (x.estado === 'aberto' && x.expira > agora()) || (x.estado === 'recebido' && x.expira > agora() - 900_000) || x.estado === 'confirmado';
      return vale ? { id: x.id, user_id: x.user_id, estado: x.estado, rotulo_cifrado: x.rotulo_cifrado, verificador_cifrado: x.verificador_cifrado } : null;
    },
    async ativarVinculo(d) {
      const x = desafios.find(y => y.id === d.desafio_id && y.user_id === d.user_id && y.estado === 'recebido' && y.expira > agora() - 900_000);
      if (!x) return null;
      for (const v of vinculos) if (!v.revogado && ((x.chave_b && v.chave_b === x.chave_b) || (x.chave_t && v.chave_t === x.chave_t))) { v.revogado = true; v.refresh_cifrado = ''; }
      const v: VinculoM = {
        id: uuid(), user_id: d.user_id, chave_b: x.chave_b, chave_t: x.chave_t, destino_cifrado: x.destino_cifrado!, casa_atual: null, casa_padrao: null,
        refresh_cifrado: d.refresh_cifrado, refresh_versao: 1, historico_cifrado: null, historico_ate: null, ultimo_uso: new Date(agora()).toISOString(), revogado: false,
      };
      vinculos.push(v);
      x.estado = 'confirmado'; x.destino_cifrado = null; x.rotulo_cifrado = null;
      return { id: v.id };
    },
    async acharVinculo(k) {
      if (k.b) { const v = vinculos.find(x => x.chave_b === k.b && ativo(x)); if (v) return semInterno(v); }
      if (k.t) { const v = vinculos.find(x => x.chave_t === k.t && ativo(x) && (!x.chave_b || !k.b)); if (v) return semInterno(v); }
      return null;
    },
    async vinculosDe(user) { return vinculos.filter(v => v.user_id === user && ativo(v)).map(semInterno); },
    async atualizarVinculo(id, m) {
      const v = vinculos.find(x => x.id === id && !x.revogado);
      if (!v) return;
      const { uso, chave_b, ...resto } = m;
      Object.assign(v, resto);
      if (chave_b && !v.chave_b && !vinculos.some(y => y.chave_b === chave_b && !y.revogado && y.id !== v.id)) v.chave_b = chave_b;
      if (uso) v.ultimo_uso = new Date(agora()).toISOString();
    },
    async trocarRefresh(id, versao, novo) {
      const v = vinculos.find(x => x.id === id && !x.revogado && x.refresh_versao === versao);
      if (!v) return false;
      v.refresh_cifrado = novo; v.refresh_versao++;
      return true;
    },
    async revogarVinculo(id, user) {
      const v = vinculos.find(x => x.id === id && !x.revogado && (user === null || x.user_id === user));
      if (!v) return false;
      v.revogado = true; v.refresh_cifrado = ''; v.historico_cifrado = null;
      for (const p of propostas.values()) if (p.vinculo_id === id && p.estado === 'aberta') p.estado = 'cancelada';
      return true;
    },
    async contar(chave, janela, maximo) {
      const k = `${chave}|${Math.floor(agora() / 1000 / janela)}`;
      const n = (contagens.get(k) ?? 0) + 1;
      contagens.set(k, n);
      return n <= maximo;
    },
    async criarProposta(p) {
      if (!vinculos.some(v => v.id === p.vinculo_id && v.user_id === p.user_id && ativo(v))) throw new Error('vínculo inválido');
      const id = uuid();
      propostas.set(id, { ...p, id, estado: 'aberta', desfazer: null, desfazer_ate: null, expira: new Date(Math.min(new Date(p.expira).getTime(), agora() + 900_000)).toISOString() });
      return id;
    },
    async tomarProposta(o): Promise<Tomada> {
      const p = propostas.get(o.id);
      if (!p || p.vinculo_id !== o.vinculo_id || p.marca !== o.marca || !vinculos.some(v => v.id === p.vinculo_id && ativo(v))) return { ok: false, estado: 'nao_achada' };
      if (!o.de.includes(p.estado)) return { ok: false, estado: p.estado };
      const prazo = o.prazo === 'desfazer_ate' ? p.desfazer_ate : p.expira;
      if (!prazo || new Date(prazo).getTime() < agora()) return { ok: false, estado: 'vencida' };
      p.estado = o.para;
      return { ok: true, proposta: structuredClone(p) };
    },
    async fecharProposta(id, estado, desfazer, ate) {
      const p = propostas.get(id);
      if (!p || !['aplicando', 'desfazendo'].includes(p.estado)) return;
      p.estado = estado; p.desfazer = desfazer ?? null; p.desfazer_ate = ate ? new Date(Math.min(new Date(ate).getTime(), agora() + 600_000)).toISOString() : null;
    },
  };
  return { armazem: a, entradas, desafios, vinculos, propostas };
}

/* ---------- Auth simulado: a autorização delegada ---------- */
export function authSimulado() {
  const refreshes = new Map<string, string>(); // refresh -> user
  const acessos = new Map<string, string>(); // token de acesso -> user
  const revogados = new Set<string>(); // user que revogou o acesso do cliente do WhatsApp
  let n = 0;
  const emitir = (user: string): Tokens => {
    const t = { acesso: `acesso-${user}-${++n}`, refresh: `refresh-${user}-${n}` };
    refreshes.set(t.refresh, user); acessos.set(t.acesso, user);
    return t;
  };
  const codigos = new Map<string, { user: string; verificador: string }>();
  const delegacao: Delegacao = {
    async enderecoDePermissao(o) { return `https://auth.teste.invalid/oauth/authorize?state=${o.state}&v=${o.verificador.length}`; },
    async trocarCodigo(code, verificador) {
      const c = codigos.get(code);
      codigos.delete(code); // código do OAuth é de uso único
      return c && c.verificador === verificador ? emitir(c.user) : null;
    },
    async renovar(refresh) {
      const user = refreshes.get(refresh);
      if (!user || revogados.has(user)) return { erro: 'revogado' };
      refreshes.delete(refresh); // gira
      return emitir(user);
    },
    async revogar(acesso) { const u = acessos.get(acesso); if (u) revogados.add(u); },
  };
  return { delegacao, acessos, revogados, emitirCodigo: (code: string, user: string, verificador: string) => codigos.set(code, { user, verificador }) };
}

/* ---------- motor fictício: casas isoladas, IA roteirizada ---------- */
export type Linha = { id: string; casa: string; dono: string; bloco: string; args: Record<string, unknown> };
export function motorSimulado(o: { acessos: Map<string, string>; casasDe: Map<string, Casa[]>; homya2?: Set<string> }) {
  const banco: Linha[] = [];
  let roteiro: (texto: string, casa: Casa) => Resposta = (t: string, c: Casa) => ({ texto: `Você disse ${t.length} letras em ${c.name}.`, itens: [] });
  let falharEm: string | null = null; // título que faz a gravação falhar
  let explodirDepoisDeGravar = false;
  const chamadas: { responder: number; aplicar: number } = { responder: 0, aplicar: 0 };
  const motor: Motor = {
    async sessao(token) { const u = o.acessos.get(token); return u ? { user: u, homya2: o.homya2 ? o.homya2.has(u) : true } as Sessao : null; },
    async casas(token) { const u = o.acessos.get(token); return u ? [...(o.casasDe.get(u) ?? [])] : null; },
    async fuso() { return 'America/Sao_Paulo'; },
    async responder(x) { chamadas.responder++; return roteiro(x.texto, x.casa); },
    async aplicar(x): Promise<Resultado[]> {
      chamadas.aplicar++;
      // o "RLS": só grava na casa de que a pessoa é moradora agora
      const pode = (o.casasDe.get(x.sessao.user) ?? []).some(c => c.id === x.casa.id);
      const out: Resultado[] = [];
      for (const it of x.itens) {
        if (!pode || out.some(r => !r.ok) || it.args.titulo === falharEm) { out.push({ ok: false, texto: 'O Homya recusou.', desfazer: null }); continue; }
        if (it.bloco.startsWith('apagar_')) {
          const i = banco.findIndex(l => l.id === it.args.id);
          if (i >= 0) banco.splice(i, 1);
          out.push({ ok: i >= 0, texto: 'Apagado.', desfazer: null });
          continue;
        }
        const l: Linha = { id: uuid(), casa: x.casa.id, dono: x.sessao.user, bloco: it.bloco, args: it.args };
        banco.push(l);
        out.push({ ok: true, texto: `Criado: ${String(it.args.titulo ?? it.args.texto ?? 'itens')}.`, desfazer: { bloco: 'apagar_' + it.bloco, args: { id: l.id } } });
      }
      if (explodirDepoisDeGravar) throw new Error('caiu depois de gravar');
      return out;
    },
  };
  return {
    motor, banco, chamadas,
    roteirizar: (f: typeof roteiro) => { roteiro = f; },
    falharNoTitulo: (t: string | null) => { falharEm = t; },
    explodir: (s: boolean) => { explodirDepoisDeGravar = s; },
  };
}

export type { Item, EstadoProposta };
