#!/usr/bin/env node
/* npm run impact -- <alvo> [--profundidade N] [--limite N] [--json]
   "Se eu mudar isto, o que mais pode quebrar e o que devo testar?" O alvo pode ser uma funcionalidade (compras.finalizar),
   um apelido (financas.pagamento), um arquivo, um símbolo (arquivo#nome), uma tabela, uma função do banco ou um módulo.
   Diz de onde vem cada ligação: estática (import e chamada, pelo AST), documentada (catálogos) ou por texto (string no código).
   --profundidade: quantos passos subir pelos importadores (padrão 2; 0 = só os arquivos do alvo). */
const B = require('./lib/base');
const { base, resolver, foco, citacoesNoCodigo, alternativas, LIMITES } = require('./lib/consulta');

const args = process.argv.slice(2);
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};
const alvo = args.filter((a, i) => !a.startsWith('--') && !['--profundidade', '--limite'].includes(args[i - 1])).join(' ');
const PROF = Number(opt('profundidade', 2));
const LIM = Number(opt('limite', 15));
if (!alvo) {
  console.log('Uso: npm run impact -- <alvo> [--profundidade N] [--limite N] [--json]\nEx.: npm run impact -- financas.pagamento | src/dados/fila.ts | purchases | finish_purchase');
  process.exit(2);
}
const b = base();
const ix = b.ix;
const achados = resolver(alvo);
if (!achados.length) {
  console.log(`Nada encontrado para "${alvo}". Use um id de funcionalidade, um arquivo, um símbolo, uma tabela ou uma função do banco.`);
  process.exit(1);
}
const p = achados[0];
/* mais de uma leitura com nota parecida (símbolo homônimo, frase em vários lugares): diz qual foi usada e quais são as outras */
const alts = alternativas(achados, 0.9);

/* 1. as sementes: arquivos e símbolos do alvo */
const sementes = new Map(); // arquivo → Set(símbolos) (vazio = o arquivo inteiro)
const add = (arq, sim) => {
  if (!ix.codeMap[arq]) return;
  /* "useCompras.finalizar" é símbolo próprio no índice (membro do hook); se não for, fica o símbolo de cima */
  if (sim && !ix.codeMap[arq].simbolos.some(x => x.nome === sim)) sim = sim.split('.')[0];
  if (!sementes.has(arq)) sementes.set(arq, new Set());
  if (sim) sementes.get(arq).add(sim);
};
let funcsAlvo = [];
let origem = '';
if (p.tipo === 'arquivo') add(p.item.id.split('#')[0], p.item.id.split('#')[1]), (origem = 'arquivo');
else if (p.tipo === 'simbolo') add(p.item.arquivo, p.item.s.nome), (origem = 'símbolo');
else if (p.tipo === 'rota') add(p.item.id), (origem = 'rota');
else if (['linha', 'texto-da-tela', 'trecho-no-codigo'].includes(p.tipo)) {
  /* a linha exata: parte do menor símbolo que a contém */
  const cm = ix.codeMap[p.item.arquivo];
  const dono = (cm?.simbolos || []).filter(x => x.de <= p.item.de && x.ate >= p.item.ate).sort((x, y) => x.ate - x.de - (y.ate - y.de))[0];
  add(p.item.arquivo, dono && dono.nome);
  origem = `${p.tipo}${dono ? `, dentro de ${dono.nome}` : ''}`;
}
else if (p.tipo === 'tabela' || p.tipo === 'funcao-banco') {
  const t = (p.tipo === 'tabela' ? ix.dbMap.tabelas : ix.dbMap.funcoes)[p.item.id];
  for (const u of t.usadoPor || []) add(u.split('#')[0], u.split('#')[1].split(' ')[0]);
  origem = p.tipo === 'tabela' ? 'tabela (quem lê e grava, estático)' : 'função do banco (quem chama, estático)';
} else {
  funcsAlvo = foco(achados).funcs;
  if (p.tipo === 'modulo') funcsAlvo = b.funcs.filter(f => f.modulo === p.item.id);
  for (const f of funcsAlvo) for (const ref of [...(f.simbolos || []), ...(f.arquivos || [])]) add(ref.split('#')[0], ref.split('#')[1]);
  if (p.tipo === 'modulo') for (const [arq, c] of Object.entries(ix.codeMap)) if (c.modulo === p.item.id) add(arq);
  if (['problema', 'integracao'].includes(p.tipo)) for (const ref of [...(p.item.arquivos || []), ...(p.item.simbolos || [])]) add(ref.split('#')[0], ref.split('#')[1]);
  origem = `${p.tipo} (catálogo)`;
}

