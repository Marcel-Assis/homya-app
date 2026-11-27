/* O motor das consultas (npm run context e npm run impact): junta o índice do código (docs/index, montado na hora em ~1 s)
   e os catálogos semânticos (docs/product/catalogos, docs/evolution) e acha o que a pessoa (ou a IA) perguntou.
   Três fontes de ligação, sempre ditas na saída:
   - estática: import, chamada, gravarLinha/chamarFuncao (o índice por AST);
   - documentada: escrita à mão nos catálogos (funcionalidade → símbolos, integrações, problemas);
   - por texto: o nome aparece no código (rotas em router.push, nomes de tabelas e funções do banco em strings), sem garantia. */
const path = require('path');
const B = require('./base');
const { carregar, lerCatalogo } = require('./indice');

let memo = null;
function base({ salvo = false } = {}) {
  if (memo) return memo;
  const ix = carregar({ fresco: !salvo });
  const C = B.PASTA_CATALOGOS;
  const semErro = l => l.filter(x => !x.__erro && x.id);
  const mods = B.modulos();
  memo = {
    ix,
    mods,
    funcs: semErro(lerCatalogo(path.join(C, 'funcionalidades'), 'funcionalidades')),
    integ: semErro(lerCatalogo(C, 'integracoes')),
    pers: semErro(lerCatalogo(C, 'personalizacoes')),
    probs: semErro(lerCatalogo(C, 'problemas')),
    decs: semErro(lerCatalogo(C, 'decisoes')),
    evo: semErro(lerCatalogo(path.join(B.RAIZ, 'docs', 'evolution'), 'oportunidades')),
  };
  return memo;
}

