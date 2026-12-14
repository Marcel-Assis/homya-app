// Homya — a receita completa no conector e na Mya (v234, Gus 14/12/2026, DEC-M-203): categorias, dificuldade, tempos de preparo e
// de fogo, utensílios, dicas, erros comuns, notas, links e foto (por link), molho ou base que outras receitas usam, macros escritos
// à mão, favorita de cada um, e cada ingrediente e cada passo com id fixo (mudar, tirar, mover um só; o passo com tempo, temperatura,
// fogo, utensílio, técnica, ponto e dica). A conta de casar as linhas com os ids é a do app (receita-completa.ts).
// Sem a v234 no banco, a receita segue como antes (os detalhes não gravam e a leitura cai no jeito antigo).
// @ts-ignore o Deno exige a extensão .ts; o tsc do app só aceitaria com allowImportingTsExtensions (os tipos continuam valendo)
import { lerId, normalizar, type Ferramenta, type Json } from './blocos.ts';
// @ts-ignore idem
import { chamar, dados, registrar, texto, type Ctx } from './executar.ts';
// @ts-ignore idem
import { escalarLinha, passosDe } from './receitas.ts';
// @ts-ignore idem
// @ts-ignore idem
import { CAMPOS_DE_DETALHE, FILTROS_RECEITAS } from './esquemas-receita.ts';
// @ts-ignore idem
import { comFavorita, detalheDoPasso, ehFavorita, infoCasada, resumoDosDetalhes, DIFICULDADE, CATEGORIAS_MAX, type Fogo, type InfoReceita, type IngredienteInfo, type PassoInfo } from './receita-completa.ts';

type Resultado = { content: { type: string; text: string }[]; structuredContent?: unknown; isError: boolean };
type Erro = { erro: string };
const gerar = () => crypto.randomUUID();
/** Os ids das linhas que ainda não têm id guardado (receita antiga ou mudada à mão) saem sempre iguais para a mesma receita: a leitura
    anuncia o mesmo id que a mudança vai achar depois (sem isso, ver_receita → mudar_receita não achava a linha). FNV-1a de "receita:n". */
export function gerarDaReceita(rid: string): () => string {
  let k = 0;
  return () => {
    let h = 0x811c9dc5;
    for (const ch of `${rid}:${++k}`) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
    return h.toString(16).padStart(8, '0');
  };
}
const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const longo = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const inteiro = (v: unknown, min: number, max: number) => (Number.isInteger(Number(v)) && Number(v) >= min && Number(v) <= max ? Number(v) : null);
const COLS = 'id,title,items,servings,minutes,kcal,steps,private,created_by,info';
const COLS_SEM_INFO = 'id,title,items,servings,minutes,kcal,steps,private,created_by';
type LinhaReceita = { id: string; title: string; items: string[] | null; servings: number | null; minutes: number | null; kcal: number | null; steps: string | null; private: boolean; created_by: string; info?: unknown };

/* ---------------- os campos de detalhe (os mesmos em salvar_receita e mudar_receita) ---------------- */
const NOMES_DETALHE = Object.keys(CAMPOS_DE_DETALHE);
export const temDetalhe = (a: Json) => NOMES_DETALHE.some(k => a[k] !== undefined);
const DIF: Record<string, 1 | 2 | 3> = { facil: 1, media: 2, dificil: 3 };

