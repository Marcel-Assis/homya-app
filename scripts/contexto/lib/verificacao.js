/* Leitura dos resultados do npm run verificar (scripts/contexto/verificar.js), separada para ser testada sem rodar tsc, jest etc.
   Regra de todas: verde só com o comando terminado com sucesso E a saída entendida. Falha ao iniciar, saída vazia ou ilegível,
   ou código de saída diferente de zero sem erro reconhecido viram vermelho com o motivo, nunca um verde enganoso. */
const path = require('path');

const semCor = s => String(s || '').replace(/\u001b\[\d+m/g, '');
const corta = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
/* motivo genérico de falha quando nenhum erro foi reconhecido na saída */
const motivo = (r, nome) => {
  if (r.erro) return `${nome} não iniciou: ${r.erro}`;
  if (r.status === null) return `${nome} foi interrompido (sinal ou tempo esgotado)`;
  const ult = semCor(r.saida).split('\n').map(l => l.trim()).filter(Boolean).slice(-3).join(' | ');
  return corta(`${nome} terminou com código ${r.status}${ult ? `: ${ult}` : ' sem saída'}`, 300);
};

/* arquivos mudados: o que já foi commitado desde a base (origin/main), o que não foi e o que é novo.
   git(args) devolve { ok, linhas }. Sem a base, o resultado diz isso: o verificar falha em vez de olhar só o que não foi commitado. */
function arquivosMudados(git) {
  const base = git(['merge-base', 'HEAD', 'origin/main']);
  if (!base.ok || !base.linhas[0])
    return { erro: 'sem a base origin/main (rode git fetch origin main, ou passe os arquivos: npm run verificar -- arquivo…, ou use --tudo)' };
  const partes = [git(['diff', '--name-only', base.linhas[0]]), git(['diff', '--name-only']), git(['ls-files', '--others', '--exclude-standard'])];
  const falha = partes.find(p => !p.ok);
  if (falha) return { erro: 'o git falhou ao listar os arquivos mudados' };
  return { arquivos: [...new Set(partes.flatMap(p => p.linhas))] };
}

function lerTipos(r) {
  const erros = semCor(r.saida).split('\n').filter(l => /error TS\d+/.test(l)).map(l => corta(l.replace(/\s+/g, ' '), 220));
  if (r.ok && !r.erro) return { ok: !erros.length, erros };
  return { ok: false, erros: erros.length ? erros : [motivo(r, 'tsc')] };
}

function lerLint(r, raiz) {
  let lista;
  try {
    const i = r.saida.indexOf('[');
    if (i < 0) throw new Error('sem JSON');
    lista = JSON.parse(r.saida.slice(i));
  } catch {
    return { ok: false, erros: [motivo(r, 'eslint') + (r.ok ? ' (saída sem o JSON esperado)' : '')] };
  }
  const erros = [];
  for (const f of lista)
    for (const m of f.messages) erros.push(corta(`${path.relative(raiz, f.filePath)}:${m.line} ${m.ruleId || ''} ${m.message}`, 220));
  if (!r.ok && !erros.length) erros.push(motivo(r, 'eslint'));
  return { ok: r.ok && !r.erro && !erros.length, erros };
}

/* jest --json: j é o objeto lido do --outputFile (ou null se não veio). Zero testes não é verde: é "nenhum teste", dito à parte. */
function lerJest(r, j, raiz) {
  if (!j) return { ok: false, erros: [motivo(r, 'jest') + (r.ok ? ' (sem o relatório JSON)' : '')], n: '?' };
  const erros = [];
  const msg = t => corta(semCor(t).split('\n').filter(l => l.trim() && !/^\s+at |Error name:/.test(l)).slice(0, 3).join(' | '), 300);
  for (const s of j.testResults || [])
    for (const t of (s.assertionResults || []).filter(x => x.status === 'failed'))
      erros.push(`${path.relative(raiz, s.name)} › ${t.fullName}: ${msg(t.failureMessages && t.failureMessages[0])}`);
  for (const s of (j.testResults || []).filter(x => x.status === 'failed' && !(x.assertionResults || []).some(a => a.status === 'failed')))
    erros.push(`${path.relative(raiz, s.name)}: ${msg(s.message)}`);
  if (!r.ok && !erros.length) erros.push(motivo(r, 'jest'));
  const total = j.numTotalTests || 0;
  return { ok: r.ok && !r.erro && !erros.length, erros, n: `${j.numPassedTests || 0}/${total}`, nenhum: total === 0 && !erros.length };
}

function lerDocs(r) {
  let j;
  try {
    const i = r.saida.indexOf('{');
    if (i < 0) throw new Error('sem JSON');
    j = JSON.parse(r.saida.slice(i));
  } catch {
    return { ok: false, erros: [motivo(r, 'docs:check') + (r.ok ? ' (saída sem o JSON esperado)' : '')] };
  }
  const erros = (j.erros || []).map(e => corta(`[${e.tipo}] ${e.onde}: ${e.msg}`, 240));
  if (!r.ok && !erros.length) erros.push(motivo(r, 'docs:check'));
  return { ok: r.ok && !r.erro && !erros.length, erros };
}

module.exports = { arquivosMudados, lerTipos, lerLint, lerJest, lerDocs };
