#!/usr/bin/env node
/* npm run docs:check — confere se a documentação ainda bate com o código. Sem rede.
   ERRO (sai com 1): catálogo que não abre, ID repetido, referência a arquivo, símbolo, módulo, problema ou integração que não
   existe, link quebrado nos documentos do produto.
   AVISO (não trava): rota sem funcionalidade, módulo sem documento, arquivo sem módulo, funcionalidade sem símbolo, índice
   salvo desatualizado (o CI não trava por ele: o índice gerado daria conflito entre PRs; quem mescla refaz com npm run index).
   Opções: --json (saída para máquina), --estrito (aviso também trava), --sem-avisos (só os erros). */
const fs = require('fs');
const path = require('path');
const B = require('./lib/base');
const { montar, conteudos, NOMES, lerCatalogo } = require('./lib/indice');

const args = process.argv.slice(2);
const JSON_OUT = args.includes('--json');
const ESTRITO = args.includes('--estrito');
const SEM_AVISOS = args.includes('--sem-avisos');

const erros = [];
const avisos = [];
const erro = (tipo, onde, msg) => erros.push({ tipo, onde, msg });
const aviso = (tipo, onde, msg) => avisos.push({ tipo, onde, msg });

const ix = montar();
const mods = B.modulos();
const idsModulo = new Set(mods.map(m => m.id));

/* ---------- catálogos ---------- */
const C = B.PASTA_CATALOGOS;
const funcs = lerCatalogo(path.join(C, 'funcionalidades'), 'funcionalidades');
const integ = lerCatalogo(C, 'integracoes');
const pers = lerCatalogo(C, 'personalizacoes');
const probs = lerCatalogo(C, 'problemas');
const decs = lerCatalogo(C, 'decisoes');
const evo = lerCatalogo(path.join(B.RAIZ, 'docs', 'evolution'), 'oportunidades');
for (const it of [...funcs, ...integ, ...pers, ...probs, ...decs, ...evo]) if (it.__erro) erro('yaml', it.__erro.split(':')[0], it.__erro);

const ok = l => l.filter(x => !x.__erro);
const grupos = { funcionalidade: ok(funcs), integracao: ok(integ), personalizacao: ok(pers), problema: ok(probs), decisao: ok(decs), oportunidade: ok(evo) };
const todosIds = new Map();
for (const [tipo, lista] of Object.entries(grupos))
  for (const it of lista) {
    if (!it.id) {
      erro('sem-id', it.__arquivo, `${tipo} sem id: ${JSON.stringify(it).slice(0, 80)}`);
      continue;
    }
    if (todosIds.has(it.id)) erro('id-repetido', it.__arquivo, `${it.id} também em ${todosIds.get(it.id)}`);
    else todosIds.set(it.id, it.__arquivo);
  }
for (const m of mods) {
  if (todosIds.has(m.id) && !grupos.funcionalidade.some(f => f.id === m.id)) erro('id-repetido', 'modulos.yaml', `${m.id} é módulo e ${todosIds.get(m.id)}`);
}
const idsProb = new Set(grupos.problema.map(p => p.id));
const idsInteg = new Set(grupos.integracao.map(p => p.id));
const idsFunc = new Set(grupos.funcionalidade.map(p => p.id));
const idsEvo = new Set(grupos.oportunidade.map(p => p.id));

