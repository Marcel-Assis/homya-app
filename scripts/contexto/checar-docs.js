#!/usr/bin/env node
/* npm run docs:check — confere se a documentação ainda bate com o código. Sem rede.
   ERRO (sai com 1): catálogo que não abre, ID repetido, referência a arquivo, símbolo, módulo, problema ou integração que não
   existe, link quebrado nos documentos do produto.
   Também ERRO: ID fora dos espaços (importação ou manual), ID ordinal da importação sem registro, fonte que não é uma das
   fontes importadas (ou linha que não foi importada), relação de oportunidade/problema/decisão com ID que não existe.
   LACUNA (rota, janela ou arquivo de src/ sem funcionalidade; arquivo sem módulo; funcionalidade sem código; módulo sem documento):
   a que já existia está em docs/controle/divida-aceita.json e vira aviso (contada); a NOVA trava. A dívida só diminui:
   --gravar-divida regrava a lista (use quando pagar dívida, nunca para esconder lacuna nova).
   AVISO (não trava): índice salvo desatualizado (o índice gerado daria conflito entre PRs; quem mescla refaz com npm run index),
   ciclo de importação, caminho citado em texto que não existe.
   Opções: --json, --estrito (aviso também trava), --sem-avisos (só os erros), --detalhar (lista cada item da dívida aceita). */
const fs = require('fs');
const path = require('path');
const B = require('./lib/base');
const { montar, conteudos, NOMES, lerCatalogo } = require('./lib/indice');

const args = process.argv.slice(2);
const JSON_OUT = args.includes('--json');
const ESTRITO = args.includes('--estrito');
const SEM_AVISOS = args.includes('--sem-avisos');
const DETALHAR = args.includes('--detalhar');
const GRAVAR_DIVIDA = args.includes('--gravar-divida');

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

