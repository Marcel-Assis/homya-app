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
      '- id: EVO-M-900',
      '  titulo: Manual certa',
      '  modulos: [compras]',
      '- id: XPTO-1',
      '  titulo: Fora dos espaços',
      '  modulos: [compras]',
      '',
    ].join('\n'));
    /* 4. regras (revisão de 24/11, ponto 4): evidência inexistente, estado que promete mais do que tem, integração e revisão incoerentes */
    const troca = (rel: string, de: string, para: string) => {
      const p = path.join(tmp, rel), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(de)) throw new Error(`fixture: ${de} não está em ${rel}`);
      fs.writeFileSync(p, t.replace(de, para));
    };
    troca('docs/product/catalogos/funcionalidades/compras.yaml', 'evidencia: src/dados/regras/compras.ts#secaoDe', 'evidencia: src/dados/regras/compras.ts#regraQueNaoExiste');
    {
      const p = path.join(tmp, 'docs/product/catalogos/funcionalidades/dinheiro.yaml'), t = fs.readFileSync(p, 'utf8'), i = t.indexOf('id: dinheiro.bolsos');
      fs.writeFileSync(p, t.slice(0, i) + t.slice(i).replace('regras_estado: parcial', 'regras_estado: lido-no-codigo'));
    }
    troca('docs/product/catalogos/integracoes.yaml', 'falha: lido, offline: lido, desfazer: parcial}', 'falha: lido, offline: lido, desfazer: nao-verificado}');
    troca('docs/evolution/importacao/revisao-sem-proposta.yaml', 'ids: [F-039, F-012, F-023]', 'ids: [F-999]');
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
    expect(saida.erros.some(e => `${e.onde} ${e.msg}`.includes('EVO-M-900'))).toBe(false);
  });
  test('regra com evidência que não existe, "lido-no-codigo" sem evidência, integração incoerente e revisão com ID inexistente travam', () => {
    expect(tem('simbolo', 'compras.ts#regraQueNaoExiste')).toBe(true);
    expect(tem('regras', 'dinheiro.bolsos')).toBe(true);
    expect(tem('verificacao', 'desfazer escrito, mas verificacao.desfazer = nao-verificado')).toBe(true);
    expect(tem('revisao', 'F-999')).toBe(true);
  });
});

