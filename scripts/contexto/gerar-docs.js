#!/usr/bin/env node
/* npm run docs:gerar — escreve docs/product/modulos/<modulo>.md a partir dos catálogos e do índice.
   Cada documento tem um trecho escrito à mão entre <!-- manual --> e <!-- /manual --> que este script preserva;
   o resto é gerado (não edite: mude o catálogo e rode de novo). --conferir só compara (sai com 1 se algum mudaria). */
const fs = require('fs');
const path = require('path');
const B = require('./lib/base');
const { base } = require('./lib/consulta');

const conferir = process.argv.includes('--conferir');
const b = base();
const ix = b.ix;
const PASTA = path.join(B.RAIZ, 'docs', 'product', 'modulos');
fs.mkdirSync(PASTA, { recursive: true });

const um = s => String(s ?? '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim();
const curto = (s, n) => (s && s.length > n ? `${s.slice(0, n - 1)}…` : s || '');
const link = (de, para) => path.relative(path.dirname(de), path.join(B.RAIZ, para)).split(path.sep).join('/');

const mudaram = [];
for (const m of b.mods) {
  const arq = path.join(B.RAIZ, m.doc);
  const antes = fs.existsSync(arq) ? fs.readFileSync(arq, 'utf8') : '';
  const manual = (antes.match(/<!-- manual -->\n?([\s\S]*?)<!-- \/manual -->/) || [])[1] ?? '_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._\n';
  const funcs = b.funcs.filter(f => f.modulo === m.id).sort((x, y) => x.id.localeCompare(y.id));
  const arquivos = Object.entries(ix.codeMap).filter(([, c]) => c.modulo === m.id).sort((x, y) => y[1].linhas - x[1].linhas);
  const idsF = new Set(funcs.map(f => f.id));
  const L = [];
  L.push(`# ${m.nome} (\`${m.id}\`)`, '');
  L.push(`> Gerado por \`npm run docs:gerar\` a partir de [modulos.yaml](${link(arq, 'docs/product/catalogos/modulos.yaml')}), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.`, '');
  L.push(`Palavras que levam aqui: ${(m.termos || []).join(', ') || '—'}. Consulta rápida: \`npm run context -- ${m.id}\`.`, '');
  L.push('## Notas (escritas à mão)', '', '<!-- manual -->', manual.trimEnd(), '<!-- /manual -->', '');

  if (funcs.length) {
    L.push(`## Funcionalidades (${funcs.length})`, '');
    L.push(`Catálogo: ${[...new Set(funcs.map(f => `[${path.basename(f.__arquivo)}](${link(arq, f.__arquivo)})`))].join(', ')}. Estado = o que existe no código; validação = o que comprova.`, '');
    L.push('| ID | Nome | Onde | Estado | Plano / plataforma |', '|---|---|---|---|---|');
    for (const f of funcs) {
      const nivel = f.id.split('.').length - (m.id.split('.').length);
      L.push(`| ${'· '.repeat(Math.max(0, nivel))}\`${f.id}\` | ${um(f.nome)} | ${um(f.onde) || '—'} | ${um(f.estado) || '?'}${f.validacao ? ` (${um(curto(f.validacao, 90))})` : ''} | ${um([f.plano, f.plataforma].filter(Boolean).join(' · ')) || 'todos'} |`);
    }
    L.push('');
    const comDesc = funcs.filter(f => f.descricao);
    if (comDesc.length) {
      L.push('### O que cada uma faz', '');
      for (const f of comDesc) L.push(`- **${f.nome}** (\`${f.id}\`): ${um(f.descricao)}${(f.aliases || []).length ? ` _Também: ${f.aliases.join(', ')}._` : ''}`);
      L.push('');
    }
    const regras = funcs.flatMap(f => (f.regras || []).map(r => `- ${um(B.textoRegra(r, false))} (\`${f.id}\`${B.evidencias(r).length ? `; evidência: ${B.evidencias(r).map(e => `\`${e}\``).join(', ')}` : '; sem evidência'})`));
    const estados = {};
    for (const f of funcs) estados[f.regras_estado || 'sem estado'] = (estados[f.regras_estado || 'sem estado'] || 0) + 1;
    L.push('### Regras', '', `Estado das regras das ${funcs.length} funcionalidades: ${Object.entries(estados).map(([k, v]) => `${v} ${k}`).join(', ')} (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).`, '');
    if (regras.length) L.push(...regras, '');
  }

  const pers = b.pers.filter(p => p.modulo === m.id || (p.funcionalidades || []).some(f => idsF.has(f)));
  if (pers.length) {
    L.push(`## Personalizações (${pers.length})`, '', '| ID | Nome | Padrão | Guardado | Escopo | Entre aparelhos |', '|---|---|---|---|---|---|');
    for (const p of pers) L.push(`| \`${p.id}\` | ${um(p.nome)} | ${um(p.padrao) || '—'} | ${um(p.guardado) || '—'} | ${um(p.escopo) || '—'} | ${um(p.entre_aparelhos) || '—'} |`);
    L.push('');
  }

  const integ = b.integ.filter(i => [i.origem, i.destino].includes(m.id) || funcs.some(f => (f.integracoes || []).includes(i.id)));
  if (integ.length) {
    L.push(`## Integrações (${integ.length})`, '', '| ID | De → para | Estado | Como |', '|---|---|---|---|');
    for (const i of integ) L.push(`| \`${i.id}\` | ${i.origem} → ${i.destino} | ${i.estado} | ${um(curto(i.como || i.invariante, 200))} |`);
    L.push('');
  }

  if (arquivos.length) {
    const linhas = arquivos.reduce((s, [, c]) => s + c.linhas, 0);
    L.push(`## Código (${arquivos.length} arquivos, ${linhas} linhas)`, '', 'Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).', '');
    L.push('| Arquivo | Linhas | Resumo | Símbolos exportados |', '|---|---|---|---|');
    for (const [p, c] of arquivos.slice(0, 40)) {
      const exp = c.simbolos.filter(s => s.exp && s.tipo !== 'tipo').map(s => s.nome);
      L.push(`| \`${p}\` | ${c.linhas} | ${um(curto(c.resumo, 110))} | ${um(curto(exp.join(', '), 160))} |`);
    }
    if (arquivos.length > 40) L.push(`| … | | +${arquivos.length - 40} arquivos | |`);
    L.push('');
    const tab = {};
    const fns = new Set();
    for (const [, c] of arquivos)
      for (const s of c.simbolos) {
        for (const [t, ops] of Object.entries(s.tabelas || {})) tab[t] = [...new Set([...(tab[t] || []), ...ops])];
        (s.rpcs || []).forEach(r => fns.add(r));
      }
    if (Object.keys(tab).length || fns.size) {
      L.push('## Banco (o que o código deste módulo lê e grava)', '');
      if (Object.keys(tab).length) L.push(`Tabelas: ${Object.entries(tab).sort().map(([t, o]) => `\`${t}\` (${o.sort().join(', ')})`).join(', ')}.`, '');
      if (fns.size) L.push(`Funções do banco: ${[...fns].sort().map(f => `\`${f}\``).join(', ')}.`, '');
      L.push(`Regras de linha (RLS), gatilhos e agendamentos: [banco.md](${link(arq, 'docs/product/banco.md')}).`, '');
    }
    const testes = [...new Set(arquivos.flatMap(([p]) => ix.testMap.porArquivo[p] || []))].sort();
    L.push('## Testes', '', testes.length ? `${testes.map(t => `\`${t}\``).join(', ')}. Rodar: \`npx jest ${testes.join(' ')}\`.` : 'Nenhum teste importa os arquivos deste módulo (lacuna).', '');
  }

  const probs = b.probs.filter(p => (p.modulos || [])[0] === m.id && p.estado_na_main !== 'refutado');
  if (probs.length) {
    L.push(`## Problemas conhecidos (${probs.length}, das auditorias de 24/11)`, '', 'Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.', '');
    L.push('| ID | Prioridade | Estado | Validação | Resumo |', '|---|---|---|---|---|');
    for (const p of probs.sort((x, y) => String(x.prioridade_original).localeCompare(String(y.prioridade_original)) || x.id.localeCompare(y.id)))
      L.push(`| \`${p.id}\` | ${um(p.prioridade_original)} | ${um(p.estado_na_main)} | ${um(curto(p.validacao_codex, 60))} | ${um(curto(p.resumo, 160))} |`);
    L.push('');
  }

  const evo = b.evo.filter(o => (o.modulos || [])[0] === m.id);
  if (evo.length) {
    const porEstado = evo.reduce((a, o) => ((a[o.estado] = (a[o.estado] || 0) + 1), a), {});
    L.push(`## Oportunidades de evolução (${evo.length})`, '', `Estados: ${Object.entries(porEstado).map(([k, v]) => `${k} ${v}`).join(', ')}. Nada aqui está aprovado só por estar listado. Arquivo: [${m.id}.yaml](${link(arq, `docs/evolution/oportunidades/${m.id}.yaml`)}).`, '');
    for (const o of evo.slice(0, 12)) L.push(`- \`${o.id}\` [${o.estado}${o.prioridade_sugerida ? `; ${o.prioridade_sugerida}` : ''}] ${um(curto(o.titulo, 150))}`);
    if (evo.length > 12) L.push(`- … +${evo.length - 12} (veja o arquivo)`);
    L.push('');
  }

  const decs = b.decs.filter(d => (d.modulos || [])[0] === m.id);
  if (decs.length) {
    L.push(`## Decisões do proprietário (${decs.length})`, '', 'Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).', '');
    for (const d of decs) L.push(`- \`${d.id}\` ${d.quem}, ${(d.datas || []).join(', ')}: ${um(curto(d.texto, 240))} (${d.fonte})`);
    L.push('');
  }

  const txt = `${L.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
  if (txt !== antes) {
    mudaram.push(m.doc);
    if (!conferir) fs.writeFileSync(arq, txt);
  }
}
if (conferir && mudaram.length) {
  console.log(`Documentos dos módulos desatualizados (${mudaram.length}): rode npm run docs:gerar\n${mudaram.join('\n')}`);
  process.exit(1);
}
console.log(`${b.mods.length} documentos de módulo${mudaram.length ? `; ${conferir ? 'mudariam' : 'escritos'}: ${mudaram.length}` : ', todos em dia'}.`);

/* ---------- mapa dos módulos (Mermaid) e inventário das telas e janelas ---------- */
function escreve(rel, txt) {
  const p = path.join(B.RAIZ, rel);
  const antes = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
  if (antes === txt) return;
  if (conferir) {
    console.log(`Desatualizado: ${rel} (rode npm run docs:gerar)`);
    process.exitCode = 1;
  } else fs.writeFileSync(p, txt);
}
{
  const M = [];
  M.push('# Mapa dos módulos', '', '> Gerado por `npm run docs:gerar`. Duas visões: as integrações de produto (catálogo, documentadas) e os imports entre módulos (índice, estáticos).', '');
  M.push('## Integrações de produto', '', 'Linha cheia: existe no código. Pontilhada: proposta. O rótulo é o ID em [integracoes.yaml](catalogos/integracoes.yaml).', '', '```mermaid', 'flowchart LR');
  const nid = id => id.replace(/[.-]/g, '_');
  const usados = new Set(b.integ.flatMap(i => [i.origem, i.destino]));
  for (const m of b.mods.filter(x => usados.has(x.id))) M.push(`  ${nid(m.id)}["${m.nome.replace(/"/g, "'")}"]`);
  for (const i of b.integ) if (i.origem !== i.destino) M.push(`  ${nid(i.origem)} ${i.estado === 'proposta' ? '-.->' : '-->'}|${i.id}| ${nid(i.destino)}`);
  M.push('```', '');
  M.push('## Imports entre módulos (estático)', '', 'Quantos imports de arquivos de um módulo (linha) apontam para arquivos de outro (coluna). Só os 12 módulos com mais ligações; o resto em `docs/index/DEPENDENCIES.json` (chave `modulos`).', '');
  const g = ix.dep.modulos;
  const peso = m => Object.values(g[m] || {}).reduce((s, n) => s + n, 0) + Object.values(g).reduce((s, d) => s + (d[m] || 0), 0);
  const top = Object.keys(g).filter(m => m !== '?').sort((x, y) => peso(y) - peso(x)).slice(0, 12);
  M.push(`| de \\ para | ${top.join(' | ')} |`, `|---|${top.map(() => '---').join('|')}|`);
  for (const a of top) M.push(`| **${a}** | ${top.map(c => (a === c ? '·' : g[a]?.[c] || '')).join(' | ')} |`);
  M.push('');
  const cic = ix.dep.ciclos;
  M.push('## Ciclos', '', `Entre arquivos (imports de valor, sem tipos): ${cic.arquivos.length ? cic.arquivos.map(c => c.map(x => `\`${x}\``).join(' → ')).join('; ') : 'nenhum'}.`, '');
  M.push(`Entre módulos: ${cic.modulos.length} ciclo(s); o maior junta ${cic.modulos[0]?.length || 0} módulos (${(cic.modulos[0] || []).join(', ')}). Motivo principal: \`src/dados/dados.tsx\` (o provedor de dados de todas as telas) importa regras de quase todos os módulos e quase todos importam ele. Veja [arquitetura/diagnostico.md](arquitetura/diagnostico.md).`, '');
  escreve('docs/product/mapa-modulos.md', `${M.join('\n')}\n`);
}
{
  /* cobertura do conector e da Mya por funcionalidade (campo mcp do catálogo, DEC-M-204) */
  const R = ['coberto', 'parcial', 'pendente', 'fora'];
  const vivas = b.funcs.filter(f => f.estado !== 'removida');
  const de = e => vivas.filter(f => f.mcp?.estado === e);
  const C = ['# Cobertura do conector e da Mya', '', '> Gerado por `npm run docs:gerar` do campo `mcp` de cada funcionalidade (catalogos/funcionalidades). Toda funcionalidade nova diz se o conector cobre; o `docs:check` trava sem o campo (DEC-M-204). O que cada bloco faz: [mcp-conector.md](mcp-conector.md).', ''];
  C.push(`| Estado | Quantas |`, `|---|---|`, ...R.map(e => `| ${e} | ${de(e).length} |`), `| sem o campo | ${vivas.filter(f => !R.includes(f.mcp?.estado)).length} |`, '');
  for (const e of ['pendente', 'parcial']) {
    C.push(`## ${e === 'pendente' ? 'Pendentes (a fazer)' : 'Parciais (o que falta)'}`, '', '| Funcionalidade | Motivo | Blocos |', '|---|---|---|');
    for (const f of de(e).sort((x, y) => x.id.localeCompare(y.id))) C.push(`| \`${f.id}\` ${f.nome} | ${(f.mcp.motivo || '').replace(/\|/g, '/')} | ${(f.mcp.blocos || []).join(', ')} |`);
    C.push('');
  }
  C.push('## Cobertas', '', ...de('coberto').sort((x, y) => x.id.localeCompare(y.id)).map(f => `- \`${f.id}\` ${f.nome}${f.mcp.blocos?.length ? `: ${f.mcp.blocos.join(', ')}` : ''}`), '');
  C.push('## Fora do conector', '', ...de('fora').sort((x, y) => x.id.localeCompare(y.id)).map(f => `- \`${f.id}\` ${f.nome}: ${f.mcp.motivo}`), '');
  escreve('docs/product/mcp-cobertura.md', `${C.join('\n')}\n`);
}
{
  /* inventário: rotas e janelas (Janela*, Pagina*, Form*, Escolher*, Montar*, Etapas) com a funcionalidade que as cita */
  const citadoPor = new Map();
  /* as personalizações também catalogam símbolos (as janelas de escolher); entram com o id P-… */
  for (const f of [...b.funcs, ...b.pers]) for (const ref of [...(f.simbolos || []), ...(f.arquivos || [])]) {
    const [arqRef, nomeRef] = ref.split('#');
    for (const k of nomeRef ? [`${arqRef}#${nomeRef}`, `${arqRef}#${nomeRef.split('.')[0]}`] : []) {
      if (!citadoPor.has(k)) citadoPor.set(k, new Set());
      citadoPor.get(k).add(f.id);
    }
    const a = ref.split('#')[0];
    if (!citadoPor.has(a)) citadoPor.set(a, new Set());
    citadoPor.get(a).add(f.id);
  }
  const I = [];
  I.push('# Inventário das telas, páginas e janelas', '', '> Gerado por `npm run docs:gerar` a partir do código (rotas do Expo Router e componentes Janela*, Pagina*, Form*, Escolher*, Montar*). Cada linha diz a funcionalidade do catálogo que a cita; "—" é lacuna de catalogação. O inventário com a árvore de navegação e as condições de exibição, feito à mão na auditoria, está em [docs/audit/INVENTORY.md](../audit/INVENTORY.md).', '');
  const rotas = Object.entries(ix.rotas).filter(([, r]) => !r.layout).sort((x, y) => x[1].rota.localeCompare(y[1].rota));
  I.push(`## Rotas (${rotas.length})`, '', '| Rota | Arquivo | Módulo | Funcionalidades |', '|---|---|---|---|');
  const cov = { geradoEm: '35ebd24', rotas: {}, janelas: {}, tabelas: {}, funcoesDoBanco: {}, arquivos: {} };
  for (const [p, r] of rotas) {
    const fs_ = [...(citadoPor.get(p) || [])].sort();
    I.push(`| \`${r.rota}\` | \`${p}\` | ${r.modulo || '—'} | ${fs_.map(x => `\`${x}\``).join(', ') || '—'} |`);
    cov.rotas[r.rota] = fs_.length ? { funcionalidades: fs_ } : { semClassificacao: true };
  }
  const janelas = [];
  for (const [p, c] of Object.entries(ix.codeMap))
    for (const s of c.simbolos) if (s.exp && s.tipo !== 'tipo' && /^(Janela|Pagina|Form|Escolher|Montar|Etapas$)/.test(s.nome) && p.startsWith('src/')) janelas.push([p, s]);
  janelas.sort((x, y) => x[1].nome.localeCompare(y[1].nome) || x[0].localeCompare(y[0]));
  I.push('', `## Janelas, páginas montadas e formulários (${janelas.length})`, '', '| Componente | Onde | Funcionalidades |', '|---|---|---|');
  for (const [p, s] of janelas) {
    const fs_ = [...(citadoPor.get(`${p}#${s.nome}`) || [])].sort();
    const extra = !fs_.length && ix.rotas[p] && citadoPor.get(p) ? `corpo da rota (${[...citadoPor.get(p)].sort().join(', ')})` : !fs_.length && !(ix.chamadores[`${p}#${s.nome}`] || []).length ? 'sem uso (possível código morto)' : !fs_.length && p.startsWith('src/components/ui/') ? 'peça do design system' : '—';
    I.push(`| \`${s.nome}\` | \`${p}:${s.de}\` | ${fs_.map(x => `\`${x}\``).join(', ') || extra} |`);
    const rotaCitada = ix.rotas[p] && citadoPor.get(p);
    cov.janelas[`${p}#${s.nome}`] = fs_.length
      ? { funcionalidades: fs_ }
      : rotaCitada
        ? { justificativa: 'Corpo da rota; a rota está no catálogo', funcionalidadesDaRota: [...rotaCitada].sort() }
        : !(ix.chamadores[`${p}#${s.nome}`] || []).length
          ? { justificativa: 'Ninguém importa este componente: possível código morto (docs/product/arquitetura/diagnostico.md)' }
          : p.startsWith('src/components/ui/')
          ? { justificativa: 'Peça genérica do design system (docs/product/design-system.md)' }
          : { semClassificacao: true, mesmoArquivo: [...(citadoPor.get(p) || [])].sort() };
  }
  escreve('docs/product/inventario.md', `${I.join('\n')}\n`);
  /* COVERAGE.json: todo elemento do inventário automático com a referência no catálogo ou a justificativa */
  const JUST = {
    tabela: 'Lida ou gravada só pelo banco (cron, gatilho, função) ou pelo painel admin; descrita em docs/product/banco.md',
  };
  for (const [t, v] of Object.entries(ix.dbMap.tabelas)) {
    const usos = (v.usadoPor || []).map(u => u.split(' ')[0]);
    const fs_ = [...new Set(usos.flatMap(u => [...(citadoPor.get(u) || []), ...(citadoPor.get(`${u.split('#')[0]}#${(u.split('#')[1] || '').split('.')[0]}`) || [])]))].sort();
    /* soPeloModulo: o app usa, mas nenhuma funcionalidade cita o símbolo; é cobertura fraca e conta à parte (não é "justificado") */
    cov.tabelas[t] = fs_.length ? { funcionalidades: fs_ } : usos.length ? { usadoPor: usos.slice(0, 5), soPeloModulo: true } : { justificativa: JUST.tabela };
  }
  for (const [f, v] of Object.entries(ix.dbMap.funcoes)) {
    const usos = v.usadoPor || [];
    const fs_ = [...new Set(usos.flatMap(u => [...(citadoPor.get(u) || []), ...(citadoPor.get(`${u.split('#')[0]}#${(u.split('#')[1] || '').split('.')[0]}`) || [])]))].sort();
    cov.funcoesDoBanco[f] = fs_.length ? { funcionalidades: fs_ } : usos.length ? { usadoPor: usos.slice(0, 5), soPeloModulo: true } : { justificativa: 'Não chamada pelo app (cron, gatilho, função interna ou de outro cliente); docs/product/banco.md' };
  }
  for (const [p, c] of Object.entries(ix.codeMap)) {
    const fs_ = [...(citadoPor.get(p) || [])].sort();
    /* justificado só com motivo próprio (teste, ferramenta, tipo gerado); arquivo de app sem funcionalidade é "só pelo módulo";
       sem módulo é "sem classificação" (o docs:check trava o novo) */
    const motivo = /^__tests__\/|^testes-web\//.test(p) ? 'Teste' : /^scripts\//.test(p) ? 'Ferramenta do repositório' : /banco\.tipos\.ts$/.test(p) ? 'Tipos gerados do banco' : null;
    cov.arquivos[p] = fs_.length ? { modulo: c.modulo, funcionalidades: fs_ } : !c.modulo ? { semClassificacao: true } : motivo ? { modulo: c.modulo, justificativa: motivo } : { modulo: c.modulo, soPeloModulo: true };
  }
  const conta = o => Object.values(o).reduce((a, v) => ((v.funcionalidades ? a.ligados++ : v.semClassificacao ? a.semClassificacao++ : v.soPeloModulo ? a.soPeloModulo++ : a.justificados++), a), { ligados: 0, justificados: 0, soPeloModulo: 0, semClassificacao: 0 });
  cov.totais = Object.fromEntries(['rotas', 'janelas', 'tabelas', 'funcoesDoBanco', 'arquivos'].map(k => [k, { total: Object.keys(cov[k]).length, ...conta(cov[k]) }]));
  escreve('docs/controle/COVERAGE.json', `${JSON.stringify(cov, null, 1)}\n`);
  if (!conferir) console.log(`Cobertura: ${Object.entries(cov.totais).map(([k, v]) => `${k} ${v.ligados}/${v.total} ligados, ${v.justificados} justificados, ${v.soPeloModulo} só pelo módulo, ${v.semClassificacao} sem classificação`).join('; ')}.`);
}