/* 2. quem usa: chamadores diretos dos símbolos e importadores, subindo PROF níveis */
const chamadores = new Map();
for (const [arq, sims] of sementes) for (const s of sims) for (const c of ix.chamadores[`${arq}#${s}`] || ix.chamadores[`${arq}#${s.split(".")[0]}`] || []) chamadores.set(c, `${arq}#${s}`);
const nivel = new Map([...sementes.keys()].map(a => [a, 0]));
let fronteira = [...sementes.keys()];
for (let d = 1; d <= PROF; d++) {
  const prox = [];
  for (const a of fronteira) {
    /* no primeiro nível, se o alvo é um símbolo, só sobe quem chama aquele símbolo (mais preciso que o import do arquivo) */
    const sims = sementes.get(a);
    let viaSimbolo = d === 1 && sims && sims.size ? [...chamadores.entries()].filter(([, de]) => de.startsWith(`${a}#`)).map(([c]) => c.split('#')[0]) : null;
    /* o índice não conta uso por JSX (<Grupo>) como chamada: quem importa o arquivo e cita o nome do símbolo no texto também entra */
    if (viaSimbolo) {
      const nomes = [...sims].map(x => x.split('.')[0]);
      const citaNome = q => {
        try {
          const t = B.lerTexto(q);
          return nomes.some(nm => new RegExp(`\\b${nm.replace(/[$]/g, '\\$')}\\b`).test(t));
        } catch {
          return false;
        }
      };
      viaSimbolo = [...new Set([...viaSimbolo, ...(ix.dep.arquivos[a]?.importadoPor || []).filter(citaNome)])];
    }
    /* símbolo usado só dentro do próprio arquivo (ou só em teste): quem importa o arquivo pode chegar nele por outra função dele */
    if (viaSimbolo && !viaSimbolo.some(q => q !== a && q.startsWith('src/'))) viaSimbolo = null;
    /* o barril que reexporta o arquivo (src/components/ui/index.ts) também leva ao símbolo: segue por ele no nível seguinte */
    if (viaSimbolo) viaSimbolo = [...new Set([...viaSimbolo, ...(ix.dep.arquivos[a]?.importadoPor || []).filter(q => (ix.dep.arquivos[q]?.reexporta || []).includes(a))])];
    for (const q of viaSimbolo || ix.dep.arquivos[a]?.importadoPor || []) {
      if (nivel.has(q) || q.startsWith('__tests__')) continue;
      nivel.set(q, d);
      prox.push(q);
    }
  }
  fronteira = prox;
}
const afetados = [...nivel.entries()].sort((x, y) => x[1] - y[1] || x[0].localeCompare(y[0]));

/* 3. o que isso toca no produto */
const arqsAfetados = new Set(afetados.map(([a]) => a));
const funcsAfetadas = b.funcs
  .map(f => {
    const arqs = [...(f.simbolos || []).map(s => s.split('#')[0]), ...(f.arquivos || [])];
    const n = Math.min(...arqs.map(a => (nivel.has(a) ? nivel.get(a) : 99)));
    /* mesmo símbolo (um hook grande conta como um símbolo só: os membros dele não são separados) */
    const mesmo = (f.simbolos || []).some(r => {
      const [a, nm] = r.split('#');
      const ss = sementes.get(a);
      return ss && (!ss.size || ss.has(nm) || ss.has((nm || '').split('.')[0]));
    });
    return { f, n, mesmo };
  })
  .filter(x => x.n < 99)
  .sort((x, y) => x.n - y.n || Number(y.mesmo) - Number(x.mesmo) || x.f.id.localeCompare(y.f.id));
const integ = b.integ.filter(i => (i.simbolos || []).some(s => arqsAfetados.has(s.split('#')[0])) || funcsAlvo.some(f => (f.integracoes || []).includes(i.id)));
const rotas = Object.entries(ix.rotas).filter(([a]) => arqsAfetados.has(a)).map(([a, r]) => ({ rota: r.rota, nivel: nivel.get(a) })).sort((x, y) => x.nivel - y.nivel || x.rota.localeCompare(y.rota));
const tabelas = new Map();
const rpcs = new Set();
for (const [arq, sims] of sementes)
  for (const s of ix.codeMap[arq].simbolos)
    if (!sims.size || sims.has(s.nome) || sims.has(s.nome.split('.')[0])) {
      for (const [t, ops] of Object.entries(s.tabelas || {})) tabelas.set(t, [...new Set([...(tabelas.get(t) || []), ...ops])]);
      (s.rpcs || []).forEach(r => rpcs.add(r));
    }
const testesDiretos = [...new Set([...sementes.keys()].flatMap(a => ix.testMap.porArquivo[a] || []))].sort();
const testesIndiretos = [...new Set(afetados.filter(([, n]) => n > 0).flatMap(([a]) => ix.testMap.porArquivo[a] || []))].filter(t => !testesDiretos.includes(t)).sort();
const problemas = b.probs.filter(pr => pr.estado_na_main !== 'refutado' && (pr.arquivos || []).some(a => sementes.has(a)));
const pers = b.pers.filter(x => (x.simbolos || []).some(s => arqsAfetados.has(s.split('#')[0])) || (x.funcionalidades || []).some(f => funcsAfetadas.some(y => y.n === 0 && y.f.id === f)));
const modulosTocados = [...new Set(afetados.map(([a]) => ix.codeMap[a]?.modulo).filter(Boolean))];
const porTexto = [];
for (const t of [...tabelas.keys()].slice(0, 3)) porTexto.push(...citacoesNoCodigo(`'${t}'`, 5).filter(x => !arqsAfetados.has(x.split(':')[0])).map(x => `tabela ${t} citada em ${x}`));