/* símbolo "arquivo#Nome", "arquivo#Pai.filho" (interna indexada) ou "arquivo#Hook.membro" (o membro aparece no texto do arquivo) */
const textoDe = new Map();
function confereSimbolo(ref, onde) {
  const [arq, nome] = ref.split('#');
  if (!B.existe(arq)) return erro('arquivo', onde, `arquivo não existe: ${arq} (em ${ref})`);
  if (!nome) return;
  const cm = ix.codeMap[arq];
  if (!cm) return aviso('fora-do-indice', onde, `${arq} não é código indexado`);
  const nomes = new Set(cm.simbolos.map(s => s.nome));
  if (nomes.has(nome)) return;
  const [pai, ...resto] = nome.split('.');
  if (resto.length && nomes.has(pai)) {
    if (!textoDe.has(arq)) textoDe.set(arq, B.lerTexto(arq));
    if (new RegExp(`\\b${resto[resto.length - 1].replace(/[$]/g, '\\$')}\\b`).test(textoDe.get(arq))) return;
  }
  erro('simbolo', onde, `símbolo não existe: ${ref}`);
}
const conferirRefs = (it, onde) => {
  for (const s of it.simbolos || []) confereSimbolo(s, onde);
  for (const a of it.arquivos || []) if (!B.existe(a) && !a.includes('*')) erro('arquivo', onde, `arquivo não existe: ${a}`);
  for (const p of it.problemas || []) if (!idsProb.has(p)) erro('problema', onde, `problema não existe: ${p}`);
  for (const i of it.integracoes || []) if (!idsInteg.has(i)) erro('integracao', onde, `integração não existe: ${i}`);
  for (const o of [it.oportunidades || [], it.oportunidade || []].flat()) if (!idsEvo.has(o)) erro('oportunidade', onde, `oportunidade não existe: ${o}`);
};

for (const f of grupos.funcionalidade) {
  const onde = `${f.__arquivo} ${f.id}`;
  if (!f.modulo || !idsModulo.has(f.modulo)) erro('modulo', onde, `módulo desconhecido: ${f.modulo}`);
  conferirRefs(f, onde);
  const pai = f.id.includes('.') ? f.id.slice(0, f.id.lastIndexOf('.')) : null;
  if (pai && !idsFunc.has(pai) && !idsModulo.has(pai)) aviso('pai', onde, `o pai ${pai} não está catalogado`);
  if (!(f.simbolos || []).length && !(f.arquivos || []).length && f.estado !== 'proposta') aviso('sem-codigo', onde, 'funcionalidade sem símbolo nem arquivo');
}
for (const it of grupos.integracao) {
  const onde = `${it.__arquivo} ${it.id}`;
  for (const m of [it.origem, it.destino].flat()) if (m && !idsModulo.has(m)) erro('modulo', onde, `módulo desconhecido: ${m}`);
  conferirRefs(it, onde);
  if (it.estado === 'existente' && !(it.simbolos || []).length) aviso('sem-codigo', onde, 'integração existente sem símbolo');
}
for (const it of grupos.personalizacao) {
  const onde = `${it.__arquivo} ${it.id}`;
  if (it.modulo && !idsModulo.has(it.modulo)) erro('modulo', onde, `módulo desconhecido: ${it.modulo}`);
  conferirRefs(it, onde);
  for (const f of it.funcionalidades || []) if (!idsFunc.has(f)) erro('funcionalidade', onde, `funcionalidade não existe: ${f}`);
}
for (const p of grupos.problema) {
  const onde = `${p.__arquivo} ${p.id}`;
  for (const a of p.arquivos || []) if (!B.existe(a)) aviso('arquivo', onde, `arquivo citado pela auditoria não existe mais: ${a}`);
  for (const m of p.modulos || []) if (!idsModulo.has(m)) erro('modulo', onde, `módulo desconhecido: ${m}`);
}
for (const o of grupos.oportunidade) for (const m of o.modulos || []) if (!idsModulo.has(m)) erro('modulo', `${o.__arquivo} ${o.id}`, `módulo desconhecido: ${m}`);

/* ---------- módulos: documento e arquivos ---------- */
for (const m of mods) if (!m.doc || !B.existe(m.doc)) aviso('modulo-sem-doc', 'docs/product/catalogos/modulos.yaml', `${m.id}: documento ${m.doc || '(nenhum)'} não existe`);
for (const [p, c] of Object.entries(ix.codeMap)) if (!c.modulo) aviso('sem-modulo', p, 'arquivo de código sem módulo em modulos.yaml');

/* ---------- rotas sem funcionalidade ---------- */
const citado = new Set(grupos.funcionalidade.flatMap(f => [...(f.simbolos || []).map(s => s.split('#')[0]), ...(f.arquivos || [])]));
for (const [p, r] of Object.entries(ix.rotas)) if (!r.layout && !citado.has(p)) aviso('rota-sem-funcionalidade', p, `rota ${r.rota} sem funcionalidade que a cite`);

