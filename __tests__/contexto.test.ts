/* As ferramentas de contexto (scripts/contexto): o índice por AST, a busca do npm run context e a conferência do docs:check.
   Rodam sem rede, sobre o próprio repositório: se um catálogo apontar para um símbolo que sumiu, este teste e o docs:check acusam. */
/* eslint-disable @typescript-eslint/no-require-imports */
const { analisarArquivo } = require('../scripts/contexto/lib/analisar');
const { resolver, foco, codigoDasFuncs } = require('../scripts/contexto/lib/consulta');
const { execFileSync } = require('child_process');

jest.setTimeout(60000);

describe('analisarArquivo (AST)', () => {
  const codigo = [
    "import { gravarLinha, chamarFuncao } from '@/dados/fila';",
    "import type { X } from './tipos';",
    '/* Um hook de exemplo. */',
    'export function useCoisa() {',
    '  const salvar = useCallback(() => {',
    "    gravarLinha('coisas', { id: 1 }, { ins: {} }, null);",
    '  }, []);',
    "  const fechar = useCallback(() => chamarFuncao('fechar_coisa', {}, null), []);",
    '  return { salvar, fechar };',
    '}',
  ].join('\n');
  const a = analisarArquivo('src/dados/coisa.ts', codigo);

  test('acha o símbolo exportado com as linhas', () => {
    const s = a.simbolos.find((x: { nome: string }) => x.nome === 'useCoisa');
    expect(s).toMatchObject({ tipo: 'hook', exp: true, de: 4, ate: 10 });
  });
  test('os membros do hook (useCallback) viram símbolos com as tabelas e funções do banco deles', () => {
    const salvar = a.simbolos.find((x: { nome: string }) => x.nome === 'useCoisa.salvar');
    const fechar = a.simbolos.find((x: { nome: string }) => x.nome === 'useCoisa.fechar');
    expect(salvar.tabelas).toEqual({ coisas: ['insere'] });
    expect(fechar.rpcs).toEqual(['fechar_coisa']);
  });
  test('resolve o @/ para src/ e marca a importação só de tipo', () => {
    const fila = a.imports.find((i: { spec: string }) => i.spec === '@/dados/fila');
    expect(fila.arquivo).toBe('src/dados/fila.ts');
    expect(a.imports.find((i: { spec: string }) => i.spec === './tipos').soTipo).toBe(true);
  });
});

describe('npm run context (busca)', () => {
  const primeiro = (q: string) => resolver(q)[0];
  test.each([
    ['compras.finalizar', 'compras.finalizar'],
    ['erro ao finalizar compra', 'compras.finalizar'],
    ['financas.pagamento', 'dinheiro.contas.pagar'],
    ['alteração de pagamento', 'dinheiro.contas.pagar'],
    ['registro de água', 'habitos.saude.agua'],
    ['custo mensal da dieta', 'habitos.dieta.custo'],
  ])('"%s" leva a %s', (q, id) => {
    expect(primeiro(q)).toMatchObject({ tipo: 'funcionalidade', item: { id } });
  });
  test('um módulo pelo nome do dia a dia', () => {
    expect(foco(resolver('dieta')).modulos[0]).toBe('habitos.dieta');
  });
  test('IDs de problema, tabela e rota', () => {
    expect(primeiro('IA-079')).toMatchObject({ tipo: 'problema' });
    expect(primeiro('purchases')).toMatchObject({ tipo: 'tabela' });
    expect(primeiro('/mercado')).toMatchObject({ tipo: 'rota' });
  });
  test('o código da funcionalidade vem com as linhas do símbolo', () => {
    const { funcs } = foco(resolver('compras.finalizar'));
    const cod = codigoDasFuncs(funcs);
    const compras = cod.find((c: { arq: string }) => c.arq === 'src/dados/compras.ts');
    const fin = compras.simbolos.get('useCompras.finalizar');
    expect(fin.de).toBeGreaterThan(0);
    expect(fin.rpcs).toContain('finish_purchase');
  });
});