/** Os detalhes pedidos, já conferidos, por cima do info de antes (só o que veio muda; texto vazio apaga). */
export function lerDetalhes(a: Json, antes: InfoReceita): InfoReceita | Erro {
  const i: InfoReceita = { ...antes };
  const lista = (v: unknown, n: number, max: number) => (Array.isArray(v) ? [...new Set(v.map(x => txt(x, max)).filter(Boolean))].slice(0, n) : null);
  if (a.categorias !== undefined) { const l = lista(a.categorias, CATEGORIAS_MAX, 30); if (!l) return { erro: 'categorias: uma lista de palavras.' }; i.cat = l.map(x => x.toLowerCase()); }
  if (a.dificuldade !== undefined) { const d = DIF[String(a.dificuldade)]; if (!d) return { erro: 'dificuldade: facil, media ou dificil.' }; i.dif = d; }
  for (const [k, c] of [['preparo_minutos', 'prep'], ['cozimento_minutos', 'coz']] as const) {
    if (a[k] === undefined) continue;
    const n = inteiro(a[k], 0, 1440);
    if (n === null) return { erro: `${k}: de 0 a 1440.` };
    if (n) i[c] = n; else delete i[c];
  }
  if (a.utensilios !== undefined) { const l = lista(a.utensilios, 15, 40); if (!l) return { erro: 'utensilios: uma lista.' }; i.uten = l; }
  for (const [k, c] of [['dicas', 'dicas'], ['erros_comuns', 'erros'], ['notas', 'notas']] as const) {
    if (a[k] === undefined) continue;
    const t = longo(a[k], 1500);
    if (t) i[c] = t; else delete i[c];
  }
  if (a.links !== undefined) {
    const l = lista(a.links, 5, 300);
    if (!l || l.some(x => !/^https:\/\/[^\s]+$/.test(x))) return { erro: 'links: só endereços https.' };
    i.links = l;
  }
  if (a.foto !== undefined) {
    const f = txt(a.foto, 500);
    if (f && !/^https:\/\/[^\s]+$/.test(f)) return { erro: 'foto: o link https da foto.' };
    if (f) i.foto = f; else delete i.foto;
  }
  if (a.molho !== undefined) { if (a.molho === true) i.molho = true; else delete i.molho; }
  if (a.proteina !== undefined || a.carboidrato !== undefined || a.gordura !== undefined) {
    const mac = { ...(i.mac ?? {}) };
    for (const [k, c] of [['proteina', 'p'], ['carboidrato', 'c'], ['gordura', 'g']] as const) {
      if (a[k] === undefined) continue;
      const n = Number(a[k]);
      if (!(Number.isFinite(n) && n >= 0 && n <= 500)) return { erro: `${k}: gramas por porção, de 0 a 500.` };
      mac[c] = Math.round(n * 10) / 10;
    }
    i.mac = mac;
  }
  return i;
}
/** Os detalhes em argumentos de salvar_receita (para o Desfazer recriar a receita apagada com eles). */
export function detalhesComoArgs(i: InfoReceita): Json {
  const dif = i.dif ? (['', 'facil', 'media', 'dificil'] as const)[i.dif] : undefined;
  return {
    ...(i.cat?.length ? { categorias: i.cat } : {}), ...(dif ? { dificuldade: dif } : {}), ...(i.prep ? { preparo_minutos: i.prep } : {}), ...(i.coz ? { cozimento_minutos: i.coz } : {}),
    ...(i.uten?.length ? { utensilios: i.uten } : {}), ...(i.dicas ? { dicas: i.dicas } : {}), ...(i.erros ? { erros_comuns: i.erros } : {}), ...(i.notas ? { notas: i.notas } : {}),
    ...(i.links?.length ? { links: i.links } : {}), ...(i.foto ? { foto: i.foto } : {}), ...(i.molho ? { molho: true } : {}),
    ...(i.mac?.p != null ? { proteina: i.mac.p } : {}), ...(i.mac?.c != null ? { carboidrato: i.mac.c } : {}), ...(i.mac?.g != null ? { gordura: i.mac.g } : {}),
  };
}

/* ---------------- ler e gravar ---------------- */
/** Lê a receita com o info (sem a v234, sem ele). */
async function lerReceita(c: Ctx, id: string): Promise<{ r: LinhaReceita | null; temInfo: boolean }> {
  const com = await c.db.from('recipes').select(COLS).eq('id', id).eq('household_id', c.casa).maybeSingle();
  if (!com.error) return { r: (com.data as LinhaReceita | null) ?? null, temInfo: true };
  const sem = await c.db.from('recipes').select(COLS_SEM_INFO).eq('id', id).eq('household_id', c.casa).maybeSingle();
  return { r: (sem.data as LinhaReceita | null) ?? null, temInfo: false };
}
export async function lerReceitas(c: Ctx): Promise<{ rs: LinhaReceita[] | null; temInfo: boolean }> {
  const com = await c.db.from('recipes').select(COLS).eq('household_id', c.casa).order('created_at').limit(300);
  if (!com.error) return { rs: (com.data ?? []) as LinhaReceita[], temInfo: true };
  const sem = await c.db.from('recipes').select(COLS_SEM_INFO).eq('household_id', c.casa).order('created_at').limit(300);
  return { rs: sem.error ? null : (sem.data ?? []) as LinhaReceita[], temInfo: false };
}
const SEM_V234 = 'Os detalhes da receita (categorias, passos com tempo e fogo, favoritas) ainda não estão ligados no banco.';
/** A volta de uma receita mudada: a linha inteira de antes. */
const voltaDa = (c: Ctx, r: LinhaReceita, temInfo: boolean) => {
  c.volta = { bloco: 'restaurar_linhas', args: { passos: [{ op: 'upd', t: 'recipes', id: r.id, linha: { title: r.title, items: r.items ?? [], servings: r.servings, minutes: r.minutes, kcal: r.kcal, steps: r.steps, private: r.private, ...(temInfo ? { info: r.info ?? {} } : {}) } }] } };
};

