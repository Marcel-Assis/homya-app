#!/usr/bin/env node
/* npm run context -- <consulta> [opções]
   Responde "o que eu preciso ler para mexer nisso?" sem abrir o repositório inteiro. A consulta pode ser:
   um módulo (dieta), uma funcionalidade (compras.finalizar), um apelido ("registro de água", "financas.pagamento"),
   texto livre ("erro ao finalizar compra"), um problema (IA-079, F-001), uma oportunidade (EVO-…), uma decisão (DEC-…),
   uma personalização (P-…), uma integração (I02), uma rota (/compras), um arquivo, um símbolo, uma tabela ou uma função do banco.
   Opções:
     --profundidade 0|1|2  0 = só onde ler; 1 (padrão) = os 10 blocos do produto + o código; 2 = mais dependências e chamadores
     --limite N            itens por bloco (padrão 8; o resto vira "+N")
     --codigo              imprime o código dos símbolos principais (só os trechos, pelas linhas do índice)
     --json                saída para máquina
     --salvo               usa o índice salvo em docs/index em vez de montar na hora
     --compacto            só o essencial para um ponto já localizado (também automático para "arquivo.tsx:123")
   Frase da tela ou mensagem de erro: as linhas exatas (texto da interface e texto literal no código) vêm primeiro. */
const path = require('path');
const B = require('./lib/base');
const { base, resolver, foco, codigoDasFuncs, citacoesNoCodigo, alternativas, LIMITES } = require('./lib/consulta');

const args = process.argv.slice(2);
const opt = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};
const tem = n => args.includes(`--${n}`);
const consulta = args.filter((a, i) => !a.startsWith('--') && !['--profundidade', '--limite'].includes(args[i - 1])).join(' ');
const PROF = Number(opt('profundidade', 1));
const LIM = Number(opt('limite', 8));
if (!consulta) {
  console.log('Uso: npm run context -- <consulta> [--profundidade 0|1|2] [--limite N] [--codigo] [--json] [--salvo]\nEx.: npm run context -- dieta | compras.finalizar | "registro de água" | IA-079');
  process.exit(2);
}
const b = base({ salvo: tem('salvo') });
const achados = resolver(consulta);
const out = { consulta, avisos: [], achados: achados.slice(0, 10).map(a => ({ tipo: a.tipo, id: a.item.id, nome: a.item.nome || a.item.resumo || a.item.titulo, pontos: Math.round(a.pontos * 10) / 10, por: a.por })) };
if (!achados.length) {
  out.avisos.push('Nada encontrado nos catálogos, nos nomes de símbolos nem nas rotas. Tente um termo do dia a dia, um id (compras.finalizar) ou grep no código.');
  const cit = citacoesNoCodigo(consulta, 10);
  if (cit.length) out.porTexto = cit;
  imprimir(out);
  process.exit(1);
}

const principal = achados[0];
const EXATOS = ['linha', 'texto-da-tela', 'trecho-no-codigo'];
/* outras leituras: símbolos homônimos, frase que aparece em mais de um lugar, módulo × funcionalidade */
out.alternativas = alternativas(achados).filter(a => !(EXATOS.includes(principal.tipo) && EXATOS.includes(a.tipo))).slice(0, LIM).map(a => ({ tipo: a.tipo, id: a.item.id, por: a.por }));
if (out.alternativas.length && principal.tipo === 'simbolo' && out.alternativas.some(a => a.tipo === 'simbolo'))
  out.avisos.push(`Símbolo homônimo: "${consulta}" existe em ${out.alternativas.filter(a => a.tipo === 'simbolo').length + 1} arquivos. Mostrando ${principal.item.id}; para outro, consulte por arquivo#Nome.`);