describe('npm run docs:check', () => {
  test('os catálogos não apontam para arquivo, símbolo, módulo ou problema que não existe', () => {
    const saida = JSON.parse(execFileSync(process.execPath, ['scripts/contexto/checar-docs.js', '--json', '--sem-avisos'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).toString());
    expect(saida.erros).toEqual([]);
    expect(saida.totais.funcionalidades).toBeGreaterThan(100);
  });
});

describe('npm run context e impact (casos da revisão do Codex, 24/11)', () => {
  const roda = (script: string, arg: string) => execFileSync(process.execPath, [`scripts/contexto/${script}.js`, arg], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).toString();
  test('o símbolo pedido aparece com as linhas, mesmo quando o arquivo já entrou pela funcionalidade', () => {
    const saida = roda('contexto', 'tirarTocadas');
    expect(saida.split('## Onde ler o código')[1]).toMatch(/tirarTocadas :\d+-\d+/);
  });
  test('o impacto de um símbolo segue pelo barril que o reexporta', () => {
    expect(roda('impacto', 'src/components/ui/Lista.tsx#Grupo')).toMatch(/- \/compras \(nível 2\)/);
  });
});

describe('docs:check acusa o que é novo e errado (testes negativos, numa cópia do repositório)', () => {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  let tmp = '';
  let saida: { erros: { tipo: string; onde: string; msg: string }[] } = { erros: [] };
  beforeAll(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'docs-check-'));
    for (const p of ['src', 'scripts', 'docs', '__tests__', 'testes-web', 'package.json', 'tsconfig.json', 'AGENTS.md', 'CLAUDE.md', 'HOMYA.md', 'LEIA-ME.md'])
      fs.cpSync(p, path.join(tmp, p), { recursive: true });
    fs.symlinkSync(path.resolve('node_modules'), path.join(tmp, 'node_modules'));
    /* 1. rota nova sem funcionalidade */
    fs.writeFileSync(path.join(tmp, 'src/app/rota-nova-de-teste.tsx'), 'export default function RotaNova() {\n  return null;\n}\n');
    /* 2. símbolo e membro de hook que não existem */
    const fc = path.join(tmp, 'docs/product/catalogos/funcionalidades/compras.yaml');
    fs.writeFileSync(fc, fs.readFileSync(fc, 'utf8').replace('simbolos: ["src/app/(abas)/compras.tsx#Compras"]', 'simbolos: ["src/app/(abas)/compras.tsx#Compras", src/dados/fila.ts#naoExisteDeTeste, src/dados/compras.ts#useCompras.membroQueNaoExiste]'));
    /* 3. oportunidade com relação quebrada, fonte com linha não importada e ID manual no espaço da importação */
    fs.writeFileSync(path.join(tmp, 'docs/evolution/oportunidades/zz-teste.yaml'), [
      'oportunidades:',
      '- id: EVO-ZZTESTE-001',
      '  titulo: Teste',
      '  modulos: [compras]',
      '  relacionadas: [EVO-NAO-EXISTE-999]',
      '  fontes: ["main:docs/audit/FINDINGS.md#L999999 (x)"]',
      '- id: EVO-M-001',
      '  titulo: Manual certa',
      '  modulos: [compras]',
      '- id: XPTO-1',
      '  titulo: Fora dos espaços',
      '  modulos: [compras]',
      '',
    ].join('\n'));
    try {
      execFileSync(process.execPath, [path.join(tmp, 'scripts/contexto/checar-docs.js'), '--json'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    } catch (e) {
      saida = JSON.parse((e as { stdout: string }).stdout);
    }
  });
  afterAll(() => tmp && fs.rmSync(tmp, { recursive: true, force: true }));
  const tem = (tipo: string, trecho: string) => saida.erros.some(e => e.tipo === tipo && `${e.onde} ${e.msg}`.includes(trecho));

  test('rota nova sem funcionalidade trava (a antiga fica na dívida aceita)', () => {
    expect(tem('lacuna-nova:rota-sem-funcionalidade', 'src/app/rota-nova-de-teste.tsx')).toBe(true);
    expect(tem('lacuna-nova:arquivo-sem-funcionalidade', 'src/app/rota-nova-de-teste.tsx')).toBe(true);
    expect(saida.erros.filter(e => e.tipo.startsWith('lacuna-nova')).every(e => e.onde.includes('rota-nova-de-teste'))).toBe(true);
  });
  test('símbolo e membro de hook inexistentes travam (o texto do arquivo não basta)', () => {
    expect(tem('simbolo', 'fila.ts#naoExisteDeTeste')).toBe(true);
    expect(tem('simbolo', 'useCompras.membroQueNaoExiste')).toBe(true);
  });
  test('relação, fonte e espaço de ID da evolução são conferidos', () => {
    expect(tem('relacionada', 'EVO-NAO-EXISTE-999')).toBe(true);
    expect(tem('fonte', 'L999999') || tem('fonte', '999999')).toBe(true);
    expect(tem('id-sem-registro', 'EVO-ZZTESTE-001')).toBe(true);
    expect(tem('id-espaco', 'XPTO-1')).toBe(true);
    expect(saida.erros.some(e => e.onde.includes('EVO-M-001'))).toBe(false);
  });
});

describe('docs:gerar é determinístico', () => {
  test('gerar de novo não muda nada', () => {
    expect(() => execFileSync(process.execPath, ['scripts/contexto/gerar-docs.js', '--conferir'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })).not.toThrow();
  });
});
