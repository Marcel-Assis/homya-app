/* Os widgets da tela inicial: o que cada foto mostra (fotos.ts) e se cada desenho roda sozinho, como no celular (ios.tsx, android.tsx):
   o widget roda separado do app, então o teste pega o texto da função ('widget') e roda com peças de mentira, em todos os tamanhos,
   com a foto cheia, vazia e antes da primeira foto. Também confere que só usa peças que o widget de cada sistema tem. */
import { montarHoje, resumoDoDia, textoDoResumo, type Dados, type Tarefa } from '../src/dados/regras/hoje';
import { coresDoWidget, diaCurto, ESCONDIDO, fotoCompras, fotoDinheiro, fotoHabito, fotoHoje, habitoW, type ParDeCores } from '../src/widgets/fotos';
import { coresDe } from '../src/tema/tokens';

jest.mock('expo-widgets', () => ({ createWidget: (nome: string, layout: unknown) => ({ nome, layout }) }));

const EU = 'eu', H = '2026-10-21';
const cores: ParDeCores = { claro: coresDoWidget(coresDe('claro', 'indigo')), escuro: coresDoWidget(coresDe('escuro', 'indigo')) };
const t = (o: Partial<Tarefa>): Tarefa =>
  ({ id: o.title ?? 'x', household_id: 'c', title: 'x', due_date: H, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null, ...o }) as Tarefa;
const base = (o: Partial<Dados>): Dados => ({ tarefas: [], conclusoes: [], contas: [], pagamentos: [], compromissos: [], membros: [{ user_id: EU, display_name: 'Gus', avatar: null }] as Dados['membros'], ...o });

function hojeDe(d: Dados) {
  const h = montarHoje(d, EU, H, 540),
    R = resumoDoDia(h, 0, 540),
    TR = textoDoResumo(R);
  return fotoHoje({ itens: h.itens, resumo: R, titulo: TR.titulo, linha: TR.linha, mercado: '7 itens', cores, agora: new Date(2026, 9, 21, 9) });
}

test('Hoje: o mesmo Para hoje do app, com o que venceu primeiro e a hora no detalhe', () => {
  const f = hojeDe(base({ tarefas: [t({ title: 'Lixo', due_time: '20:00:00' }), t({ title: 'Louça' }), t({ title: 'Luz', due_date: '2026-10-20' })] }));
  expect(f.dia).toBe('qua, 21/out');
  expect(f.falta).toBe(3);
  expect(f.venceu).toBe('1 venceu');
  expect(f.proximo).toBe('Lixo, 20h');
  expect(f.linhas).toEqual([
    { t: 'Luz', d: 'venceu ontem', e: 'atrasado' },
    { t: 'Lixo', d: '20h', e: 'normal' },
    { t: 'Louça', d: '', e: 'normal' },
  ]);
  expect(f.url).toBe('homya:///');
});

test('Hoje: dia livre ensina como no app', () => {
  const f = hojeDe(base({}));
  expect(f.falta).toBe(0);
  expect(f.linhas).toEqual([]);
  expect(f.titulo).toBe('Seu dia está livre');
});

test('Hoje: até 6 linhas, o resto vira "e mais"', () => {
  const f = hojeDe(base({ tarefas: Array.from({ length: 9 }, (_, i) => t({ title: `T${i}` })) }));
  expect(f.linhas).toHaveLength(6);
  expect(f.mais).toBe(3);
});

test('Hábito: o principal é o primeiro que ainda falta; feito diz "feito"', () => {
  const agua = habitoW({ id: 'a', title: 'Água' }, { pct: 0.625, val: '1,3 L', de: '2 L hoje', falta: 'faltam 700 ml' });
  const treino = habitoW({ id: 't', title: 'Treino' }, { pct: 1, val: '3', de: '3 na semana', falta: '' });
  expect(agua).toMatchObject({ texto: '1,3 L de 2 L hoje', pct: 0.625, feito: false, url: 'homya:///habito/a?de=hoje' });
  expect(treino).toMatchObject({ texto: 'feito', feito: true });
  expect(fotoHabito([treino, agua], cores).principal?.nome).toBe('Água');
  expect(fotoHabito([], cores)).toMatchObject({ principal: null, url: 'homya:///eu' });
});