/* modo compacto: o ponto já está localizado; só o símbolo que o contém, quem o cataloga, os problemas e os testes */
if (tem('compacto') || principal.tipo === 'linha') {
  const arq = principal.item.arquivo || principal.item.id.split('#')[0];
  const cm = b.ix.codeMap[arq];
  const de = principal.item.de || principal.item.s?.de || 1;
  const ate = principal.item.ate || principal.item.s?.ate || de;
  const dono = principal.item.s || (cm?.simbolos || []).filter(x => x.de <= de && x.ate >= ate).sort((x, y) => x.ate - x.de - (y.ate - y.de))[0];
  const nomeDono = dono ? `${arq}#${dono.nome}` : arq;
  const cat = [...b.funcs, ...b.pers].filter(f => [...(f.simbolos || []), ...(f.arquivos || [])].some(r => r === arq || r.split('#')[0] === arq));
  const L = [`# ${consulta} (compacto)`];
  L.push(`Leia: ${arq}:${dono ? `${dono.de}-${dono.ate} (${dono.nome}${dono.doc ? ` — ${dono.doc.slice(0, 90)}` : ''})` : de}${cm ? ` · arquivo com ${cm.linhas} linhas, módulo ${cm.modulo || '?'}` : ''}`);
  L.push(`Catalogado em: ${cat.map(f => f.id + ([...(f.simbolos || [])].includes(nomeDono) ? ' (este símbolo)' : '')).join(', ') || 'nenhuma funcionalidade cita este arquivo'}`);
  const probs = b.probs.filter(pr => pr.estado_na_main !== 'refutado' && (pr.arquivos || []).includes(arq));
  L.push(`Problemas que citam o arquivo: ${probs.map(pr => `${pr.id} [${pr.prioridade_original}]`).join(', ') || 'nenhum'}`);
  const chs = dono ? (b.ix.chamadores[`${arq}#${dono.nome.split('.')[0]}`] || []) : [];
  L.push(`Chamadores estáticos de ${dono ? dono.nome : 'arquivo'}: ${chs.slice(0, LIM).join(', ') || 'nenhum pelo índice'}${chs.length > LIM ? ` … +${chs.length - LIM}` : ''}`);
  const ts = b.ix.testMap.porArquivo[arq] || [];
  L.push(`Testes que importam o arquivo: ${ts.join(', ') || 'nenhum'}${ts.length ? `  →  npx jest ${ts.join(' ')}` : ''}`);
  if (out.alternativas.length) L.push(`Outras leituras: ${out.alternativas.map(a => a.id).join(' · ')}`);
  L.push(`Antes de mudar: npm run impact -- ${nomeDono}`);
  L.push(`> ${LIMITES}`);
  if (tem('json')) console.log(JSON.stringify({ consulta, compacto: L }, null, 1));
  else console.log(L.join('\n'));
  process.exit(0);
}

const { modulos, funcs } = foco(achados);
if (modulos.length > 1 && achados.filter(a => a.tipo === 'modulo').length > 1) {
  const [m1, m2] = modulos;
  out.avisos.push(`Consulta ambígua: casa com mais de um módulo (${modulos.slice(0, 4).join(', ')}). Mostrando ${m1}; para outro, consulte pelo id (ex.: npm run context -- ${m2}).`);
}
/* o item pedido por id (problema, decisão, oportunidade, integração, personalização) aparece inteiro no alto */
if (['problema', 'decisao', 'oportunidade', 'integracao', 'personalizacao'].includes(principal.tipo) && principal.pontos >= 100) {
  const { __arquivo, ...resto } = principal.item;
  out.item = { tipo: principal.tipo, catalogo: __arquivo, ...resto };
}
const modId = modulos[0] || principal.item.modulo || null;
const mod = b.mods.find(m => m.id === modId);
out.modulo = mod ? { id: mod.id, nome: mod.nome, doc: mod.doc } : null;