/* ---------------- os blocos ---------------- */
const ID_OU_NOME = { type: 'string', maxLength: 80, description: 'o id, ou o nome' };
export const FERRAMENTAS_RECEITAS: Ferramenta[] = [
  {
    name: 'mudar_receita',
    title: 'Mudar uma parte da receita',
    description:
      'Muda uma parte da receita sem mandar tudo de novo. acao: ingrediente (op add, mudar, tirar ou mover; ingrediente = o id ou o texto; linha com a quantidade na frente; nota; opcional; molho_id = a receita do molho que entra ali), ' +
      'passo (op add, mudar, tirar ou mover; passo = o id ou o número; texto; minutos, temperatura, fogo, utensilio, tecnica, ponto, dica), detalhes (os campos de detalhe), favorita (sim), ' +
      'escalar (porcoes: reescreve as quantidades para N porções), duplicar (titulo da cópia). posicao: 1 = o primeiro. Os ids vêm de ver_receita.',
    inputSchema: {
      type: 'object',
      properties: {
        receita_id: ID_OU_NOME,
        acao: { type: 'string', enum: ['ingrediente', 'passo', 'detalhes', 'favorita', 'escalar', 'duplicar'] },
        op: { type: 'string', enum: ['add', 'mudar', 'tirar', 'mover'] },
        ingrediente: { type: 'string', maxLength: 80 },
        linha: { type: 'string', maxLength: 80, description: 'o ingrediente com a quantidade: "200 g de farinha"' },
        nota: { type: 'string', maxLength: 120 },
        opcional: { type: 'boolean' },
        molho_id: ID_OU_NOME,
        passo: { type: 'string', maxLength: 300, description: 'o id do passo ou o número (1 = o primeiro)' },
        texto: { type: 'string', maxLength: 300 },
        minutos: { type: 'integer', minimum: 0, maximum: 600 },
        temperatura: { type: 'string', maxLength: 20, description: 'ex.: 180 °C' },
        fogo: { type: 'string', enum: ['baixo', 'medio', 'alto', 'nenhum'] },
        utensilio: { type: 'string', maxLength: 40 },
        tecnica: { type: 'string', maxLength: 60, description: 'ex.: refogar, selar, banho-maria' },
        ponto: { type: 'string', maxLength: 120, description: 'como saber que está pronto' },
        dica: { type: 'string', maxLength: 200 },
        posicao: { type: 'integer', minimum: 1, maximum: 40 },
        sim: { type: 'boolean', description: 'favorita: true marca, false tira (só a sua)' },
        porcoes: { type: 'integer', minimum: 1, maximum: 50 },
        titulo: { type: 'string', maxLength: 80 },
        ...CAMPOS_DE_DETALHE,
      },
      required: ['receita_id', 'acao'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
  },
];
const NOMES_RECEITAS = new Set(FERRAMENTAS_RECEITAS.map(f => f.name));

/** A posição pedida (1 = a primeira) dentro de [0, n]. */
const lugar = (v: unknown, n: number) => (v === undefined ? n : Math.min(n, Math.max(0, Number(v) - 1)));
function acharLinha<T extends { id: string }>(xs: T[], v: unknown, texto: (x: T) => string, nome: string): number | Erro {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s) return { erro: `Diga ${nome} (o id que ver_receita mostra${nome === 'o passo' ? ' ou o número' : ' ou o texto'}).` };
  const porId = xs.findIndex(x => x.id === s);
  if (porId >= 0) return porId;
  if (nome === 'o passo' && /^\d{1,2}$/.test(s)) { const i = Number(s) - 1; return i >= 0 && i < xs.length ? i : { erro: `A receita tem ${xs.length} passos.` }; }
  const iguais = xs.map((x, i) => [x, i] as const).filter(([x]) => normalizar(texto(x)).includes(normalizar(s)));
  if (iguais.length === 1) return iguais[0][1];
  return { erro: iguais.length ? `Achei ${iguais.length} parecidos: ${iguais.map(([x]) => `"${texto(x).slice(0, 50)}" (id ${x.id})`).join('; ')}. Pergunte qual.` : `Não achei ${nome} "${s}".` };
}

async function mudarReceita(c: Ctx, a: Json): Promise<Resultado> {
  const id = lerId(a.receita_id);
  if (!id) return texto('receita_id inválido: veja em ver_receitas.', true);
  const { r, temInfo } = await lerReceita(c, id);
  if (!r) return texto('Receita não encontrada: veja em ver_receitas.', true);
  if (r.private && r.created_by !== c.eu) return texto('Receita não encontrada: veja em ver_receitas.', true);
  const antes = structuredClone(r); // o Desfazer volta ao que era antes desta mudança
  const info = infoCasada(r, gerarDaReceita(r.id));
  const acao = String(a.acao);
  const precisaInfo = acao === 'detalhes' || acao === 'favorita' || (acao === 'ingrediente' && (a.nota !== undefined || a.opcional !== undefined || a.molho_id !== undefined)) ||
    (acao === 'passo' && ['minutos', 'temperatura', 'fogo', 'utensilio', 'tecnica', 'ponto', 'dica'].some(k => a[k] !== undefined));
  if (precisaInfo && !temInfo) return texto(SEM_V234, true);
  const gravar = async (patch: Json, resumo: string) => {
    const linha = temInfo ? patch : Object.fromEntries(Object.entries(patch).filter(([k]) => k !== 'info'));
    const { data, error } = await c.db.from('recipes').update(linha).eq('id', id).eq('household_id', c.casa).select('id');
    if (error || !data?.length) return texto('O Homya recusou a mudança na receita.', true);
    await registrar(c, 'mudar_receita', resumo, 'recipes', id);
    voltaDa(c, antes, temInfo);
    return texto(`${resumo}.`);
  };
  const comLinhas = (ing: IngredienteInfo[], pas: PassoInfo[]) => ({ items: ing.map(x => x.l), steps: pas.length ? pas.map(x => x.t).join('\n').slice(0, 4000) : null, info: { ...info, ing, pas } });
  switch (acao) {
    case 'ingrediente': {
      const ing = [...(info.ing ?? [])];
      const op = String(a.op ?? 'add');
      let molho: string | undefined;
      if (a.molho_id !== undefined) {
        const m = lerId(a.molho_id);
        if (!m || m === id) return texto('molho_id: outra receita da casa (de ver_receitas).', true);
        const { r: rm } = await lerReceita(c, m);
        if (!rm || (rm.private && rm.created_by !== c.eu)) return texto('A receita do molho não foi encontrada.', true);
        molho = m;
      }
      const detalhe = (x: IngredienteInfo): IngredienteInfo => {
        const y: IngredienteInfo = { ...x };
        if (a.nota !== undefined) { const n = txt(a.nota, 120); if (n) y.nota = n; else delete y.nota; }
        if (a.opcional !== undefined) { if (a.opcional === true) y.opc = true; else delete y.opc; }
        if (molho) y.rec = molho;
        return y;
      };
      if (op === 'add') {
        const l = txt(a.linha, 80);
        if (!l) return texto('Mande a linha do ingrediente, com a quantidade na frente ("200 g de farinha").', true);
        if (ing.length >= 40) return texto('A receita já tem 40 ingredientes.', true);
        const novo = detalhe({ id: gerar().replace(/-/g, '').slice(0, 8), l });
        ing.splice(lugar(a.posicao, ing.length), 0, novo);
        return await gravar(comLinhas(ing, info.pas ?? []), `Pôs "${l}" em "${r.title}"`);
      }
      const i = acharLinha(ing, a.ingrediente, x => x.l, 'o ingrediente');
      if (typeof i !== 'number') return texto(i.erro, true);
      const x = ing[i];
      if (op === 'tirar') {
        if (ing.length <= 1) return texto('A receita precisa de pelo menos um ingrediente.', true);
        ing.splice(i, 1);
        return await gravar(comLinhas(ing, info.pas ?? []), `Tirou "${x.l}" de "${r.title}"`);
      }
      if (op === 'mover') {
        if (a.posicao === undefined) return texto('Mande a posicao nova (1 = o primeiro).', true);
        ing.splice(i, 1);
        ing.splice(lugar(a.posicao, ing.length), 0, x);
        return await gravar(comLinhas(ing, info.pas ?? []), `Moveu "${x.l}" para a posição ${a.posicao} em "${r.title}"`);
      }
      const l = a.linha === undefined ? x.l : txt(a.linha, 80);
      if (!l) return texto('A linha do ingrediente não pode ficar vazia.', true);
      ing[i] = detalhe({ ...x, l });
      return await gravar(comLinhas(ing, info.pas ?? []), `Mudou "${x.l}"${l !== x.l ? ` para "${l}"` : ''} em "${r.title}"`);
    }
    case 'passo': {
      const pas = [...(info.pas ?? [])];
      const op = String(a.op ?? 'add');
      const detalhe = (x: PassoInfo): PassoInfo | Erro => {
        const y: PassoInfo = { ...x };
        if (a.minutos !== undefined) { const n = inteiro(a.minutos, 0, 600); if (n === null) return { erro: 'minutos: de 0 a 600.' }; if (n) y.min = n; else delete y.min; }
        if (a.fogo !== undefined) { if (a.fogo === 'nenhum') delete y.fogo; else if (['baixo', 'medio', 'alto'].includes(String(a.fogo))) y.fogo = a.fogo as Fogo; else return { erro: 'fogo: baixo, medio, alto ou nenhum.' }; }
        for (const [k, c2, max] of [['temperatura', 'temp', 20], ['utensilio', 'uten', 40], ['tecnica', 'tec', 60], ['ponto', 'ponto', 120], ['dica', 'dica', 200]] as const) {
          if (a[k] === undefined) continue;
          const t = txt(a[k], max);
          if (t) y[c2] = t; else delete y[c2];
        }
        return y;
      };
      if (op === 'add') {
        const t = txt(a.texto, 300).replace(/^\s*\d{1,2}\s*[.)\-–:]\s*/, '');
        if (!t) return texto('Mande o texto do passo.', true);
        if (pas.length >= 30) return texto('A receita já tem 30 passos.', true);
        const novo = detalhe({ id: gerar().replace(/-/g, '').slice(0, 8), t });
        if ('erro' in novo) return texto(novo.erro, true);
        pas.splice(lugar(a.posicao, pas.length), 0, novo);
        return await gravar(comLinhas(info.ing ?? [], pas), `Pôs um passo em "${r.title}"`);
      }
      const i = acharLinha(pas, a.passo, x => x.t, 'o passo');
      if (typeof i !== 'number') return texto(i.erro, true);
      const x = pas[i];
      if (op === 'tirar') { pas.splice(i, 1); return await gravar(comLinhas(info.ing ?? [], pas), `Tirou o passo ${i + 1} de "${r.title}"`); }
      if (op === 'mover') {
        if (a.posicao === undefined) return texto('Mande a posicao nova (1 = o primeiro).', true);
        pas.splice(i, 1);
        pas.splice(lugar(a.posicao, pas.length), 0, x);
        return await gravar(comLinhas(info.ing ?? [], pas), `Moveu o passo ${i + 1} para ${a.posicao} em "${r.title}"`);
      }
      const t = a.texto === undefined ? x.t : txt(a.texto, 300);
      if (!t) return texto('O passo não pode ficar vazio.', true);
      const y = detalhe({ ...x, t });
      if ('erro' in y) return texto(y.erro, true);
      pas[i] = y;
      return await gravar(comLinhas(info.ing ?? [], pas), `Mudou o passo ${i + 1} de "${r.title}"`);
    }
    case 'detalhes': {
      if (!temDetalhe(a)) return texto('Mande o que mudar: categorias, dificuldade, preparo_minutos, cozimento_minutos, utensilios, dicas, erros_comuns, notas, links, foto, molho ou os macros.', true);
      const novo = lerDetalhes(a, info);
      if ('erro' in novo) return texto(novo.erro, true);
      return await gravar({ info: novo }, `Mudou os detalhes de "${r.title}"`);
    }
    case 'favorita': {
      const sim = a.sim !== false;
      if (ehFavorita(info, c.eu) === sim) return texto(`"${r.title}" já ${sim ? 'era' : 'não era'} sua favorita.`);
      return await gravar({ info: comFavorita(info, c.eu, sim) }, `${sim ? 'Marcou' : 'Tirou'} "${r.title}" ${sim ? 'como' : 'das'} favorita${sim ? '' : 's'}`);
    }
    case 'escalar': {
      const n = inteiro(a.porcoes, 1, 50);
      if (!n) return texto('Mande porcoes (de 1 a 50).', true);
      if (!r.servings) return texto('A receita não diz para quantas porções é: mude porcoes nela antes (salvar_receita).', true);
      if (n === r.servings) return texto(`"${r.title}" já é para ${n}.`);
      const fator = n / r.servings;
      const ing = (info.ing ?? []).map(x => ({ ...x, l: escalarLinha(x.l, fator).slice(0, 80) }));
      return await gravar({ ...comLinhas(ing, info.pas ?? []), servings: n }, `Reescreveu "${r.title}" para ${n} porções`);
    }
    case 'duplicar': {
      const titulo = txt(a.titulo, 80) || `${r.title} (cópia)`.slice(0, 80);
      const linha = { household_id: c.casa, created_by: c.eu, title: titulo, items: r.items ?? [], servings: r.servings, minutes: r.minutes, kcal: r.kcal, steps: r.steps, private: r.private, ...(temInfo ? { info: { ...info, fav: [] } } : {}) };
      const { data, error } = await c.db.from('recipes').insert(linha).select('id').single();
      if (error) return texto('O Homya recusou a cópia.', true);
      await registrar(c, 'mudar_receita', `Copiou "${r.title}" como "${titulo}"`, 'recipes', data.id);
      c.volta = { bloco: 'restaurar_linhas', args: { passos: [{ op: 'del', t: 'recipes', id: String(data.id) }] } };
      return texto(`Cópia criada: "${titulo}". id ${data.id}`);
    }
  }
  return texto('acao: ingrediente, passo, detalhes, favorita, escalar ou duplicar.', true);
}