test('Compras: só o que falta, até 6 nomes', () => {
  const lista = ['Leite', 'Pão', 'Café', 'Ovos', 'Arroz', 'Feijão', 'Sal', 'Óleo'].map((title, i) => ({ title, checked: i === 1 }));
  const f = fotoCompras(lista, cores);
  expect(f.n).toBe(7);
  expect(f.itens).toEqual(['Leite', 'Café', 'Ovos', 'Arroz', 'Feijão', 'Sal']);
  expect(f.mais).toBe(1);
});

test('Dinheiro: o valor vai escondido até a pessoa ligar; a conta que venceu vem antes da próxima', () => {
  const x = { falta: 1240, n: 3, velhas: [{ titulo: 'Luz', venc: '2026-10-20' }], abertas: [{ titulo: 'Net', venc: '2026-10-25' }], mostrar: false, hoje: H };
  const f = fotoDinheiro(x, cores);
  expect(f).toMatchObject({ valor: ESCONDIDO, contas: '3 contas no mês', urgente: 'Luz venceu 20/10', atrasada: true, tudoPago: false, url: 'homya:///dinheiro' });
  expect(fotoDinheiro({ ...x, mostrar: true }, cores).valor).toBe('R$ 1.240');
  expect(fotoDinheiro({ ...x, velhas: [], abertas: [{ titulo: 'Net', venc: H }] }, cores).urgente).toBe('Net vence hoje');
  expect(fotoDinheiro({ ...x, n: 0, velhas: [], abertas: [] }, cores)).toMatchObject({ contas: 'Tudo pago no mês', urgente: '', tudoPago: true });
});

test('as cores do widget vêm dos tokens, nos dois modos', () => {
  expect(cores.claro.destaque).toBe(coresDe('claro', 'indigo').primary);
  expect(cores.escuro.fundo).toBe(coresDe('escuro', 'indigo').card);
  expect(diaCurto(new Date(2026, 9, 31))).toBe('sáb, 31/out');
});

/* ---------- os desenhos, rodando como no widget ---------- */
type Feito = { nome: string; layout: string };
/* roda o texto da função com peças de mentira: cada nome que não é do JavaScript vira uma peça, e o teste guarda quais foram usados */
function rodar(layout: string, props: unknown, env: Record<string, unknown>, usados: Set<string>) {
  const pecas = new Proxy({} as Record<string, unknown>, {
    has: (_, k) => typeof k === 'string' && !(k in globalThis),
    get: (_, k: string) => {
      if (k === Symbol.unscopables as unknown) return undefined;
      if (k === '_jsx' || k === '_jsxs') return (type: unknown, p: Record<string, unknown>) => (typeof type === 'function' ? (type as (x: unknown) => unknown)(p) : { type, props: p });
      usados.add(k);
      return (...a: unknown[]) => ({ peca: k, a });
    },
  });
  // eslint-disable-next-line no-new-func
  const fn = new Function('pecas', `with (pecas) { return (${layout}); }`)(pecas) as (p: unknown, e: unknown) => unknown;
  const arvore = fn(props, env);
  expect(arvore).toBeTruthy();
  return JSON.stringify(arvore);
}

const fotosCheias = () => {
  const hoje = hojeDe(base({ tarefas: [t({ title: 'Lixo', due_time: '20:00:00' }), t({ title: 'Luz', due_date: '2026-10-20' })] }));
  const hs = [habitoW({ id: 'a', title: 'Água' }, { pct: 0.5, val: '1 L', de: '2 L hoje', falta: '' }), habitoW({ id: 't', title: 'Treino' }, { pct: 1, val: '3', de: '3', falta: '' })];
  return {
    Hoje: [hoje, hojeDe(base({}))],
    Habito: [fotoHabito(hs, cores), fotoHabito([], cores)],
    Compras: [fotoCompras([{ title: 'Leite', checked: false }], cores), fotoCompras([], cores)],
    Dinheiro: [
      fotoDinheiro({ falta: 80, n: 1, velhas: [], abertas: [{ titulo: 'Net', venc: H }], mostrar: false, hoje: H }, cores),
      fotoDinheiro({ falta: 0, n: 0, velhas: [], abertas: [], mostrar: true, hoje: H }, cores),
    ],
  } as Record<string, unknown[]>;
};