/* itens ligados: pela funcionalidade (documentado), pelo módulo, pelo arquivo */
const idsF = new Set(funcs.map(f => f.id));
const arqsF = new Set(funcs.flatMap(f => [...(f.simbolos || []).map(s => s.split('#')[0]), ...(f.arquivos || [])]));
const doMod = it => (it.modulos ? it.modulos.includes(modId) : it.modulo === modId);
const porArquivo = it => (it.arquivos || []).some(a => arqsF.has(a));
const corta = (l, f) => ({ total: l.length, itens: l.slice(0, LIM).map(f) });

const funcsMostrar = funcs.length ? funcs : b.funcs.filter(f => f.modulo === modId);
out.funcionalidades = corta(funcsMostrar, f => ({ id: f.id, nome: f.nome, estado: f.estado, onde: f.onde, plano: f.plano, plataforma: f.plataforma, descricao: f.descricao }));
out.regras = corta(
  funcsMostrar.flatMap(f => [
    ...(f.regras || []).map(r => `${f.id}: ${B.textoRegra(r)}${typeof r === 'string' ? ' (sem evidência)' : ''}`),
    ...(!(f.regras || []).length && f.regras_estado && f.regras_estado !== 'nos-filhos' ? [`${f.id}: (regras ${f.regras_estado}: leia o código das linhas abaixo)`] : []),
  ]),
  x => x,
);
out.personalizacoes = corta(b.pers.filter(p => (p.funcionalidades || []).some(f => idsF.has(f)) || p.modulo === modId), p => ({ id: p.id, nome: p.nome, padrao: p.padrao, guardado: p.guardado, escopo: p.escopo }));
const simsF = new Set(funcsMostrar.flatMap(f => f.simbolos || []));
const integ = b.integ.filter(i => funcsMostrar.some(f => (f.integracoes || []).includes(i.id)) || [i.origem, i.destino].includes(modId) || (i.simbolos || []).some(s => simsF.has(s)));
out.integracoes = corta(integ.filter(i => i.estado !== 'proposta'), i => ({ id: i.id, nome: i.nome, de: i.origem, para: i.destino, como: i.como }));
const probs = b.probs.filter(p => funcsMostrar.some(f => (f.problemas || []).includes(p.id)) || porArquivo(p) || (p.modulos || []).slice(0, 1).includes(modId));
const abertos = probs.filter(p => p.estado_na_main !== 'refutado').sort((x, y) => String(x.prioridade_original).localeCompare(String(y.prioridade_original)));
const curto = (t, n = 220) => (t && t.length > n ? `${t.slice(0, n - 1)}…` : t);
out.problemas = corta(abertos, p => ({ id: p.id, prioridade: p.prioridade_original, estado: p.estado_na_main, validacao: p.validacao_codex, resumo: curto(p.resumo) }));
/* cada oportunidade cai num bloco só: roadmap > lacuna competitiva > melhoria de auditoria > nova integração > outras */
const evo = b.evo.filter(o => (o.modulos || [])[0] === modId || porArquivo(o));
const blocoDe = o => {
  if (/^EVO-ROAD-/.test(o.id) || ['planejada', 'aprovada', 'em implementação'].includes(o.estado)) return 'roadmap';
  if (o.tipo === 'paridade-competitiva' || (o.concorrentes || []).length) return 'lacuna';
  if (/^EVO-(IA|F|P)-/.test(o.id)) return 'melhoria';
  if (/^EVO-INT-/.test(o.id) || (o.temas || []).includes('integracao')) return 'integracao';
  return 'outra';
};
const ev = k => evo.filter(o => blocoDe(o) === k);
const fmtEvo = o => ({ id: o.id, titulo: curto(o.titulo, 140), concorrentes: o.concorrentes, prioridade: o.prioridade_sugerida, estado: o.estado });
out.lacunasCompetitivas = corta(ev('lacuna'), fmtEvo);
out.melhoriasDasAuditorias = corta([...ev('melhoria'), ...ev('outra')], fmtEvo);
out.novasIntegracoes = corta([...integ.filter(i => i.estado === 'proposta').map(i => ({ id: i.id, titulo: i.nome, estado: 'proposta' })), ...ev('integracao').map(fmtEvo)], x => x);
const palavrasDoMod = [...new Set([...(mod?.termos || []), mod?.nome].filter(t => t && t.length >= 5).map(B.normal))];
const citaMod = t => palavrasDoMod.some(w => new RegExp(`\\b${w}\\b`).test(B.normal(t)));
out.decisoes = corta(b.decs.filter(d => (d.modulos || []).includes(modId) || citaMod(d.texto)), d => ({ id: d.id, quem: d.quem, datas: d.datas, texto: curto(d.texto, 260), fonte: d.fonte }));
out.roadmap = corta(ev('roadmap'), fmtEvo);