const out = {
  alvo,
  resolvido: { tipo: p.tipo, id: p.item.id, origem },
  alternativas: alts.map(a => ({ tipo: a.tipo, id: a.item.id, por: a.por })),
  sementes: [...sementes.entries()].map(([a, s]) => ({ arquivo: a, simbolos: [...s] })),
  banco: { tabelas: Object.fromEntries(tabelas), funcoes: [...rpcs].sort() },
  chamadoresDiretos: [...chamadores.keys()].sort(),
  arquivosAfetados: afetados.map(([a, n]) => ({ arquivo: a, nivel: n, modulo: ix.codeMap[a]?.modulo })),
  modulosTocados,
  rotas,
  funcionalidades: funcsAfetadas.map(({ f, n, mesmo }) => ({ id: f.id, nome: f.nome, ligacao: n === 0 ? (mesmo ? 'direta (mesmo símbolo)' : 'mesmo arquivo') : `indireta (estática, ${n} passo${n > 1 ? 's' : ''})` })),
  integracoes: integ.map(i => ({ id: i.id, nome: i.nome, estado: i.estado })),
  personalizacoes: pers.map(x => ({ id: x.id, nome: x.nome })),
  problemasAbertos: problemas.map(x => ({ id: x.id, prioridade: x.prioridade_original, resumo: x.resumo.slice(0, 160) })),
  testes: { diretos: testesDiretos, indiretos: testesIndiretos },
  porTexto,
  docsAAtualizar: [...new Set([...modulosTocados.slice(0, 6).map(m => b.mods.find(x => x.id === m)?.doc), ...funcsAfetadas.filter(x => x.n === 0).map(x => x.f.__arquivo)].filter(Boolean))],
};

if (args.includes('--json')) {
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
}
const L = [];
const lista = (titulo, l, fmt) => {
  if (!l.length) return;
  L.push(`\n## ${titulo} (${l.length})`);
  l.slice(0, LIM).forEach(x => L.push(`- ${fmt(x)}`));
  if (l.length > LIM) L.push(`- … +${l.length - LIM} (use --limite ${l.length})`);
};
L.push(`# Impacto: "${alvo}" → ${out.resolvido.tipo} ${out.resolvido.id} (${origem})`);
if (out.alternativas.length)
  L.push(`> Ambíguo: usei ${out.resolvido.id}. Outras leituras com nota parecida (rode de novo com o id certo): ${out.alternativas.slice(0, LIM).map(a => a.id).join(' · ')}`);
L.push(`Ponto de partida: ${out.sementes.map(s => `${s.arquivo}${s.simbolos.length ? `#${s.simbolos.join(',')}` : ''}`).join(' · ')}`);
if (Object.keys(out.banco.tabelas).length || out.banco.funcoes.length)
  L.push(`Banco tocado (estático): ${Object.entries(out.banco.tabelas).map(([t, o]) => `${t} (${o.join(',')})`).join(', ') || '—'}; funções ${out.banco.funcoes.join(', ') || '—'}. Mudou regra no banco? Migração e ok do Gus.`);
lista('Funcionalidades afetadas', out.funcionalidades, f => `${f.id} — ${f.nome} · ${f.ligacao}`);
lista('Rotas (telas) que carregam o código afetado', out.rotas, r => `${r.rota} (nível ${r.nivel})`);
lista('Integrações que passam por aqui', out.integracoes, i => `${i.id} [${i.estado}] ${i.nome}`);
lista('Personalizações ligadas', out.personalizacoes, x => `${x.id} ${x.nome}`);
lista('Problemas abertos nesses arquivos (auditorias)', out.problemasAbertos, x => `${x.id} [${x.prioridade}] ${x.resumo}`);
lista('Chamadores diretos dos símbolos (estático)', out.chamadoresDiretos, x => x);
lista(`Arquivos afetados até ${PROF} nível(is) acima (estático)`, out.arquivosAfetados, x => `${x.arquivo} [nível ${x.nivel}; ${x.modulo || 'sem módulo'}]`);
L.push(`\n## Testes`);
L.push(`- diretos: ${out.testes.diretos.length ? `npx jest ${out.testes.diretos.join(' ')}` : 'nenhum teste importa os arquivos do alvo (lacuna)'}`);
if (out.testes.indiretos.length) L.push(`- indiretos (${out.testes.indiretos.length}): ${out.testes.indiretos.slice(0, LIM).join(' ')}${out.testes.indiretos.length > LIM ? ' …' : ''}`);
L.push('- telas da web no CI: testes-web/telas.js abre todas as rotas (roda na regressão completa)');
lista('Citações por texto fora do grafo (sem garantia)', out.porTexto, x => x);
lista('Documentos a revisar no mesmo PR', out.docsAAtualizar, x => x);
L.push('\nLimites: o grafo vê import e chamada pelo nome; não vê navegação por string (router.push), regras do banco (gatilhos, RLS, cron) nem efeitos no servidor. Veja docs/product/banco.md.');
L.push(`> ${LIMITES}`);
console.log(L.join('\n'));