/** salvar_receita com os detalhes: o de sempre (executar.ts) e, depois, os detalhes no info. Sem detalhes, segue o de sempre. */
async function salvarComDetalhes(c: Ctx, a: Json): Promise<Resultado | null> {
  if (!temDetalhe(a)) return null;
  const base = Object.fromEntries(Object.entries(a).filter(([k]) => !NOMES_DETALHE.includes(k)));
  const id0 = lerId(a.receita_id);
  const soDetalhe = id0 && Object.keys(base).filter(k => k !== 'receita_id' && k !== 'confirmado').length === 0;
  let r1: Resultado | null = null;
  if (!soDetalhe) {
    r1 = await chamar(c, 'salvar_receita', base) as Resultado;
    if (r1.isError) return r1;
  }
  const id = id0 ?? lerId(c.criado);
  if (!id) return r1;
  const { r, temInfo } = await lerReceita(c, id);
  if (!r) return r1 ?? texto('Receita não encontrada.', true);
  if (!temInfo) return r1 ? texto(`${r1.content[0]?.text ?? ''} ${SEM_V234}`) : texto(SEM_V234, true);
  const novo = lerDetalhes(a, infoCasada(r, gerarDaReceita(r.id)));
  if ('erro' in novo) return r1 ? texto(`${r1.content[0]?.text ?? ''} Os detalhes não foram: ${novo.erro}`, true) : texto(novo.erro, true);
  const { error } = await c.db.from('recipes').update({ info: novo }).eq('id', id).eq('household_id', c.casa);
  if (error) return texto(`${r1?.content[0]?.text ?? ''} O Homya recusou os detalhes.`.trim(), true);
  if (!r1) { await registrar(c, 'salvar_receita', `Mudou os detalhes de "${r.title}"`, 'recipes', id); voltaDa(c, r, true); }
  return texto(`${r1 ? r1.content[0]?.text ?? '' : `Detalhes de "${r.title}" mudados.`} ${resumoDosDetalhes(novo).join(' · ')}`.trim());
}