/* fontes: "branch:caminho#Lnn (seção)" de uma das fontes importadas (docs/evolution/rastreabilidade) e linha que foi importada */
const fontes = new Map();
{
  const R = 'docs/evolution/rastreabilidade';
  if (B.existe(`${R}/README.md`))
    for (const m of B.lerTexto(`${R}/README.md`).matchAll(/`([^`:]+:[^`]+)` \|[^\n]*\]\(([^)]+)\)/g)) {
      const linhas = new Set([...B.lerTexto(`${R}/${m[2]}`).matchAll(/^\| (\d+) \|/gm)].map(x => Number(x[1])));
      fontes.set(m[1], linhas);
    }
  for (const f of ['main:CLAUDE.md', 'main:LEIA-ME.md']) fontes.set(f, null);
}
function confereFonte(f, onde) {
  if (!f) return;
  const m = String(f).match(/^([\w./-]+):([^#\s]+)(?:#L(\d+))?/);
  if (!m) return erro('fonte', onde, `fonte fora do formato branch:caminho#Lnn: ${f}`);
  const k = `${m[1]}:${m[2]}`;
  if (!fontes.has(k)) return erro('fonte', onde, `fonte que não é uma das importadas: ${k}`);
  const linhas = fontes.get(k);
  if (m[3] && linhas && !linhas.has(Number(m[3]))) erro('fonte', onde, `linha ${m[3]} de ${k} não é um trecho importado (ver a rastreabilidade)`);
}

/* símbolo "arquivo#Nome", "arquivo#Pai.filho" (interna indexada) ou "arquivo#Hook.membro" (membro indexado do hook):
   só vale o que o índice conhece; ocorrência no texto do arquivo não basta (revisão do Marcel, 24/11) */
function confereSimbolo(ref, onde) {
  const [arq, nome] = ref.split('#');
  if (!B.existe(arq)) return erro('arquivo', onde, `arquivo não existe: ${arq} (em ${ref})`);
  if (!nome) return;
  const cm = ix.codeMap[arq];
  if (!cm) return aviso('fora-do-indice', onde, `${arq} não é código indexado`);
  const nomes = new Set(cm.simbolos.map(s => s.nome));
  if (nomes.has(nome)) return;
  erro('simbolo', onde, `símbolo não existe no índice: ${ref}${nome.includes('.') && nomes.has(nome.split('.')[0]) ? ' (o pai existe; o membro não)' : ''}`);
}
const conferirRefs = (it, onde) => {
  for (const s of it.simbolos || []) confereSimbolo(s, onde);
  for (const a of it.arquivos || []) if (!B.existe(a) && !a.includes('*')) erro('arquivo', onde, `arquivo não existe: ${a}`);
  for (const p of it.problemas || []) if (!idsProb.has(p)) erro('problema', onde, `problema não existe: ${p}`);
  for (const i of it.integracoes || []) if (!idsInteg.has(i)) erro('integracao', onde, `integração não existe: ${i}`);
  for (const o of [it.oportunidades || [], it.oportunidade || []].flat()) if (!idsEvo.has(o)) erro('oportunidade', onde, `oportunidade não existe: ${o}`);
  for (const t of [it.testes || []].flat()) if (!/^(__tests__|testes-web)\//.test(t) || !B.existe(t)) erro('teste', onde, `teste não existe (ou fora de __tests__/testes-web): ${t}`);
  for (const f of [it.funcionalidades || []].flat()) if (!idsFunc.has(f)) erro('funcionalidade', onde, `funcionalidade não existe: ${f}`);
};

/* regras: o estado é explícito; "lido-no-codigo" exige evidência que existe em cada regra (revisão do Marcel, 24/11, ponto 4) */
function conferirRegras(f, onde) {
  const rs = f.regras || [];
  if (!B.ESTADOS_REGRAS.includes(f.regras_estado)) return erro('regras', onde, `regras_estado ausente ou desconhecido (${f.regras_estado}); use ${B.ESTADOS_REGRAS.join(', ')}`);
  const comEv = rs.filter(r => B.evidencias(r).length);
  for (const r of rs) {
    if (r && typeof r === 'object' && !r.regra) erro('regras', onde, 'regra sem o texto (campo regra)');
    for (const e of B.evidencias(r)) {
      if (/^DEC-(M-)?\d{3}$/.test(e)) { if (!todosIds.has(e)) erro('regras', onde, `evidência: decisão não existe: ${e}`); }
      else if (e.includes('#')) confereSimbolo(e, onde);
      else if (!B.existe(e)) erro('regras', onde, `evidência não existe: ${e}`);
    }
  }
  const est = f.regras_estado;
  if (est === 'lido-no-codigo' && (!rs.length || comEv.length < rs.length)) erro('regras', onde, `lido-no-codigo exige regras e evidência em todas (${comEv.length} de ${rs.length})`);
  if (est === 'parcial' && !comEv.length) erro('regras', onde, 'parcial sem nenhuma regra com evidência (use nao-verificado)');
  if (est === 'nao-verificado' && comEv.length) erro('regras', onde, 'nao-verificado, mas há regra com evidência (use parcial ou lido-no-codigo)');
  if (est === 'nos-filhos' && !grupos.funcionalidade.some(x => x.id.startsWith(f.id + '.'))) erro('regras', onde, 'nos-filhos sem funcionalidade filha');
}

for (const f of grupos.funcionalidade) {
  const onde = `${f.__arquivo} ${f.id}`;
  if (!f.modulo || !idsModulo.has(f.modulo)) erro('modulo', onde, `módulo desconhecido: ${f.modulo}`);
  conferirRefs(f, onde);
  const pai = f.id.includes('.') ? f.id.slice(0, f.id.lastIndexOf('.')) : null;
  if (pai && !idsFunc.has(pai) && !idsModulo.has(pai)) aviso('pai', onde, `o pai ${pai} não está catalogado`);
  if (!(f.simbolos || []).length && !(f.arquivos || []).length && f.estado !== 'proposta' && f.estado !== 'removida') aviso('sem-codigo', onde, 'funcionalidade sem símbolo nem arquivo');
  conferirRegras(f, onde);
}
/* cobertura pelo conector e pela Mya (Gus 14/12/2026, DEC-M-204): toda funcionalidade diz se o conector cobre (mcp.estado), com os
   blocos que existem de verdade; parcial, pendente e fora dizem o motivo. Funcionalidade nova sem o campo trava o CI. */
const BLOCOS_MCP = new Set();
{
  const dir = path.join(B.RAIZ, 'supabase', 'functions', 'homya-mcp');
  if (fs.existsSync(dir))
    for (const a of fs.readdirSync(dir).filter(x => x.endsWith('.ts')))
      for (const m of fs.readFileSync(path.join(dir, a), 'utf8').matchAll(/\bname:\s*["']([a-z_]+)["']/g)) BLOCOS_MCP.add(m[1]);
}
const ESTADOS_MCP = ['coberto', 'parcial', 'pendente', 'fora'];
for (const f of grupos.funcionalidade) {
  if (f.estado === 'removida') continue;
  const onde = `${f.__arquivo} ${f.id}`;
  const m = f.mcp;
  if (!m || typeof m !== 'object' || !ESTADOS_MCP.includes(m.estado)) {
    erro('mcp', onde, `sem o campo mcp (estado: ${ESTADOS_MCP.join(' | ')}): diga se o conector e a Mya cobrem esta funcionalidade (docs/product/mcp-conector.md)`);
    continue;
  }
  if (m.estado !== 'coberto' && !(typeof m.motivo === 'string' && m.motivo.trim())) erro('mcp', onde, `mcp ${m.estado} sem motivo`);
  for (const b of m.blocos || []) if (BLOCOS_MCP.size && !BLOCOS_MCP.has(b)) erro('mcp', onde, `bloco do conector não existe: ${b}`);
}
for (const it of grupos.integracao) {
  const onde = `${it.__arquivo} ${it.id}`;
  for (const m of [it.origem, it.destino].flat()) if (m && !idsModulo.has(m)) erro('modulo', onde, `módulo desconhecido: ${m}`);
  conferirRefs(it, onde);
  if (it.estado === 'existente' && !(it.simbolos || []).length) aviso('sem-codigo', onde, 'integração existente sem símbolo');
  /* integração que existe diz, campo a campo, o que foi lido no código (revisão do Marcel, 24/11, ponto 4): vazio não é "não tem" */
  if (it.estado !== 'proposta') {
    const v = it.verificacao || {};
    for (const k of ['como', 'gatilho', 'falha', 'offline', 'desfazer']) {
      if (!['lido', 'parcial', 'nao-verificado', 'nao-se-aplica'].includes(v[k])) erro('verificacao', onde, `verificacao.${k} ausente ou desconhecida (${v[k]})`);
      else if ((v[k] === 'lido' || v[k] === 'parcial') && !it[k]) erro('verificacao', onde, `verificacao.${k} = ${v[k]}, mas o campo ${k} está vazio`);
      else if (v[k] === 'nao-verificado' && it[k]) erro('verificacao', onde, `${k} escrito, mas verificacao.${k} = nao-verificado`);
    }
  }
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
for (const p of grupos.problema) {
  const onde = `${p.__arquivo} ${p.id}`;
  conferirRefs({ oportunidade: p.oportunidade, testes: p.testes }, onde);
  if (p.equivale_a && !idsProb.has(p.equivale_a)) erro('problema', onde, `equivale_a não existe: ${p.equivale_a}`);
  confereFonte(p.fonte, onde);
}
for (const o of grupos.oportunidade) {
  const onde = `${o.__arquivo} ${o.id}`;
  for (const m of o.modulos || []) if (!idsModulo.has(m)) erro('modulo', onde, `módulo desconhecido: ${m}`);
  conferirRefs({ ...o, simbolos: o.simbolos, oportunidade: [] }, onde);
  if (o.problema && !idsProb.has(o.problema)) erro('problema', onde, `problema não existe: ${o.problema}`);
  if (o.integracao && !idsInteg.has(o.integracao) && !/^I\d{2}$/.test(o.integracao)) erro('integracao', onde, `integração não existe: ${o.integracao}`);
  for (const r of o.relacionadas || []) if (!todosIds.has(r) && !idsModulo.has(r)) erro('relacionada', onde, `relacionada não existe: ${r}`);
  for (const f of o.fontes || []) confereFonte(f, onde);
}
for (const d of grupos.decisao) {
  const onde = `${d.__arquivo} ${d.id}`;
  for (const m of d.modulos || []) if (!idsModulo.has(m)) erro('modulo', onde, `módulo desconhecido: ${m}`);
  if (d.id && /^DEC-\d{3}$/.test(d.id)) confereFonte(d.fonte, onde);
}

/* ---------- espaços de ID (importação × manual) e registro de IDs estáveis ---------- */
{
  const ESP = {
    problema: [/^(IA|F)-\d{3}$/, /^PRB-\d{3}$/],
    oportunidade: [/^EVO-(?!M-)[A-Z0-9]+-[A-Z0-9-]+$/, /^EVO-M-\d{3}$/],
    decisao: [/^DEC-\d{3}$/, /^DEC-M-\d{3}$/],
  };
  const regP = 'docs/evolution/importacao/ids.yaml';
  const registrados = new Set(B.existe(regP) ? Object.values(B.lerYaml(regP).ids || {}) : []);
  const ordinal = id => /^DEC-\d{3}$/.test(id) || (/^EVO-[A-Z0-9]+-\d{3}$/.test(id) && !/^EVO-(IA|F|P|INT|ROAD|M)-/.test(id));
  for (const [tipo, [imp, man]] of Object.entries(ESP))
    for (const it of grupos[tipo]) {
      if (!it.id) continue;
      const onde = `${it.__arquivo} ${it.id}`;
      if (!imp.test(it.id) && !man.test(it.id)) erro('id-espaco', onde, `${it.id} não segue o espaço da importação nem o manual (PRB-nnn, EVO-M-nnn, DEC-M-nnn)`);
      else if (ordinal(it.id) && !registrados.has(it.id)) erro('id-sem-registro', onde, `${it.id} está no espaço da importação, mas não no registro ${regP}: registro à mão usa o prefixo manual`);
    }
}

/* ---------- revisão dos trechos "sem proposta": cada decisão aponta para algo que existe ---------- */
{
  const revP = 'docs/evolution/importacao/revisao-sem-proposta.yaml';
  if (B.existe(revP)) {
    const gaps = B.existe('docs/controle/GAPS.md') ? B.lerTexto('docs/controle/GAPS.md') : '';
    for (const [k, d] of Object.entries(B.lerYaml(revP).trechos || {})) {
      const onde = `${revP} ${k}`;
      if (!['coberto', 'nova', 'contexto', 'lacuna', 'pendente'].includes(d.estado)) erro('revisao', onde, `estado desconhecido: ${d.estado}`);
      for (const i of d.ids || []) if (!todosIds.has(i)) erro('revisao', onde, `ID não existe: ${i}`);
      if ((d.estado === 'coberto' || d.estado === 'nova') && !(d.ids || []).length) erro('revisao', onde, `${d.estado} sem o ID que cobre`);
      if (d.estado === 'nova' && !(d.ids || []).some(i => /^EVO-M-\d{3}$/.test(i))) erro('revisao', onde, 'nova sem a oportunidade manual EVO-M-nnn');
      for (const g of String(d.nota || '').match(/\b[GD]\d+\b/g) || []) if (!new RegExp(`^\\| ${g} \\|`, 'm').test(gaps)) erro('revisao', onde, `lacuna ${g} não está em docs/controle/GAPS.md`);
      if (d.estado === 'lacuna' && !/\bG\d+\b/.test(d.nota || '')) erro('revisao', onde, 'lacuna sem o número em docs/controle/GAPS.md');
    }
  }
}

/* ---------- lacunas de cobertura: a antiga é dívida aceita (aviso), a nova trava ---------- */
const lacunas = [];
const lacuna = (tipo, onde, msg) => lacunas.push({ tipo, onde, msg });
for (const m of mods) if (!m.doc || !B.existe(m.doc)) lacuna('modulo-sem-doc', m.id, `documento ${m.doc || '(nenhum)'} não existe`);
for (const [p, c] of Object.entries(ix.codeMap)) if (!c.modulo) lacuna('sem-modulo', p, 'arquivo de código sem módulo em modulos.yaml');
/* como no COVERAGE.json (gerar-docs.js): funcionalidades e personalizações catalogam código */
const catalogam = [...grupos.funcionalidade, ...grupos.personalizacao];
const citado = new Set(catalogam.flatMap(f => [...(f.simbolos || []).map(s => s.split('#')[0]), ...(f.arquivos || [])]));
const citadoSim = new Set(catalogam.flatMap(f => (f.simbolos || []).flatMap(s => [s, `${s.split('#')[0]}#${(s.split('#')[1] || '').split('.')[0]}`])));
for (const [p, r] of Object.entries(ix.rotas)) if (!r.layout && !citado.has(p)) lacuna('rota-sem-funcionalidade', p, `rota ${r.rota} sem funcionalidade que a cite`);
for (const [p, c] of Object.entries(ix.codeMap)) {
  if (!p.startsWith('src/') || /banco\.tipos\.ts$/.test(p)) continue;
  if (!citado.has(p)) lacuna('arquivo-sem-funcionalidade', p, 'arquivo de src/ que nenhuma funcionalidade ou personalização cita (simbolos ou arquivos)');
  for (const s of c.simbolos)
    if (s.exp && s.tipo !== 'tipo' && /^(Janela|Pagina|Form|Escolher|Montar|Etapas$)/.test(s.nome) && !citadoSim.has(`${p}#${s.nome}`) && !(ix.rotas[p] && citado.has(p)) && (ix.chamadores[`${p}#${s.nome}`] || []).length && !p.startsWith('src/components/ui/'))
      lacuna('janela-sem-funcionalidade', `${p}#${s.nome}`, 'janela ou página usada que nenhuma funcionalidade cita pelo símbolo');
}
for (const f of grupos.funcionalidade) if (!(f.simbolos || []).length && !(f.arquivos || []).length && f.estado !== 'proposta' && f.estado !== 'removida') lacuna('sem-codigo', f.id, 'funcionalidade sem símbolo nem arquivo');
const DIVIDA = 'docs/controle/divida-aceita.json';
const chaveL = l => `${l.tipo} ${l.onde}`;
if (GRAVAR_DIVIDA) {
  fs.writeFileSync(B.abs(DIVIDA), `${JSON.stringify({ nota: 'Lacunas de cobertura que já existiam (aceitas como dívida). Gerado por npm run docs:check -- --gravar-divida; só deve diminuir. Lacuna nova trava o docs:check.', itens: lacunas.map(chaveL).sort() }, null, 1)}\n`);
  console.log(`${DIVIDA}: ${lacunas.length} lacunas aceitas.`);
  process.exit(0);
}
const aceitas = new Set(B.existe(DIVIDA) ? JSON.parse(B.lerTexto(DIVIDA)).itens : []);
const naDivida = lacunas.filter(l => aceitas.has(chaveL(l)));
for (const l of lacunas) if (!aceitas.has(chaveL(l))) erro(`lacuna-nova:${l.tipo}`, l.onde, `${l.msg} (catalogue no mesmo PR: docs/product/manutencao.md)`);
const atuais = new Set(lacunas.map(chaveL));
const pagas = [...aceitas].filter(k => !atuais.has(k));
if (naDivida.length) aviso('divida-aceita', DIVIDA, `${naDivida.length} lacunas antigas aceitas (${Object.entries(naDivida.reduce((a, x) => ((a[x.tipo] = (a[x.tipo] || 0) + 1), a), {})).map(([k, v]) => `${k} ${v}`).join(', ')})${DETALHAR ? `:\n  ${naDivida.map(chaveL).join('\n  ')}` : '; --detalhar lista cada uma'}`);
if (pagas.length) aviso('divida-paga', DIVIDA, `${pagas.length} lacunas da lista já foram resolvidas; rode npm run docs:check -- --gravar-divida para tirá-las: ${pagas.slice(0, 5).join('; ')}`);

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