/* ---------- cobertura semântica: por módulo e por campo, com os critérios (revisão do Marcel, 24/11, ponto 4) ---------- */
{
  const PRIORIDADE = ['compras', 'habitos.dieta', 'dinheiro', 'sync', 'auth', 'privacidade', 'habitos.saude', 'plus'];
  const E = B.ESTADOS_REGRAS;
  const L = [
    '# Cobertura semântica dos catálogos',
    '',
    '> Gerado por `npm run docs:gerar` a partir dos catálogos. Complementa o [COVERAGE.json](COVERAGE.json), que mede o **estrutural** (cada arquivo, rota, tabela e',
    '> função ligado a uma funcionalidade); aqui se mede o **semântico**: quanto do que cada funcionalidade e integração faz está escrito e conferido no código.',
    '',
    '## Critérios',
    '',
    '| Estado das regras (`regras_estado`) | Quer dizer | O docs:check exige |',
    '|---|---|---|',
    '| `lido-no-codigo` | as regras foram escritas lendo o corpo do código | toda regra com `evidencia` (arquivo#Símbolo que o índice conhece, teste ou decisão) |',
    '| `parcial` | parte lida no código, parte vinda de decisão, memória ou comentário | ao menos uma regra com evidência; a sem evidência diz de onde veio |',
    '| `nao-verificado` | ninguém leu o código para escrever regras; texto solto, se houver, não foi conferido | nenhuma regra com evidência |',
    '| `nos-filhos` | agrupador (a tela ou a seção): as regras estão nas funcionalidades filhas | existir ao menos uma filha |',
    '',
    'Integrações que existem: `verificacao` diz, para `como`, `gatilho`, `falha`, `offline` e `desfazer`, se foi `lido`, `parcial`, `nao-verificado` (campo vazio, o que **não** quer',
    'dizer que o comportamento não existe) ou `nao-se-aplica` (cálculo na tela, sem gravação). Campo escrito exige `lido` ou `parcial`; `nao-verificado` exige o campo vazio.',
    '',
    `Módulos priorizados na revisão de 24/11 (completados primeiro): ${PRIORIDADE.map(p => `\`${p}\``).join(', ')}. Os outros ficam \`nao-verificado\` até alguém mexer neles`,
    '(regra de [manutencao.md](../product/manutencao.md): quem implementa escreve as regras com evidência no mesmo PR).',
    '',
    '## Funcionalidades por módulo',
    '',
    `| Módulo | Funcionalidades | Com descrição | Com "onde" | Com plano | Com plataforma | ${E.map(e => `\`${e}\``).join(' | ')} | Regras com evidência | Regras sem evidência |`,
    `|---|---|---|---|---|---|${E.map(() => '---|').join('')}---|---|`,
  ];
  const tot = { n: 0, desc: 0, onde: 0, plano: 0, plat: 0, com: 0, sem: 0, ...Object.fromEntries(E.map(e => [e, 0])) };
  const mods = [...new Set(b.funcs.map(f => f.modulo))].sort((x, y) => (PRIORIDADE.includes(y) - PRIORIDADE.includes(x)) || x.localeCompare(y));
  for (const m of mods) {
    const fs_ = b.funcs.filter(f => f.modulo === m);
    const rs = fs_.flatMap(f => f.regras || []);
    const linha = { n: fs_.length, desc: fs_.filter(f => f.descricao).length, onde: fs_.filter(f => f.onde).length, plano: fs_.filter(f => f.plano).length, plat: fs_.filter(f => f.plataforma).length, com: rs.filter(r => B.evidencias(r).length).length, sem: rs.filter(r => !B.evidencias(r).length).length };
    for (const e of E) linha[e] = fs_.filter(f => f.regras_estado === e).length;
    for (const k of Object.keys(tot)) tot[k] += linha[k];
    L.push(`| ${PRIORIDADE.includes(m) ? `**${m}**` : m} | ${linha.n} | ${linha.desc} | ${linha.onde} | ${linha.plano} | ${linha.plat} | ${E.map(e => linha[e]).join(' | ')} | ${linha.com} | ${linha.sem} |`);
  }
  L.push(`| **Total** | ${tot.n} | ${tot.desc} | ${tot.onde} | ${tot.plano} | ${tot.plat} | ${E.map(e => tot[e]).join(' | ')} | ${tot.com} | ${tot.sem} |`, '');
  L.push('Plano e plataforma vazios valem "todos" e "todas" (o esquema em docs/product/funcionalidades.md: só se escreve quando não vale em todos); só a exceção se escreve, então contagem baixa nessas colunas não é falta.', '');
  const pri = b.funcs.filter(f => PRIORIDADE.includes(f.modulo));
  const priOk = pri.filter(f => ['lido-no-codigo', 'nos-filhos'].includes(f.regras_estado)).length;
  L.push(`Nos módulos priorizados: ${priOk} de ${pri.length} funcionalidades com regras lidas no código (ou agrupadoras), ${pri.filter(f => f.regras_estado === 'parcial').length} parciais e`,
    `${pri.filter(f => f.regras_estado === 'nao-verificado').length} não verificadas: ${pri.filter(f => f.regras_estado === 'nao-verificado').map(f => `\`${f.id}\``).join(', ') || 'nenhuma'}.`, '');
  const ex = b.integ.filter(i => i.estado !== 'proposta');
  const campos = ['como', 'gatilho', 'falha', 'offline', 'desfazer'];
  const V = ['lido', 'parcial', 'nao-verificado', 'nao-se-aplica'];
  L.push('## Integrações (existentes)', '', `${ex.length} integrações existentes de ${b.integ.length} (as outras são propostas).`, '', `| Campo | ${V.map(v => `\`${v}\``).join(' | ')} |`, `|---|${V.map(() => '---|').join('')}`);
  for (const c of campos) L.push(`| ${c} | ${V.map(v => ex.filter(i => (i.verificacao || {})[c] === v).length).join(' | ')} |`);
  L.push('', 'Lidas em falha, offline e desfazer: ' + (ex.filter(i => ['falha', 'offline', 'desfazer'].every(c => ['lido', 'nao-se-aplica'].includes((i.verificacao || {})[c]))).map(i => `\`${i.id}\``).join(', ') || 'nenhuma') + '.', '');
  escreve('docs/controle/cobertura-semantica.md', L.join('\n') + '\n');
}