describe('docs:gerar é determinístico', () => {
  test('gerar de novo não muda nada', () => {
    execFileSync(process.execPath, ['scripts/contexto/gerar-docs.js'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
    expect(() => execFileSync(process.execPath, ['scripts/contexto/gerar-docs.js', '--conferir'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })).not.toThrow();
  });
});

describe('reconhecimento cego (textos sorteados, não escolhidos à mão; semente fixa para repetir)', () => {
  /* eslint-disable @typescript-eslint/no-require-imports */
  const fs = require('fs');
  const B = require('../scripts/contexto/lib/base');
  const { base, alternativas } = require('../scripts/contexto/lib/consulta');
  const sorteio = (semente: number) => () => {
    semente = (semente + 0x6d2b79f5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const amostra = <T,>(l: T[], n: number, semente: number) => {
    const r = sorteio(semente);
    const c = [...l];
    const out: T[] = [];
    while (out.length < n && c.length) out.push(c.splice(Math.floor(r() * c.length), 1)[0]);
    return out;
  };
  const achaALinha = (texto: string, arq: string, linha: number) =>
    resolver(texto).some((a: { tipo: string; item: { arquivo?: string; de?: number } }) => ['texto-da-tela', 'trecho-no-codigo'].includes(a.tipo) && a.item.arquivo === arq && Math.abs((a.item.de || 0) - linha) <= 1);

  test('20 textos da tela sorteados: a linha exata aparece, mesmo quando a frase casa com um catálogo', () => {
    const ix = base().ix;
    const todos: [string, number, string][] = [];
    const conta = new Map<string, number>();
    for (const [p, ts] of Object.entries(ix.textos as Record<string, [number, string][]>)) for (const [ln, t] of ts) {
      if (t.length < 12 || /[{}$]/.test(t)) continue;
      todos.push([p, ln, t]);
      conta.set(B.normal(t), (conta.get(B.normal(t)) || 0) + 1);
    }
    const unicos = todos.filter(([, , t]) => conta.get(B.normal(t)) === 1);
    const falhas = amostra(unicos, 20, 2411).filter(([p, ln, t]) => !achaALinha(t, p, ln));
    expect(falhas).toEqual([]);
  });
  test('alias exato não oculta a linha da interface Minhas listas', () => { expect(achaALinha('Minhas listas', 'src/app/(abas)/eu/listas.tsx', 22)).toBe(true); });

  test('10 mensagens de erro sorteadas (setErro no código): a linha exata aparece', () => {
    const msgs: [string, number, string][] = [];
    for (const p of Object.keys(base().ix.codeMap).filter((x: string) => x.startsWith('src/')))
      fs.readFileSync(p, 'utf8').split('\n').forEach((l: string, i: number) => {
        const m = l.match(/setErro\('([^'{}$]{12,})'/);
        if (m) msgs.push([p, i + 1, m[1]]);
      });
    const vezes = new Map<string, number>();
    for (const [, , t] of msgs) vezes.set(t, (vezes.get(t) || 0) + 1);
    const falhas = amostra(msgs.filter(([, , t]) => vezes.get(t) === 1), 10, 1124).filter(([p, ln, t]) => !achaALinha(t, p, ln));
    expect(falhas).toEqual([]);
  });

  test('símbolo homônimo: context e impact dizem que há outra leitura', () => {
    const r = resolver('JanelaItem');
    const alts = alternativas(r).map((a: { item: { id: string } }) => a.item.id);
    expect(r[0].item.id).toMatch(/#JanelaItem$/);
    expect(alts.some((id: string) => id !== r[0].item.id && id.endsWith('#JanelaItem'))).toBe(true);
    const run = (s: string) => execFileSync(process.execPath, [`scripts/contexto/${s}.js`, 'JanelaItem'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).toString();
    expect(run('contexto')).toMatch(/Símbolo homônimo/);
    expect(run('impacto')).toMatch(/Ambíguo: usei/);
  });

  test('dependência por JSX: o componente usado só como <SeloRede/> leva à tela que o mostra', () => {
    const saida = execFileSync(process.execPath, ['scripts/contexto/impacto.js', 'src/components/SeloRede.tsx#SeloRede', '--json'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).toString();
    const o = JSON.parse(saida);
    const usam = o.arquivosAfetados.filter((x: { nivel: number }) => x.nivel === 1).map((x: { arquivo: string }) => x.arquivo);
    expect(usam.length).toBeGreaterThan(0);
    for (const u of usam) expect(fs.readFileSync(u, 'utf8')).toMatch(/<SeloRede\b|SeloRede/);
  });

  test('modo compacto para um ponto já localizado (arquivo:linha)', () => {
    const saida = execFileSync(process.execPath, ['scripts/contexto/contexto.js', 'src/dados/fila.ts:200'], { encoding: 'utf8' }).toString();
    expect(saida).toMatch(/\(compacto\)/);
    expect(saida).toMatch(/Leia: src\/dados\/fila\.ts:\d+-\d+ \(enviar/);
    expect(saida.length).toBeLessThan(2500);
  });
});

/* npm run verificar: os casos de falha nunca viram verde (revisão do Marcel, 24/11). Testa a leitura dos resultados sem rodar tsc nem jest. */
describe('verificar: sem verde enganoso', () => {
  const V = require('../scripts/contexto/lib/verificacao');
  const r = (o: object) => ({ ok: true, status: 0, erro: undefined, saida: '', ...o });

  test('sem a base origin/main falha e diz o que fazer, em vez de olhar só o que não foi commitado', () => {
    const git = (a: string[]) => (a[0] === 'merge-base' ? { ok: false, linhas: [] } : { ok: true, linhas: ['x.ts'] });
    expect(V.arquivosMudados(git).erro).toMatch(/origin\/main/);
    const gitDiffQuebra = (a: string[]) => (a[0] === 'diff' ? { ok: false, linhas: [] } : { ok: true, linhas: ['abc'] });
    expect(V.arquivosMudados(gitDiffQuebra).erro).toMatch(/git falhou/);
    const bom = (a: string[]) => ({ ok: true, linhas: a[0] === 'merge-base' ? ['abc'] : ['a.ts', 'b.ts'] });
    expect(V.arquivosMudados(bom).arquivos).toEqual(['a.ts', 'b.ts']);
  });
  test('falha ao iniciar, interrupção ou código diferente de zero sem erro reconhecido é vermelho com o motivo', () => {
    expect(V.lerTipos(r({ ok: false, status: null, erro: 'spawn tsc ENOENT' }))).toMatchObject({ ok: false, erros: [expect.stringMatching(/não iniciou/)] });
    expect(V.lerTipos(r({ ok: false, status: null }))).toMatchObject({ ok: false, erros: [expect.stringMatching(/interrompido/)] });
    expect(V.lerTipos(r({ ok: false, status: 2, saida: 'algo estranho' }))).toMatchObject({ ok: false, erros: [expect.stringMatching(/código 2: algo estranho/)] });
    expect(V.lerTipos(r({ ok: false, status: 2, saida: 'a.ts(1,2): error TS2322: x' })).erros).toEqual(['a.ts(1,2): error TS2322: x']);
    expect(V.lerTipos(r({})).ok).toBe(true);
  });
  test('docs:check e lint exigem o comando ok E a saída entendida', () => {
    expect(V.lerDocs(r({ saida: '' })).ok).toBe(false); // saída vazia com código 0
    expect(V.lerDocs(r({ ok: false, status: 1, saida: '{"erros":[]}' })).ok).toBe(false); // código 1 sem erro listado
    expect(V.lerDocs(r({ saida: '{"erros":[{"tipo":"link","onde":"a.md","msg":"quebrado"}]}' }))).toMatchObject({ ok: false, erros: ['[link] a.md: quebrado'] });
    expect(V.lerDocs(r({ saida: '{"erros":[],"avisos":[1]}' })).ok).toBe(true);
    expect(V.lerLint(r({ saida: 'Oops' }), '/').ok).toBe(false);
    expect(V.lerLint(r({ ok: false, status: 2, saida: '[]' }), '/').ok).toBe(false);
    expect(V.lerLint(r({ saida: '[{"filePath":"/src/a.ts","messages":[]}]' }), '/').ok).toBe(true);
  });
  test('jest: sem relatório é vermelho; zero testes é "nenhum", não cobertura; a falha traz a mensagem sem a pilha', () => {
    expect(V.lerJest(r({}), null, '/')).toMatchObject({ ok: false, erros: [expect.stringMatching(/sem o relatório/)] });
    expect(V.lerJest(r({}), { numTotalTests: 0, numPassedTests: 0, testResults: [] }, '/')).toMatchObject({ ok: true, nenhum: true });
    const falha = {
      numTotalTests: 2, numPassedTests: 1,
      testResults: [{ name: '/t/a.test.ts', status: 'failed', assertionResults: [{ status: 'failed', fullName: 'x', failureMessages: ['Error: esperado 1\n    at f (a.ts:1)\nError name: "Error"\nrecebido 2'] }] }],
    };
    const v = V.lerJest(r({ ok: false, status: 1 }), falha, '/');
    expect(v).toMatchObject({ ok: false, n: '1/2', nenhum: false });
    expect(v.erros[0]).toBe('t/a.test.ts › x: Error: esperado 1 | recebido 2');
    expect(V.lerJest(r({ ok: false, status: 1 }), { numTotalTests: 1, numPassedTests: 1, testResults: [] }, '/').ok).toBe(false);
  });
});


describe('fronteiras de navegação e instalação', () => {
  test('cada rota estática das abas é registrada uma única vez', () => {
    const fs = require('node:fs');
    const fonte: string = fs.readFileSync('src/app/(abas)/_layout.tsx', 'utf8');
    const nomes = Array.from(fonte.matchAll(/<Tabs\.Screen\s+name="([^"]+)"/g), m => m[1]);
    expect(nomes).toContain('rotina');
    expect(nomes).toContain('metas');
    expect(nomes.length).toBe(new Set(nomes).size);
  });
  test('janela de instalação compartilhada não reintroduz ciclo entre os dois avisos', () => {
    const fs = require('node:fs');
    const ler = (nome: string) => fs.readFileSync('src/components/hoje/' + nome + '.tsx', 'utf8');
    const imports = (nome: string) => analisarArquivo('src/components/hoje/' + nome + '.tsx', ler(nome)).imports.map((i: { spec: string }) => i.spec);
    expect(imports('Instalar')).toContain('./JanelaInstalar');
    expect(imports('LigarAvisos')).toContain('./JanelaInstalar');
    expect(imports('LigarAvisos')).not.toContain('./Instalar');
    expect(imports('JanelaInstalar')).not.toContain('./LigarAvisos');
    expect(imports('JanelaInstalar')).not.toContain('./Instalar');
  });
});