/* ---------------- ver_receitas com filtros ---------------- */
export function filtrarReceitas(rs: LinhaReceita[], a: Json, eu: string) {
  const t = typeof a.texto === 'string' ? normalizar(a.texto) : '';
  const cat = typeof a.categoria === 'string' ? normalizar(a.categoria) : '';
  return rs.filter(r => {
    const i = (r.info && typeof r.info === 'object' ? r.info : {}) as InfoReceita;
    if (t && !normalizar(r.title).includes(t) && !(r.items ?? []).some(l => normalizar(l).includes(t))) return false;
    if (cat && !(i.cat ?? []).some(x => normalizar(x).includes(cat))) return false;
    if (a.favoritas === true && !ehFavorita(i, eu)) return false;
    if (a.molhos === true && !i.molho) return false;
    if (a.ate_minutos !== undefined && !((r.minutes ?? ((i.prep ?? 0) + (i.coz ?? 0))) && (r.minutes ?? (i.prep ?? 0) + (i.coz ?? 0)) <= Number(a.ate_minutos))) return false;
    if (a.ate_kcal !== undefined && !(r.kcal != null && r.kcal <= Number(a.ate_kcal))) return false;
    if (a.dificuldade !== undefined && i.dif !== DIF[String(a.dificuldade)]) return false;
    return true;
  });
}
async function verReceitas(c: Ctx, a: Json): Promise<Resultado> {
  const [{ rs, temInfo }, p] = await Promise.all([
    lerReceitas(c),
    c.db.from('meals').select('day,meal,title,recipe_id,eaten').eq('household_id', c.casa).gte('day', c.hoje).lte('day', somar(c.hoje, 6)).order('day').limit(100),
  ]);
  if (!rs || p.error) return texto('Não deu para ler as receitas agora.', true);
  const filtrou = Object.keys(FILTROS_RECEITAS).some(k => a[k] !== undefined);
  const achadas = filtrarReceitas(rs, a, c.eu);
  const receitas = achadas.map(x => {
    const i = (x.info && typeof x.info === 'object' ? x.info : {}) as InfoReceita;
    return {
      id: x.id, nome: x.title, itens: (x.items ?? []) as string[], porcoes: x.servings, minutos: x.minutes, kcal: x.kcal, so_minha: !!x.private, passos: passosDe(x.steps).length,
      categorias: i.cat ?? [], dificuldade: i.dif ? DIFICULDADE[i.dif] : null, favorita: ehFavorita(i, c.eu), molho: !!i.molho,
    };
  });
  const cardapio = (p.data ?? []).map(x => ({ dia: String(x.day).slice(0, 10), refeicao: x.meal, prato: x.title, receita_id: x.recipe_id, comeram: !!x.eaten }));
  const dm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
  const linhas = [
    receitas.length
      ? `Receitas${filtrou ? ' achadas' : ''} (${receitas.length}): ${receitas.map(x => `${x.nome}${x.favorita ? ' ★' : ''}${x.molho ? ' (molho)' : ''}${x.categorias.length ? ` {${x.categorias.join(', ')}}` : ''} [${x.id}]`).join('; ')}. A receita inteira (ingredientes e passos com id, detalhes, custo, kcal e macros, o que falta): ver_receita.`
      : filtrou ? 'Nenhuma receita com esses filtros.' : 'Nenhuma receita salva ainda.',
    cardapio.length ? `Cardápio dos próximos 7 dias: ${cardapio.map(x => `${dm(x.dia)} ${x.refeicao}: ${x.prato}${x.comeram ? ' (comeram)' : ''}`).join('; ')}` : 'Nada no cardápio dos próximos 7 dias.',
    temInfo ? '' : SEM_V234,
  ].filter(Boolean);
  return dados(linhas.join('\n'), { receitas, cardapio });
}
const somar = (d: string, n: number) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);