const FAMILIAS = ['systemSmall', 'systemMedium', 'systemLarge', 'accessoryCircular', 'accessoryRectangular', 'accessoryInline', undefined];
/* as peças que cada widget tem (o resto aparece como "View not found" no Android) */
const PECAS_ANDROID = new Set(['Box', 'Button', 'Checkbox', 'CircularProgressIndicator', 'Column', 'Image', 'LazyColumn', 'LinearProgressIndicator', 'Row', 'Spacer', 'Switch', 'Text', 'TextButton',
  'background', 'cornerRadius', 'fillMaxHeight', 'fillMaxSize', 'fillMaxWidth', 'height', 'padding', 'paddingAll', 'size', 'width', 'wrapContentHeight', 'wrapContentWidth']);

test.each(['ios', 'android'] as const)('os 4 widgets do %s rodam sozinhos em todos os tamanhos e modos', so => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const W = require(`../src/widgets/${so}`) as Record<string, Feito>;
  const ui = so === 'ios' ? { ...require('@expo/ui/swift-ui'), ...require('@expo/ui/swift-ui/modifiers') } : { ...require('@expo/ui/jetpack-compose'), ...require('@expo/ui/jetpack-compose/modifiers') };
  const fotos = fotosCheias();
  expect(Object.keys(W).sort()).toEqual(['Compras', 'Dinheiro', 'Habito', 'Hoje']);
  for (const [nome, w] of Object.entries(W)) {
    expect(w.nome).toBe(nome);
    expect(typeof w.layout).toBe('string');
    const usados = new Set<string>();
    for (const colorScheme of ['light', 'dark'])
      for (const widgetFamily of so === 'ios' ? FAMILIAS : [undefined])
        for (const p of [...fotos[nome], {}, undefined]) {
          const s = rodar(w.layout, p, { colorScheme, widgetFamily }, usados);
          if (p && nome === 'Dinheiro' && (p as { valor: string }).valor === ESCONDIDO && !(p as { tudoPago: boolean }).tudoPago && widgetFamily !== 'accessoryInline' && widgetFamily !== 'accessoryRectangular' && widgetFamily !== 'accessoryCircular')
            expect(s).not.toContain('R$ 80');
        }
    /* cada peça usada existe no Expo UI do sistema, e no Android, no que o widget sabe desenhar */
    for (const u of usados) {
      expect(ui[u]).toBeDefined();
      if (so === 'android') expect(PECAS_ANDROID.has(u)).toBe(true);
    }
  }
});

test('o toque abre o app no lugar: widgetURL no iPhone, o target homya:// no Android', () => {
  const ios = require('../src/widgets/ios') as Record<string, Feito>,
    and = require('../src/widgets/android') as Record<string, Feito>;
  const f = fotosCheias();
  const u = new Set<string>();
  expect(rodar(ios.Dinheiro.layout, f.Dinheiro[0], { colorScheme: 'light', widgetFamily: 'systemSmall' }, u)).toContain('homya:///dinheiro');
  expect(rodar(and.Compras.layout, f.Compras[0], { colorScheme: 'light' }, u)).toContain('"target":"homya:///compras"');
});

test('nenhuma palavra quebra no meio: todo texto tem um limite de linhas (e no iPhone, diminui um pouco antes de cortar)', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require('fs') as { readFileSync: (c: string, e: string) => string };
  const ler = (so: string) => fs.readFileSync(`src/widgets/${so}.tsx`, 'utf8');
  const ios = ler('ios').match(/<Text modifiers=\{\[font\([^\]]*\]\}/g) ?? [];
  expect(ios.length).toBeGreaterThan(20);
  for (const t of ios) expect(t).toMatch(/lineLimit\(\d\).*minimumScaleFactor/);
  const and = ler('android').match(/<Text color=[^>]*>/g) ?? [];
  expect(and.length).toBeGreaterThan(10);
  for (const t of and) expect(t).toContain('maxLines=');
});