/* código: onde ler, com linhas */
const cod = codigoDasFuncs(funcsMostrar);
if (principal.tipo === 'arquivo' || principal.tipo === 'simbolo') {
  const arq = principal.item.arquivo || principal.item.id.split('#')[0];
  /* o símbolo pedido vem primeiro, mesmo quando o arquivo dele já entrou por uma funcionalidade */
  const i = cod.findIndex(c => c.arq === arq);
  const e = i >= 0 ? cod.splice(i, 1)[0] : { arq, simbolos: new Map(), funcs: new Set() };
  if (principal.item.s) e.simbolos = new Map([[principal.item.s.nome, principal.item.s], ...[...e.simbolos].filter(([n]) => n !== principal.item.s.nome)]);
  cod.unshift(e);
}
/* o que o próprio item cita (os arquivos do problema, os símbolos da integração) vem primeiro */
if (out.item) {
  for (const ref of [...(out.item.simbolos || []), ...(out.item.arquivos || [])].reverse()) {
    const arq = ref.split('#')[0];
    if (!b.ix.codeMap[arq]) continue;
    const i = cod.findIndex(c => c.arq === arq);
    const e = i >= 0 ? cod.splice(i, 1)[0] : { arq, simbolos: new Map(), funcs: new Set() };
    const nome = ref.split('#')[1];
    const s = nome && b.ix.codeMap[arq].simbolos.find(x => x.nome === nome.split('.')[0]);
    if (s) e.simbolos.set(s.nome, s);
    cod.unshift(e);
  }
}
/* frase da tela ou texto literal do código: as linhas exatas vêm primeiro */
if (EXATOS.includes(principal.tipo)) {
  const exatos = achados.filter(a => EXATOS.includes(a.tipo));
  out.exatos = corta(exatos, a => ({ onde: a.item.id, por: a.por, texto: a.item.texto }));
  for (const a of exatos.slice(0, LIM).reverse()) {
    const arq = a.item.arquivo;
    const i = cod.findIndex(c => c.arq === arq);
    const e = i >= 0 ? cod.splice(i, 1)[0] : { arq, simbolos: new Map(), funcs: new Set() };
    e.trechos = [...(e.trechos || []), { de: a.item.de, ate: a.item.ate }];
    e.citado = true;
    cod.unshift(e);
  }
}
/* problema: os trechos que o texto dele cita ("Registrar.tsx 1158–1161", "[Item.tsx L166]") vêm primeiro, com as linhas;
   do resto, só 3 arquivos (o problema é pontual; a funcionalidade inteira fica para --limite maior) */