/** O que ver_receita acrescenta: os ids e os detalhes de cada ingrediente e passo, os detalhes da receita, favorita e os molhos usados. */
export function detalheCompleto(r: LinhaReceita, eu: string, nomes: Map<string, string>, molhos: Map<string, string>) {
  const i = infoCasada(r, gerarDaReceita(r.id));
  return {
    categorias: i.cat ?? [], dificuldade: i.dif ? DIFICULDADE[i.dif] : null, preparo_minutos: i.prep ?? null, cozimento_minutos: i.coz ?? null, utensilios: i.uten ?? [],
    dicas: i.dicas ?? null, erros_comuns: i.erros ?? null, notas: i.notas ?? null, links: i.links ?? [], foto: i.foto ?? null, molho: !!i.molho,
    macros_escritos: i.mac ? { proteina: i.mac.p ?? null, carboidrato: i.mac.c ?? null, gordura: i.mac.g ?? null } : null,
    favorita: ehFavorita(i, eu), favorita_de: (i.fav ?? []).map(u => nomes.get(u)).filter((x): x is string => !!x),
    ingredientes_com_id: (i.ing ?? []).map(x => ({ id: x.id, linha: x.l, nota: x.nota ?? null, opcional: !!x.opc, molho: x.rec ? { receita_id: x.rec, nome: molhos.get(x.rec) ?? null } : null })),
    passos_com_id: (i.pas ?? []).map((x, n) => ({ id: x.id, n: n + 1, texto: x.t, minutos: x.min ?? null, temperatura: x.temp ?? null, fogo: x.fogo ?? null, utensilio: x.uten ?? null, tecnica: x.tec ?? null, ponto: x.ponto ?? null, dica: x.dica ?? null, detalhe: detalheDoPasso(x) || null })),
  };
}
export function textoDoDetalhe(d: ReturnType<typeof detalheCompleto>): string {
  return [
    [d.dificuldade, d.preparo_minutos ? `${d.preparo_minutos} min de preparo` : '', d.cozimento_minutos ? `${d.cozimento_minutos} min no fogo` : '', d.molho ? 'molho ou base' : '', d.favorita ? 'sua favorita' : ''].filter(Boolean).join(' · '),
    d.categorias.length ? `Categorias: ${d.categorias.join(', ')}` : '',
    d.utensilios.length ? `Utensílios: ${d.utensilios.join(', ')}` : '',
    `Ingredientes (id): ${d.ingredientes_com_id.map(x => `${x.linha}${x.opcional ? ' (opcional)' : ''}${x.nota ? ` [${x.nota}]` : ''}${x.molho ? ` → molho "${x.molho.nome ?? x.molho.receita_id}"` : ''} {${x.id}}`).join('; ')}`,
    d.passos_com_id.length ? `Passos (id): ${d.passos_com_id.map(x => `${x.n}. ${x.texto}${x.detalhe ? ` (${x.detalhe})` : ''}${x.tecnica ? ` [${x.tecnica}]` : ''}${x.ponto ? ` ponto: ${x.ponto}` : ''}${x.dica ? ` dica: ${x.dica}` : ''} {${x.id}}`).join(' | ')}` : '',
    d.dicas ? `Dicas: ${d.dicas}` : '', d.erros_comuns ? `Erros comuns: ${d.erros_comuns}` : '', d.notas ? `Notas: ${d.notas}` : '',
    d.links.length ? `Links: ${d.links.join(' ')}` : '', d.foto ? `Foto: ${d.foto}` : '',
  ].filter(Boolean).join('\n');
}
/** ver_receita: o de sempre (modulos-casa.ts) com o detalhe completo junto. */
export async function completarVerReceita(c: Ctx, a: Json, r0: Resultado, nomes: Map<string, string>): Promise<Resultado> {
  const id = lerId(a.receita_id);
  if (!id || r0.isError) return r0;
  const { r, temInfo } = await lerReceita(c, id);
  if (!r || !temInfo) return r0;
  const i = infoCasada(r, gerarDaReceita(r.id));
  const recs = [...new Set((i.ing ?? []).map(x => x.rec).filter((x): x is string => !!x))];
  const molhos = new Map<string, string>();
  if (recs.length) {
    const { data } = await c.db.from('recipes').select('id,title').in('id', recs).eq('household_id', c.casa);
    for (const m of data ?? []) molhos.set(String(m.id), String(m.title));
  }
  const d = detalheCompleto(r, c.eu, nomes, molhos);
  const s = (r0.structuredContent ?? {}) as Json;
  return { ...r0, content: [{ type: 'text', text: `${r0.content[0]?.text ?? ''}\n${textoDoDetalhe(d)}` }], structuredContent: { ...s, receita: { ...((s.receita as Json) ?? {}), ...d } } };
}