/* ---------- links nos documentos ---------- */
function mdDe(dir) {
  const out = [];
  const andar = d => {
    if (!fs.existsSync(B.abs(d))) return;
    for (const n of fs.readdirSync(B.abs(d), { withFileTypes: true })) {
      const p = `${d}/${n.name}`;
      if (n.isDirectory()) {
        if (!/rastreabilidade$/.test(p)) andar(p);
      } else if (n.name.endsWith('.md')) out.push(p);
    }
  };
  andar(dir);
  return out;
}
const docs = ['HOMYA.md', 'AGENTS.md', 'CLAUDE.md', 'LEIA-ME.md', ...mdDe('docs/product'), ...mdDe('docs/evolution'), ...mdDe('docs/controle')].filter(B.existe);
for (const d of docs) {
  const txt = B.lerTexto(d);
  const linhas = txt.split('\n');
  let emBloco = false;
  linhas.forEach((l, i) => {
    if (/^```/.test(l)) emBloco = !emBloco;
    if (emBloco) return;
    for (const m of l.matchAll(/\]\(([^)\s#]+)(#[^)]*)?\)/g)) {
      const alvo = m[1];
      if (/^(https?:|mailto:|homya:)/.test(alvo)) continue;
      const p = path.normalize(path.join(path.dirname(d), alvo)).split(path.sep).join('/');
      if (!B.existe(p)) erro('link', `${d}:${i + 1}`, `link quebrado: ${alvo}`);
    }
    /* caminho de código entre crases: aviso se não existe (pode ser exemplo) */
    for (const m of l.matchAll(/`((?:src|scripts|docs|__tests__|testes-web)\/[^`*\s]+?\.(?:tsx?|jsx?|md|ya?ml|json))(?::\d+)?`/g))
      if (!m[1].includes('<') && !B.existe(m[1])) aviso('caminho', `${d}:${i + 1}`, `caminho citado não existe: ${m[1]}`);
  });
}

/* ---------- índice salvo ---------- */
const c = conteudos(ix);
const velhos = NOMES.filter(n => {
  const p = path.join(B.PASTA_INDICE, n);
  const linhas = Object.entries(c[n]).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  return !fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== `{\n${linhas.join(',\n')}\n}\n`;
});
if (velhos.length) aviso('indice', 'docs/index', `índice salvo desatualizado (${velhos.join(', ')}): rode npm run index`);
const ciclos = ix.dep.ciclos.arquivos;
if (ciclos.length) aviso('ciclo', 'src', `${ciclos.length} ciclo(s) de importação entre arquivos: ${ciclos.map(c => c.join(' → ')).join(' | ')}`);

/* ---------- saída ---------- */
const travar = erros.length > 0 || (ESTRITO && avisos.length > 0);
if (JSON_OUT) {
  console.log(JSON.stringify({ erros, avisos: SEM_AVISOS ? [] : avisos, totais: { erros: erros.length, avisos: avisos.length, funcionalidades: grupos.funcionalidade.length, integracoes: grupos.integracao.length, personalizacoes: grupos.personalizacao.length, problemas: grupos.problema.length, oportunidades: grupos.oportunidade.length, decisoes: grupos.decisao.length, documentos: docs.length } }, null, 1));
} else {
  const porTipo = l => Object.entries(l.reduce((a, x) => ((a[x.tipo] = (a[x.tipo] || 0) + 1), a), {})).map(([k, v]) => `${k} ${v}`).join(', ');
  for (const e of erros) console.log(`ERRO  [${e.tipo}] ${e.onde}: ${e.msg}`);
  if (!SEM_AVISOS) for (const a of avisos) console.log(`aviso [${a.tipo}] ${a.onde}: ${a.msg}`);
  console.log(`\n${erros.length} erro(s)${erros.length ? ` (${porTipo(erros)})` : ''}; ${avisos.length} aviso(s)${avisos.length ? ` (${porTipo(avisos)})` : ''}.`);
  console.log(`Conferidos: ${grupos.funcionalidade.length} funcionalidades, ${grupos.integracao.length} integrações, ${grupos.personalizacao.length} personalizações, ${grupos.problema.length} problemas, ${grupos.oportunidade.length} oportunidades, ${grupos.decisao.length} decisões, ${docs.length} documentos.`);
}
process.exit(travar ? 1 : 0);