if (principal.tipo === 'problema' && out.item) {
  const txt = `${out.item.resumo || ''} ${out.item.validacao_evidencia || ''} ${out.item.nota || ''}`;
  const porNome = new Map();
  for (const p of Object.keys(b.ix.codeMap)) if (p.startsWith('src/')) porNome.set(path.basename(p), [...(porNome.get(path.basename(p)) || []), p]);
  const citados = [];
  for (const m of txt.matchAll(/([\w.-]+\.tsx?)\s*(?::|L)?\s*(\d+)?(?:\s*[–-]\s*(\d+))?/g)) {
    /* nome repetido (compras/Registrar.tsx e eu/Registrar.tsx): fica o que tem a linha citada, depois o do módulo do problema */
    let cands = (porNome.get(m[1]) || []).filter(c => !m[3] || b.ix.codeMap[c].linhas >= Number(m[3]));
    if (cands.length > 1) cands = cands.filter(c => (out.item.arquivos || []).includes(c) || (out.item.modulos || []).some(md => (b.ix.codeMap[c].modulo || '').split('.')[0] === md.split('.')[0]));
    const arq = cands.length === 1 ? cands[0] : null;
    if (!arq) continue;
    citados.push({ arq, de: m[2] ? Number(m[2]) : null, ate: m[3] ? Number(m[3]) : m[2] ? Number(m[2]) : null });
  }
  const ordem = [...new Set(citados.map(c => c.arq))];
  for (const arq of ordem.reverse()) {
    const i = cod.findIndex(c => c.arq === arq);
    const e = i >= 0 ? cod.splice(i, 1)[0] : { arq, simbolos: new Map(), funcs: new Set() };
    e.trechos = citados.filter(c => c.arq === arq && c.de);
    e.citado = true;
    cod.unshift(e);
  }
  const fixos = cod.filter(c => c.citado || (out.item.arquivos || []).includes(c.arq));
  const resto = cod.filter(c => !fixos.includes(c)).slice(0, 3);
  cod.splice(0, cod.length, ...fixos, ...resto);
}
const tabelas = new Set();
const rpcs = new Set();
const maxCod = PROF === 0 ? LIM : LIM * 2;
if (cod.length > maxCod) out.avisos.push(`Código cortado: ${maxCod} de ${cod.length} arquivos (use --limite ${Math.ceil(cod.length / (PROF === 0 ? 1 : 2))} para todos).`);
out.codigo = cod.slice(0, maxCod).map(c => {
  const cm = b.ix.codeMap[c.arq];
  const lista = c.simbolos.size ? [...c.simbolos.values()] : (cm?.simbolos || []).filter(x => x.exp && x.tipo !== 'tipo').map(x => ({ ...x, de: x.de, ate: x.ate }));
  const ss = lista.map(s => {
    Object.keys(s.tabelas || {}).forEach(t => tabelas.add(t));
    (s.rpcs || []).forEach(r => rpcs.add(r));
    return { nome: s.nome, linhas: s.ate ? `${s.de}-${s.ate}` : `${s.de}`, doc: s.doc };
  });
  /* símbolo que contém cada trecho citado, para ler o trecho com o contexto mínimo */
  const trechos = (c.trechos || []).map(t => {
    const dono = (cm?.simbolos || []).filter(x => x.de <= t.de && x.ate >= t.ate).sort((x, y) => x.ate - x.de - (y.ate - y.de))[0];
    return { linhas: t.de === t.ate ? `${t.de}` : `${t.de}-${t.ate}`, dentro: dono ? `${dono.nome} :${dono.de}-${dono.ate}` : null };
  });
  return { arquivo: c.arq, linhas: cm?.linhas, resumo: cm?.resumo, trechos, simbolos: c.citado && !c.simbolos.size ? [] : ss, testes: b.ix.testMap.porArquivo[c.arq] || [] };
});
out.banco = { tabelas: [...tabelas].sort(), funcoes: [...rpcs].sort() };
if (principal.tipo === 'tabela' || principal.tipo === 'funcao-banco') {
  const t = (principal.tipo === 'tabela' ? b.ix.dbMap.tabelas : b.ix.dbMap.funcoes)[principal.item.id];
  out.banco.usadoPor = t.usadoPor;
}
out.testes = [...new Set(out.codigo.flatMap(c => c.testes))].sort();
const rotas = Object.entries(b.ix.rotas).filter(([p]) => cod.some(c => c.arq === p)).map(([, r]) => r.rota);
out.rotas = rotas;
if (PROF >= 2) {
  out.dependencias = out.codigo.slice(0, LIM).map(c => ({ arquivo: c.arquivo, importa: (b.ix.dep.arquivos[c.arquivo]?.importa || []).filter(x => x.startsWith('src/')), importadoPor: b.ix.dep.arquivos[c.arquivo]?.importadoPor || [] }));
  out.chamadores = Object.fromEntries(out.codigo.flatMap(c => c.simbolos.map(s => [`${c.arquivo}#${s.nome}`, (b.ix.chamadores[`${c.arquivo}#${s.nome.split('.')[0]}`] || []).slice(0, LIM)])));
  out.porTexto = rotas.flatMap(r => citacoesNoCodigo(`'${r}`, 6).map(x => `${r} ← ${x}`));
}
if (tem('codigo')) {
  out.trechos = out.codigo.slice(0, 3).flatMap(c =>
    c.simbolos.slice(0, 2).map(s => {
      const [de, ate] = s.linhas.split('-').map(Number);
      const linhas = B.lerTexto(c.arquivo).split('\n');
      const fim = Math.min(ate || de + 30, de + 60);
      return { onde: `${c.arquivo}:${de}-${fim}`, texto: linhas.slice(de - 1, fim).join('\n') };
    }),
  );
}
if (!funcs.length && !mod) out.avisos.push('A consulta não casou com uma funcionalidade catalogada; o que segue vem só do código e pode estar incompleto.');
if (!b.ix.salvo) out.avisos.push('Índice montado agora a partir do código (dependências estáticas). Ligações por texto (router.push, nomes em string) aparecem só com --profundidade 2.');
imprimir(out);