/** Os blocos daqui; null quando o nome não é daqui. */
export async function chamarReceitas(c: Ctx, nome: string, a: Json): Promise<Resultado | null> {
  if (nome === 'salvar_receita') return await salvarComDetalhes(c, a);
  if (nome === 'ver_receitas') return await verReceitas(c, a);
  if (!NOMES_RECEITAS.has(nome)) return null;
  return await mudarReceita(c, a);
}

/** O caminho de volta de salvar_receita (com receita_id) e de apagar_receita, montado antes de mudar (o index.ts o usa no Desfazer). */
export async function voltaDaReceita(c: Ctx, nome: string, a: Json): Promise<{ bloco: string; args: Json } | null> {
  const id = lerId(a.receita_id);
  // com a v234, o info junto (os detalhes da receita completa); sem ela, o de antes
  const ler = (cols: string) => c.db.from("recipes").select(cols).eq("id", id!).eq("household_id", c.casa).maybeSingle();
  let lida = id ? await ler("title,items,servings,minutes,kcal,steps,private,info") : null;
  if (lida?.error) lida = await ler("title,items,servings,minutes,kcal,steps,private");
  const r = (lida?.data ?? null) as { title: string; items: string[] | null; servings: number | null; minutes: number | null; kcal: number | null; steps: string | null; private: boolean; info?: Json } | null;
  if (!r) return null;
  // mudar volta a linha inteira (os detalhes e os ids dos passos também); apagar recria com os detalhes
  const linhaToda = { title: r.title, items: r.items ?? [], servings: r.servings, minutes: r.minutes, kcal: r.kcal, steps: r.steps, private: !!r.private, ...(r.info !== undefined ? { info: r.info } : {}) };
  if (nome === "salvar_receita") return { bloco: "restaurar_linhas", args: { passos: [{ op: "upd", t: "recipes", id, linha: linhaToda }] } };
  // apagar volta a receita inteira, com o mesmo id e todo o info (ingredientes, passos e as favoritas de cada um), não só o que salvar_receita aceita
  if (nome === "apagar_receita" && r.info !== undefined) return { bloco: "restaurar_linhas", args: { passos: [{ op: "ins", t: "recipes", linha: { id, ...linhaToda, created_by: c.eu } }] } };
  const tudo: Json = {
    // os vazios vão explícitos: salvar_receita muda só o que vem, e o desfazer precisa apagar o que a Mya acrescentou
    titulo: r.title, itens: (r.items ?? []) as string[], ...(r.servings ? { porcoes: r.servings } : {}), minutos: r.minutes ?? null,
    kcal: r.kcal ?? null, passos: r.steps ? String(r.steps).split("\n").filter(Boolean) : [], so_minha: !!r.private,
    ...(r.info && typeof r.info === "object" ? detalhesComoArgs(r.info as InfoReceita) : {}),
  };
  return nome === "apagar_receita" ? { bloco: "salvar_receita", args: tudo } : { bloco: "salvar_receita", args: { receita_id: id, ...tudo } };
}
