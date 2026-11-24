/* Peças comuns das ferramentas de contexto: raiz do repositório, leitura dos arquivos versionados,
   globs simples e o carregamento dos catálogos YAML. Sem rede, sem serviços externos. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const RAIZ = path.resolve(__dirname, '..', '..', '..');
const PASTA_INDICE = path.join(RAIZ, 'docs', 'index');
const PASTA_CATALOGOS = path.join(RAIZ, 'docs', 'product', 'catalogos');

const rel = p => path.relative(RAIZ, p).split(path.sep).join('/');
const abs = p => path.join(RAIZ, p);
const existe = p => fs.existsSync(abs(p));
const lerTexto = p => fs.readFileSync(abs(p), 'utf8');

/* Os arquivos que o git conhece (versionados e novos não ignorados). Sem git, varre as pastas de código. */
function arquivosDoRepo() {
  try {
    const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    return out.split('\n').filter(Boolean).filter(p => existe(p));
  } catch {
    const out = [];
    const andar = d => {
      for (const n of fs.readdirSync(abs(d), { withFileTypes: true })) {
        if (n.name === 'node_modules' || n.name.startsWith('.')) continue;
        const p = d ? `${d}/${n.name}` : n.name;
        if (n.isDirectory()) andar(p);
        else out.push(p);
      }
    };
    andar('');
    return out;
  }
}

/* glob simples: ** = qualquer coisa (inclusive barras), * = qualquer coisa sem barra. Colchetes e parênteses são literais. */
const cacheGlob = new Map();
function globParaRegex(g) {
  if (cacheGlob.has(g)) return cacheGlob.get(g);
  let r = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*' && g[i + 1] === '*') {
      r += '.*';
      i++;
      if (g[i + 1] === '/') i++;
    } else if (c === '*') r += '[^/]*';
    else r += c.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  }
  const re = new RegExp(`^${r}$`);
  cacheGlob.set(g, re);
  return re;
}
const casaGlob = (p, g) => globParaRegex(g).test(p);

let yaml = null;
function lerYaml(p) {
  /* pelo caminho do arquivo: o Jest (jest-expo) escolheria a versão de navegador do pacote, que não roda no Node */
  if (!yaml) yaml = require(path.join(RAIZ, 'node_modules', 'yaml', 'dist', 'index.js'));
  return yaml.parse(lerTexto(p), { prettyErrors: true });
}

/* Os catálogos: cada arquivo .yaml de docs/product/catalogos (e subpastas) e docs/evolution. */
function arquivosYaml(pasta) {
  const out = [];
  const andar = d => {
    if (!fs.existsSync(d)) return;
    for (const n of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, n.name);
      if (n.isDirectory()) andar(p);
      else if (/\.ya?ml$/.test(n.name)) out.push(rel(p));
    }
  };
  andar(pasta);
  return out.sort();
}

function modulos() {
  return lerYaml('docs/product/catalogos/modulos.yaml').modulos;
}
function moduloDe(p, mods) {
  for (const m of mods) if (m.padroes.some(g => casaGlob(p, g))) return m.id;
  return null;
}

/* tira acentos e caixa, para comparar o que a pessoa digita com nomes e termos */
const normal = s =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/* uma regra do catálogo: texto solto (não verificado) ou { regra, evidencia } (evidência = arquivo#Símbolo, teste ou decisão) */
const evidencias = r => (r && typeof r === 'object' ? [r.evidencia || []].flat() : []);
const textoRegra = (r, comEvidencia = true) =>
  r && typeof r === 'object' ? `${r.regra}${comEvidencia && evidencias(r).length ? ` [${evidencias(r).join(', ')}]` : ''}` : String(r ?? '');
/* o estado das regras de uma funcionalidade: lido-no-codigo (toda regra com evidência), parcial, nao-verificado, nos-filhos (agrupador) */
const ESTADOS_REGRAS = ['lido-no-codigo', 'parcial', 'nao-verificado', 'nos-filhos'];

module.exports = { evidencias, textoRegra, ESTADOS_REGRAS, RAIZ, PASTA_INDICE, PASTA_CATALOGOS, rel, abs, existe, lerTexto, arquivosDoRepo, casaGlob, lerYaml, arquivosYaml, modulos, moduloDe, normal };