function imprimir(o) {
  if (tem('json')) return console.log(JSON.stringify(o, null, 1));
  const L = [];
  const h = t => L.push(`\n## ${t}`);
  const bloco = (titulo, x, fmt) => {
    if (!x || !x.total) return;
    h(`${titulo} (${x.total})`);
    x.itens.forEach(i => L.push(`- ${fmt(i)}`));
    if (x.total > x.itens.length) L.push(`- … +${x.total - x.itens.length} (use --limite ${x.total})`);
  };
  L.push(`# Contexto: "${o.consulta}"${o.modulo ? ` → módulo ${o.modulo.id} (${o.modulo.nome}; doc: ${o.modulo.doc})` : ''}`);
  for (const a of o.avisos) L.push(`> ${a}`);
  if (o.item) {
    h(`${o.item.tipo} ${o.item.id} (de ${o.item.catalogo})`);
    for (const [k, v] of Object.entries(o.item)) if (!['tipo', 'id', 'catalogo'].includes(k)) L.push(`- ${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`);
  }
  if (o.achados.length) L.push(`Achados: ${o.achados.slice(0, 5).map(a => `${a.tipo} ${a.id} (${a.por})`).join(' · ')}`);
  if (o.alternativas && o.alternativas.length) L.push(`Outras leituras (consulte pelo id para escolher): ${o.alternativas.map(a => `${a.tipo} ${a.id}`).join(' · ')}`);
  if (o.exatos && o.exatos.total) {
    h(`Linhas exatas (${o.exatos.total})`);
    o.exatos.itens.forEach(x => L.push(`- ${x.onde} (${x.por})${x.texto ? `: "${String(x.texto).slice(0, 100)}"` : ''}`));
    if (o.exatos.total > o.exatos.itens.length) L.push(`- … +${o.exatos.total - o.exatos.itens.length} (use --limite ${o.exatos.total})`);
  }
  if (PROF >= 1 && o.funcionalidades) {
    bloco('1. Funcionalidades', o.funcionalidades, f => `${f.id} — ${f.nome} [${f.estado || '?'}]${f.onde ? ` · ${f.onde}` : ''}${f.plano ? ` · plano: ${f.plano}` : ''}${f.plataforma ? ` · ${f.plataforma}` : ''}`);
    bloco('2. Regras de negócio', o.regras, x => x);
    bloco('3. Personalizações', o.personalizacoes, p => `${p.id} — ${p.nome} (padrão: ${p.padrao || '?'}; ${p.escopo || '?'}; ${p.guardado || '?'})`);
    bloco('4. Integrações (existentes)', o.integracoes, i => `${i.id} ${i.de} → ${i.para}: ${i.nome}`);
    bloco('5. Problemas conhecidos (auditorias, estado na main)', o.problemas, p => `${p.id} [${p.prioridade}; ${p.estado}${p.validacao ? `; Codex: ${p.validacao}` : ''}] ${p.resumo}`);
    bloco('6. Lacunas competitivas', o.lacunasCompetitivas, x => `${x.id} [${x.estado}] ${x.titulo}${x.concorrentes ? ` (${x.concorrentes.join(', ')})` : ''}`);
    bloco('7. Melhorias das auditorias', o.melhoriasDasAuditorias, x => `${x.id} [${x.estado}${x.prioridade ? `; ${x.prioridade}` : ''}] ${x.titulo}`);
    bloco('8. Novas integrações propostas', o.novasIntegracoes, x => `${x.id} [${x.estado}] ${x.titulo}`);
    bloco('9. Decisões aprovadas', o.decisoes, d => `${d.id} (${d.quem}, ${(d.datas || []).join(', ')}) ${d.texto} — ${d.fonte}`);
    bloco('10. Roadmap', o.roadmap, x => `${x.id} [${x.estado}] ${x.titulo}`);
  }
  if (o.codigo) {
    h(`Onde ler o código (${o.codigo.length} arquivos; leia só as linhas)`);
    for (const c of o.codigo) {
      L.push(`- ${c.arquivo} (${c.linhas} linhas)${c.resumo ? ` — ${c.resumo.slice(0, 120)}` : ''}`);
      for (const t of c.trechos || []) L.push(`    trecho exato :${t.linhas}${t.dentro ? ` (dentro de ${t.dentro})` : ''}`);
      for (const s of c.simbolos.slice(0, 6)) L.push(`    ${s.nome} :${s.linhas}${s.doc ? ` — ${s.doc.slice(0, 100)}` : ''}`);
      if (c.simbolos.length > 6) L.push(`    … +${c.simbolos.length - 6} símbolos`);
    }
  }
  if (o.rotas && o.rotas.length) L.push(`\nRotas: ${o.rotas.join(', ')}`);
  if (o.banco && (o.banco.tabelas.length || o.banco.funcoes.length)) L.push(`Banco (estático, pelos símbolos acima): tabelas ${o.banco.tabelas.join(', ') || '—'}; funções ${o.banco.funcoes.join(', ') || '—'}`);
  if (o.banco && o.banco.usadoPor) L.push(`Usado por: ${o.banco.usadoPor.slice(0, LIM * 2).join(' · ')}`);
  if (o.testes && o.testes.length) L.push(`Testes que importam esses arquivos: ${o.testes.join(', ')}  →  npx jest ${o.testes.join(' ')}`);
  if (o.dependencias) {
    h('Dependências (estáticas)');
    for (const d of o.dependencias) L.push(`- ${d.arquivo}: importa ${d.importa.length}, é importado por ${d.importadoPor.length}${d.importadoPor.length ? ` (${d.importadoPor.slice(0, 5).join(', ')}${d.importadoPor.length > 5 ? '…' : ''})` : ''}`);
  }
  if (o.porTexto && o.porTexto.length) {
    h('Citações por texto (sem garantia)');
    o.porTexto.forEach(x => L.push(`- ${x}`));
  }
  if (o.trechos) for (const t of o.trechos) L.push(`\n--- ${t.onde}\n${t.texto}`);
  L.push(`\n> ${LIMITES}`);
  console.log(L.join('\n'));
}
