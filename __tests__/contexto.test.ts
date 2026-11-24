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