/* ---------- busca por texto ---------- */
const PARADAS = new Set('a o as os de da do das dos e em no na nos nas um uma para por com que ao à como onde quando qual quais erro bug problema tela'.split(' '));
const termos = s =>
  B.normal(s)
    .split(/[^a-z0-9._#/-]+/)
    .filter(t => t && !PARADAS.has(t));
const radical = t => t.replace(/(coes|cao|oes|ões|s)$/, '');
function pontua(q, campos) {
  /* q: termos da consulta; campos: [[texto, peso]] */
  let total = 0;
  const qs = q.map(radical);
  for (const [txt, peso] of campos) {
    if (!txt) continue;
    const n = B.normal(Array.isArray(txt) ? txt.join(' ') : txt);
    const ts = new Set(n.split(/[^a-z0-9]+/).filter(Boolean).map(radical));
    let acertos = 0;
    for (const t of qs) if (ts.has(t) || (t.length >= 5 && [...ts].some(x => x.startsWith(t)))) acertos++;
    if (acertos) total += peso * (acertos / qs.length) * (acertos === qs.length ? 2 : 1);
    if (n.includes(q.join(' ')) && q.length > 1) total += peso * 2;
  }
  return total;
}

/* ---------- o que é a consulta ---------- */
function resolver(consulta) {
  const b = base();
  const q = consulta.trim();
  const achados = [];
  const ac = (tipo, item, pontos, por) => achados.push({ tipo, item, pontos, por });
  const n = B.normal(q);

  /* IDs exatos */
  for (const f of b.funcs) if (f.id === q || (f.aliases || []).some(a => B.normal(a) === n)) ac('funcionalidade', f, 100, f.id === q ? 'id' : 'apelido');
  for (const m of b.mods) if (m.id === q || B.normal(m.nome) === n || (m.termos || []).some(t => B.normal(t) === n)) ac('modulo', m, m.id === q || B.normal(m.nome) === n ? 100 : 95, 'id/termo');
  const porId = { integracao: b.integ, personalizacao: b.pers, problema: b.probs, decisao: b.decs, oportunidade: b.evo };
  for (const [tipo, l] of Object.entries(porId)) for (const it of l) if (it.id.toLowerCase() === q.toLowerCase()) ac(tipo, it, 100, 'id');
  if (B.existe(q.split('#')[0]) && b.ix.codeMap[q.split('#')[0]]) ac('arquivo', { id: q }, 100, 'caminho');
  /* arquivo:linha (problema já localizado): modo compacto */
  const ml = q.match(/^(.+?\.(?:tsx?|jsx?)):(\d+)(?:-(\d+))?$/);
  if (ml && b.ix.codeMap[ml[1]]) ac('linha', { id: q, arquivo: ml[1], de: Number(ml[2]), ate: Number(ml[3] || ml[2]) }, 100, 'arquivo:linha');
  for (const [p, r] of Object.entries(b.ix.rotas)) if (r.rota === q) ac('rota', { id: p, rota: r.rota }, 100, 'rota');
  if (b.ix.dbMap.tabelas[q]) ac('tabela', { id: q }, 100, 'tabela');
  if (b.ix.dbMap.funcoes[q]) ac('funcao-banco', { id: q }, 100, 'função do banco');
  /* nome de símbolo: forte quando parece código (camelCase, MAIÚSCULAS, _), fraco quando é palavra comum ("dieta") */
  if (/^[A-Za-z_$][\w$.]*$/.test(q) && q.length > 3) {
    const pareceCodigo = /[A-Z_]/.test(q);
    for (const [p, c] of Object.entries(b.ix.codeMap)) {
      if (!p.startsWith('src/')) continue;
      for (const s of c.simbolos) if (s.nome === q || s.nome.endsWith(`.${q}`)) ac('simbolo', { id: `${p}#${s.nome}`, arquivo: p, s }, pareceCodigo ? 90 : 30, 'nome do símbolo');
    }
  }
  /* texto exato da tela (UI-TEXT) e trecho literal no código (mensagem de erro, chave em string): vêm antes do catálogo,
     porque uma frase que casa por palavras com um catálogo não pode esconder a linha exata */
  const nq = n.replace(/^["'“]+|["'”]+$/g, '').trim();
  if (nq.length >= 6 && (!achados.some(a => a.pontos >= 100) || /\s/.test(nq))) {
    for (const [p, ts] of Object.entries(b.ix.textos || {}))
      for (const [ln, t] of ts) {
        const nt = B.normal(t);
        if (nt === nq) ac('texto-da-tela', { id: `${p}:${ln}`, arquivo: p, de: ln, ate: ln, texto: t }, 95, 'texto exato da tela');
        else if (!achados.some(a => a.pontos >= 100) && nq.length >= 10 && nt.includes(nq)) ac('texto-da-tela', { id: `${p}:${ln}`, arquivo: p, de: ln, ate: ln, texto: t }, 88, 'parte do texto da tela');
      }
    if (nq.length >= 10 && /\s/.test(nq) && !achados.some(a => a.pontos >= 100))
      for (const c of citacoesNoCodigo(nq, 12, true))
        if (!achados.some(a => a.item.id === c)) {
          const [arq, ln] = c.split(':');
          ac('trecho-no-codigo', { id: c, arquivo: arq, de: Number(ln), ate: Number(ln) }, 86, 'texto literal no código');
        }
  }
  if (achados.some(a => a.pontos >= 90)) return ordenar(achados);

  /* texto livre */
  const qt = termos(q);
  if (!qt.length) return [];
  for (const f of b.funcs) {
    const p = pontua(qt, [[f.nome, 5], [f.aliases, 6], [f.id.replace(/[._]/g, ' '), 4], [f.descricao, 2], [f.onde, 1], [(f.regras || []).map(r => B.textoRegra(r, false)), 1]]);
    if (p > 0) ac('funcionalidade', f, p, 'texto');
  }
  for (const m of b.mods) {
    const p = pontua(qt, [[m.nome, 5], [m.termos, 5], [m.id.replace(/\./g, ' '), 4]]);
    if (p > 0) ac('modulo', m, p, 'texto');
  }
  for (const it of b.integ) {
    const p = pontua(qt, [[it.nome, 3], [it.como, 1]]);
    if (p > 0) ac('integracao', it, p * 0.8, 'texto');
  }
  for (const it of b.pers) {
    const p = pontua(qt, [[it.nome, 3], [it.efeito, 1]]);
    if (p > 0) ac('personalizacao', it, p * 0.7, 'texto');
  }
  for (const it of b.probs) {
    const p = pontua(qt, [[it.resumo, 3]]);
    if (p > 0) ac('problema', it, p * 0.6, 'texto');
  }
  ordenar(achados);
  return achados;
}
function ordenar(a) {
  return a.sort((x, y) => y.pontos - x.pontos || String(x.item.id).localeCompare(String(y.item.id)));
}

/* ---------- foco: os módulos e as funcionalidades da resposta ---------- */
function foco(achados) {
  const b = base();
  const funcs = new Map();
  const mods = new Map();
  /* o módulo vale pelo melhor achado dele e um quarto do resto: muitos achados fracos ("hoje" em "calorias de hoje") não passam um forte */
  const somaMod = (m, p) => {
    if (!m) return;
    const v = mods.get(m) || { max: 0, soma: 0 };
    mods.set(m, { max: Math.max(v.max, p), soma: v.soma + p });
  };
  const topo = achados[0]?.pontos || 0;
  for (const a of achados) {
    if (a.pontos < topo * 0.35) continue;
    if (a.tipo === 'funcionalidade') {
      funcs.set(a.item.id, Math.max(funcs.get(a.item.id) || 0, a.pontos));
      somaMod(a.item.modulo, a.pontos);
    } else if (a.tipo === 'modulo') somaMod(a.item.id, a.pontos);
    else if (['arquivo', 'rota', 'simbolo', 'linha', 'texto-da-tela', 'trecho-no-codigo'].includes(a.tipo)) {
      const arq = a.item.arquivo || a.item.id.split('#')[0];
      somaMod(b.ix.codeMap[arq]?.modulo, a.pontos);
      for (const f of b.funcs) if ((f.simbolos || []).some(s => s.split('#')[0] === arq) || (f.arquivos || []).includes(arq)) funcs.set(f.id, Math.max(funcs.get(f.id) || 0, a.pontos * 0.5));
    } else if (a.tipo === 'tabela' || a.tipo === 'funcao-banco') {
      const uso = (a.tipo === 'tabela' ? b.ix.dbMap.tabelas : b.ix.dbMap.funcoes)[a.item.id].usadoPor || [];
      for (const u of uso) somaMod(b.ix.codeMap[u.split('#')[0]]?.modulo, 10);
    } else if (a.item.modulos) for (const m of a.item.modulos) somaMod(m, a.pontos * 0.5);
    else if (a.item.modulo) somaMod(a.item.modulo, a.pontos * 0.5);
    else if (a.item.origem) [a.item.origem, a.item.destino].forEach(m => somaMod(m, a.pontos * 0.4));
  }
  /* módulo pedido inteiro (consulta "dieta"): as funcionalidades dele entram, as do pai também quando o id começa igual */
  const nota = v => v.max + 0.25 * (v.soma - v.max);
  const modsOrd = [...mods.entries()].sort((x, y) => nota(y[1]) - nota(x[1])).map(([m]) => m);
  if (!funcs.size && modsOrd.length) for (const f of b.funcs) if (f.modulo === modsOrd[0]) funcs.set(f.id, 1);
  const funcsOrd = [...funcs.entries()].sort((x, y) => y[1] - x[1]).map(([id]) => b.funcs.find(f => f.id === id));
  return { modulos: modsOrd, funcs: funcsOrd };
}

/* ---------- o código de cada funcionalidade ---------- */
function simboloDe(ref) {
  const b = base();
  const [arq, nome] = ref.split('#');
  const cm = b.ix.codeMap[arq];
  if (!cm || !nome) return { arq, nome, s: null };
  const s = cm.simbolos.find(x => x.nome === nome) || cm.simbolos.find(x => x.nome === nome.split('.')[0]);
  return { arq, nome, s, membro: s && s.nome !== nome ? nome.split('.').slice(1).join('.') : null };
}
function linhaDoMembro(arq, s, membro) {
  if (!membro || !s) return null;
  const linhas = B.lerTexto(arq).split('\n');
  const re = new RegExp(`\\b(const|function)\\s+${membro.split('.').pop()}\\b`);
  for (let i = s.de - 1; i < s.ate; i++) if (re.test(linhas[i])) return i + 1;
  return null;
}
function codigoDasFuncs(funcs) {
  const b = base();
  const porArq = new Map();
  for (const f of funcs)
    for (const ref of [...(f.simbolos || []), ...(f.arquivos || [])]) {
      const { arq, nome, s, membro } = simboloDe(ref);
      if (!b.ix.codeMap[arq]) continue;
      const e = porArq.get(arq) || { arq, simbolos: new Map(), funcs: new Set() };
      e.funcs.add(f.id);
      if (nome && s) {
        const ln = linhaDoMembro(arq, s, membro);
        e.simbolos.set(nome, { nome, de: ln || s.de, ate: ln ? null : s.ate, tipo: s.tipo, doc: s.doc, cx: s.cx, tabelas: s.tabelas, rpcs: s.rpcs });
      }
      porArq.set(arq, e);
    }
  return [...porArq.values()].sort((x, y) => y.funcs.size - x.funcs.size || y.simbolos.size - x.simbolos.size);
}

/* ---------- busca por texto no código (dinâmico: rotas e nomes em string) ---------- */
function citacoesNoCodigo(texto, max = 20, normalizado = false) {
  const b = base();
  const out = [];
  for (const p of Object.keys(b.ix.codeMap)) {
    if (!p.startsWith('src/')) continue;
    const linhas = B.lerTexto(p).split('\n');
    linhas.forEach((l, i) => {
      if (out.length < max && (normalizado ? B.normal(l).includes(texto) : l.includes(texto))) out.push(`${p}:${i + 1}`);
    });
  }
  return out;
}

/* outras leituras da consulta: o que pontuou perto do primeiro e é outra coisa (símbolos homônimos, módulo × funcionalidade) */
function alternativas(achados, fator = 0.8) {
  const topo = achados[0]?.pontos || 0;
  const vistos = new Set([achados[0]?.item.id]);
  return achados.slice(1).filter(a => a.pontos >= topo * fator && !vistos.has(a.item.id) && vistos.add(a.item.id));
}

/* limites que valem para toda resposta: a ausência de uma ligação não prova que ela não existe */
const LIMITES = 'Não verificado pelo índice: uso por JSX conta como import (não como chamada), rotas e nomes em string só "por texto" (--profundidade 2), código gerado ou dinâmico. Ausência aqui não prova que não há uso: confirme com rg -n "<nome>" src.';

module.exports = { base, resolver, foco, codigoDasFuncs, simboloDe, citacoesNoCodigo, termos, alternativas, LIMITES };
