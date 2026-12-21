/* Os widgets da tela inicial: o que cada foto mostra (fotos.ts) e se cada desenho roda sozinho, como no celular (ios.tsx, android.tsx):
   o widget roda separado do app, então o teste pega o texto da função ('widget') e roda com peças de mentira, em todos os tamanhos,
   com a foto cheia, vazia e antes da primeira foto. Também confere que só usa peças que o widget de cada sistema tem. */
import { montarHoje, resumoDoDia, textoDoResumo, type Dados, type Tarefa } from '../src/dados/regras/hoje';
import { coresDoWidget, diaCurto, ESCONDIDO, fotoAdicionar, fotoCompras, fotoDinheiro, fotoHabito, fotoHoje, habitoW, paresDeCores, URLS_ADICIONAR, type ParDeCores } from '../src/widgets/fotos';
import { avisoDasMarcas, juntarMarcas, planoDasMarcas } from '../src/widgets/marcadas';
import { CORES_DA_CASA, coresSeda } from '../src/tema/seda';

jest.mock('expo-widgets', () => ({ createWidget: (nome: string, layout: unknown) => ({ nome, layout }) }));

const EU = 'eu', H = '2026-10-21';
const cores: ParDeCores = paresDeCores('verde');
const t = (o: Partial<Tarefa>): Tarefa =>
  ({ id: o.title ?? 'x', household_id: 'c', title: 'x', due_date: H, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null, ...o }) as Tarefa;
const base = (o: Partial<Dados>): Dados => ({ tarefas: [], conclusoes: [], contas: [], pagamentos: [], compromissos: [], membros: [{ user_id: EU, display_name: 'Gus', avatar: null }] as Dados['membros'], ...o });

function hojeDe(d: Dados, o: Partial<Parameters<typeof fotoHoje>[0]> = {}) {
  const h = montarHoje(d, EU, H, 540),
    R = resumoDoDia(h, 0, 540),
    TR = textoDoResumo(R);
  return fotoHoje({ itens: h.itens, resumo: R, titulo: TR.titulo, linha: TR.linha, cores, agora: new Date(2026, 9, 21, 9), eu: EU, comCasa: d.membros.length > 1, ...o });
}

test('Hoje: a agenda do Hoje, com o que venceu primeiro, a hora na coluna e a faixa da categoria', () => {
  const f = hojeDe(base({ tarefas: [t({ title: 'Lixo', due_time: '20:00:00' }), t({ title: 'Louça' }), t({ title: 'Luz', due_date: '2026-10-20' })] }));
  expect(f.dia).toBe('qua, 21 out');
  expect(f.sigla).toBe('qua 21');
  expect(f.falta).toBe(3);
  expect(f.rotulo).toBe('0 de 3 feitas');
  expect(f.segs).toEqual([false, false, false]);
  expect(f.venceu).toBe('1 venceu');
  expect(f.proximo).toBe('Lixo, 20h');
  expect(f.linhas).toEqual([
    { semana: 'TER', dia: '20', cat: 'limpeza', t: 'Luz', d: 'atrasada desde ontem', venceu: true, id: 'Luz' },
    { semana: '', dia: '20h', cat: 'limpeza', t: 'Lixo', d: '', venceu: false, id: 'Lixo' },
    { semana: 'TODO\nDIA', dia: '', cat: 'limpeza', t: 'Louça', d: '', venceu: false, id: 'Louça' },
  ]);
  expect(f.url).toBe('homya:///');
  expect(f.urlPedir).toBe('');
});

test('Hoje: "sua vez" com mais gente na casa, o Amanhã e o "Peça ao Homya…" só com a IA liberada', () => {
  const membros = [{ user_id: EU, display_name: 'Gus', avatar: null }, { user_id: 'ana', display_name: 'Ana', avatar: null }] as Dados['membros'];
  const f = hojeDe(base({ membros, tarefas: [t({ title: 'Lixo', assigned_to: EU })] }), {
    comIA: true,
    amanha: [{ titulo: 'Luz', tipo: 'conta', detalhe: 'R$ 212,40', hora: null }, { titulo: 'Dentista', tipo: 'compromisso', detalhe: '', hora: '09:00' }, { titulo: 'X', tipo: 'tarefa', detalhe: '', hora: null }],
  });
  expect(f.linhas[0].d).toBe('sua vez');
  expect(f.amanha).toEqual([
    { semana: 'TODO\nDIA', dia: '', cat: 'casa', t: 'Luz', d: 'R$ 212,40', venceu: false, id: '' },
    { semana: '', dia: '09h', cat: 'servicos', t: 'Dentista', d: '', venceu: false, id: '' },
  ]);
  expect(f.urlPedir).toBe('homya:///pedir');
});

test('Hoje: o valor da conta vai escondido sem "Mostrar valores no widget" e, aberto, na moeda dela', () => {
  const it = (o: object) => ({ tipo: 'conta', id: 'c', titulo: 'Netflix', detalhe: ['vence hoje'], estado: 'hoje', hora: null, valor: 19.9, moeda: 'USD', simples: true, ...o });
  const R = { feitas: 0, total: 1, venceu: 0, proxima: null, primeira: null };
  const de = (mostrar: boolean) => fotoHoje({ itens: [it({}) as never], resumo: R, titulo: '', linha: '', cores, agora: new Date(2026, 9, 21, 9), mostrar }).linhas[0].d;
  expect(de(false)).toBe(`${ESCONDIDO} · vence hoje`);
  expect(de(true)).toBe('US$ 19,90 · vence hoje');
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
  expect(f.estimativa).toBe('');
  expect(fotoCompras(lista, cores, { total: 144.6, conhecidos: 4 }).estimativa).toBe('uns R$ 145');
  expect(fotoCompras([], cores, { total: 10, conhecidos: 1 }).estimativa).toBe('');
});

test('Contas da casa: os valores vão escondidos até a pessoa ligar; a conta que venceu vem antes da próxima, com quem paga', () => {
  const ana = { nome: 'Ana', n: 2 as const };
  const x = { falta: 1240, n: 3, mes: 'outubro', pagas: 5, velhas: [{ titulo: 'Luz', venc: '2026-10-20', quem: ana }], abertas: [{ titulo: 'Net', venc: '2026-10-25' }], mostrar: false, hoje: H };
  const f = fotoDinheiro({ ...x, acerto: { frase: 'Marcel te deve', v: 82 } }, cores);
  expect(f).toMatchObject({ valor: ESCONDIDO, contagem: '5 de 8 contas pagas', urgente: 'Luz venceu ontem', tudoPago: false, url: 'homya:///dinheiro', mes: 'outubro' });
  expect(f.pilula).toEqual({ tom: 'erro', texto: '1 atrasada' });
  expect(f.proxima).toEqual({ semana: 'TER', dia: '20', t: 'Luz', d: 'venceu ontem', venceu: true, quem: ana });
  expect(f.acerto).toBe(`Marcel te deve ${ESCONDIDO}`);
  const aberto = fotoDinheiro({ ...x, mostrar: true, acerto: { frase: 'Você deve a Ana', v: 82.5 } }, cores);
  expect(aberto.valor).toBe('R$ 1.240');
  expect(aberto.acerto).toBe('Você deve a Ana R$ 82,50');
  const hoje = fotoDinheiro({ ...x, velhas: [], abertas: [{ titulo: 'Net', venc: H, quem: { nome: 'você', n: 1 } }] }, cores);
  expect(hoje).toMatchObject({ urgente: 'Net vence hoje', pilula: { tom: 'ok', texto: 'em dia' } });
  expect(hoje.proxima).toMatchObject({ d: 'vence hoje', venceu: false, quem: { nome: 'você', n: 1 } });
  expect(fotoDinheiro({ ...x, velhas: [] }, cores).urgente).toBe('Net vence dia 25');
  expect(fotoDinheiro({ ...x, n: 0, velhas: [], abertas: [] }, cores)).toMatchObject({ pilula: { tom: 'ok', texto: 'tudo pago' }, urgente: '', tudoPago: true, proxima: null });
  expect(fotoDinheiro({ ...x, n: 0, pagas: 0, velhas: [], abertas: [] }, cores)).toMatchObject({ pilula: null, contagem: 'Nenhuma conta no mês' });
  expect(fotoDinheiro({ ...x, pagou: { nome: 'Ana', titulo: 'Água', dia: '2026-10-20' } }, cores).pagou).toBe('Água: paga por Ana · ontem');
});

/* a luz da cor da casa vaza de um canto do widget do iPhone: o texto continua AA (4,5:1) em cima de cada parada do degradê */
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
test.each(CORES_DA_CASA.flatMap(c => (['escuro', 'claro'] as const).map(m => [m, c.id] as const)))('as cores do widget no tema %s, cor da casa %s: vêm da Seda e o texto é AA sobre a luz', (modo, cor) => {
  const w = coresDoWidget(modo, cor),
    s = coresSeda(modo, cor);
  expect(w.texto).toBe(s.texto);
  expect(w.marca).toBe(s.marca);
  expect(w.superficie).toBe(s.superficie);
  for (const fundo of [w.fundo, w.luz, w.brilho, w.superficie]) {
    expect(contraste(w.texto, fundo)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(w.suave, fundo)).toBeGreaterThanOrEqual(4.5);
  }
  /* a linha venceu, em vermelho, também é texto */
  for (const fundo of [w.fundo, w.luz, w.brilho, w.superficie]) expect(contraste(w.erro, fundo)).toBeGreaterThanOrEqual(4.5);
  for (const k of ['casa', 'limpeza', 'compras', 'servicos', 'marca'] as const) expect(contraste(w[k], w.fundo)).toBeGreaterThanOrEqual(3);
  expect(contraste(w.erro, w.erroFundo)).toBeGreaterThanOrEqual(4.5);
  expect(contraste(w.ok, w.okFundo)).toBeGreaterThanOrEqual(4.5);
  expect(contraste(w.m1Texto, w.m1)).toBeGreaterThanOrEqual(4.5);
  expect(contraste(w.m2Texto, w.m2)).toBeGreaterThanOrEqual(4.5);
});

test('o dia curto', () => {
  expect(diaCurto(new Date(2026, 9, 31))).toBe('sáb, 31 out');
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
  const hoje = hojeDe(base({ tarefas: [t({ title: 'Lixo', due_time: '20:00:00' }), t({ title: 'Luz', due_date: '2026-10-20' })] }), {
    comIA: true,
    amanha: [{ titulo: 'Luz', tipo: 'conta', detalhe: 'R$ 212,40', hora: '09:00' }],
  });
  const hs = [habitoW({ id: 'a', title: 'Água' }, { pct: 0.5, val: '1 L', de: '2 L hoje', falta: '' }), habitoW({ id: 't', title: 'Treino' }, { pct: 1, val: '3', de: '3', falta: '' })];
  return {
    Hoje: [hoje, hojeDe(base({})), { ...hoje, marcadas: [{ id: 'Lixo', dia: H }] }],
    Adicionar: [fotoAdicionar(cores)],
    Habito: [fotoHabito(hs, cores), fotoHabito([], cores)],
    Compras: [fotoCompras([{ title: 'Leite', checked: false }, { title: 'Pão', checked: false }, { title: 'Café', checked: false }], cores, { total: 30, conhecidos: 2 }), fotoCompras([], cores)],
    Dinheiro: [
      fotoDinheiro({ falta: 80, n: 1, mes: 'outubro', pagas: 2, velhas: [], abertas: [{ titulo: 'Net', venc: H, quem: { nome: 'Ana', n: 2 } }], pagou: { nome: 'Ana', titulo: 'Água', dia: H }, acerto: { frase: 'Ana te deve', v: 80 }, mostrar: false, hoje: H }, cores),
      fotoDinheiro({ falta: 0, n: 0, mes: 'outubro', pagas: 0, velhas: [], abertas: [], mostrar: true, hoje: H }, cores),
    ],
  } as Record<string, unknown[]>;
};

const FAMILIAS = ['systemSmall', 'systemMedium', 'systemLarge', 'accessoryCircular', 'accessoryRectangular', 'accessoryInline', undefined];
/* as peças que cada widget tem (o resto aparece como "View not found" no Android) */
const PECAS_ANDROID = new Set(['Box', 'Button', 'Checkbox', 'CircularProgressIndicator', 'Column', 'Image', 'LazyColumn', 'LinearProgressIndicator', 'Row', 'Spacer', 'Switch', 'Text', 'TextButton',
  'background', 'cornerRadius', 'fillMaxHeight', 'fillMaxSize', 'fillMaxWidth', 'height', 'padding', 'paddingAll', 'size', 'width', 'wrapContentHeight', 'wrapContentWidth']);

test.each(['ios', 'android'] as const)('os 5 widgets do %s rodam sozinhos em todos os tamanhos e modos', so => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const W = require(`../src/widgets/${so}`) as Record<string, Feito>;
  const ui = so === 'ios' ? { ...require('@expo/ui/swift-ui'), ...require('@expo/ui/swift-ui/modifiers') } : { ...require('@expo/ui/jetpack-compose'), ...require('@expo/ui/jetpack-compose/modifiers') };
  const fotos = fotosCheias();
  expect(Object.keys(W).sort()).toEqual(['Adicionar', 'Compras', 'Dinheiro', 'Habito', 'Hoje']);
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

/* o widget do Android (Glance) ignora em silêncio o que não sabe desenhar, e o layout quebra (print do Gus num Huawei, 08/12/2026):
   espaço entre peças, "esquerda e direita", peso de letra médio e a cor da barra de progresso. O desenho não usa nada disso */
test('Android: só o que o widget sabe desenhar, e as imagens do fundo e da prévia existem', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require('fs') as { readFileSync: (c: string, e: string) => string; existsSync: (c: string) => boolean };
  const and = fs.readFileSync('src/widgets/android.tsx', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  expect(and).not.toMatch(/spacedBy|spaceBetween|spaceAround|spaceEvenly|LinearProgressIndicator/);
  expect(and).not.toMatch(/fontWeight: '(500|600)'/);
  /* o fundo de cada cor da casa, nos dois modos e nos dois formatos, e a prévia de cada widget do app.json */
  for (const c of CORES_DA_CASA)
    for (const m of ['escuro', 'claro'] as const) {
      expect(coresDoWidget(m, c.id).fundoAndroid).toBe(`widget_fundo_${c.id}_${m}`);
      for (const f of ['largo', 'quadrado']) expect(fs.existsSync(`assets/widgets/android/widget_fundo_${c.id}_${m}_${f}.png`)).toBe(true);
    }
  for (const f of and.match(/_(largo|quadrado)`/g) ?? []) expect(['_largo`', '_quadrado`']).toContain(f);
  const app = JSON.parse(fs.readFileSync('app.json', 'utf8'));
  const plugin = app.expo.plugins.find((p: unknown) => Array.isArray(p) && p[0] === 'expo-widgets');
  for (const w of plugin[1].widgets as { name: string }[]) expect(fs.existsSync(`assets/widgets/android/widget_previa_${w.name.toLowerCase()}.png`)).toBe(true);
});

/* ---------- o círculo de marcar e os botões de adicionar (Gus 21/12/2026, DEC-M-214) ---------- */
test('Hoje: só a tarefa tem o id que o círculo marca; a foto leva o dia, as marcas que esperam e os endereços de adicionar', () => {
  const f = hojeDe(
    base({
      tarefas: [t({ title: 'Lixo' })],
      contas: [{ id: 'net', household_id: 'c', title: 'Net', amount: 100, due_day: 21, recurring: true, private: false, created_at: '2026-01-01' }] as unknown as Dados['contas'],
    }),
    { marcadas: [{ id: 'Lixo', dia: H }] },
  );
  expect(f.linhas.find(l => l.t === 'Lixo')?.id).toBe('Lixo');
  for (const l of f.linhas.filter(x => x.t !== 'Lixo')) expect(l.id).toBe('');
  expect(f.data).toBe(H);
  expect(f.marcadas).toEqual([{ id: 'Lixo', dia: H }]);
  expect(f.urlNovo).toEqual({ tarefa: 'homya:///adicionar?tipo=tarefa', gasto: 'homya:///adicionar?tipo=gasto', compra: 'homya:///adicionar?tipo=compra' });
  expect(fotoAdicionar(cores).urls).toBe(URLS_ADICIONAR);
});

/* acha na árvore do widget o botão com o alvo e chama o toque dele, como o expo-widgets faz sem o app (__expoWidgetHandlePress) */
function tocar(layout: string, props: unknown, env: Record<string, unknown>, alvo: string) {
  const pecas = new Proxy({} as Record<string, unknown>, {
    has: (_, k) => typeof k === 'string' && !(k in globalThis),
    get: (_, k: string) => {
      if (k === (Symbol.unscopables as unknown)) return undefined;
      if (k === '_jsx' || k === '_jsxs') return (type: unknown, p: Record<string, unknown>) => (typeof type === 'function' ? (type as (x: unknown) => unknown)(p) : { type, props: p });
      return (...a: unknown[]) => ({ peca: k, a });
    },
  });
  // eslint-disable-next-line no-new-func
  const fn = new Function('pecas', `with (pecas) { return (${layout}); }`)(pecas) as (p: unknown, e: unknown) => unknown;
  const achar = (n: unknown): unknown => {
    if (!n || typeof n !== 'object') return undefined;
    if (Array.isArray(n)) return n.map(achar).find(Boolean);
    const o = n as { a?: unknown[]; props?: unknown };
    const p = (o.a?.[0] ?? o.props) as { target?: string; onPress?: () => unknown; onClick?: () => unknown; children?: unknown } | undefined;
    if (p && p.target === alvo) return (p.onPress ?? p.onClick)?.();
    return achar(p?.children) ?? achar(o.a?.slice(1));
  };
  return achar(fn(props, env)) as { marcadas: { id: string; dia: string }[] } | undefined;
}

test.each(['ios', 'android'] as const)('o círculo do %s: o toque guarda a marca com o dia, e a linha já marcada não marca de novo', so => {
  const W = require(`../src/widgets/${so}`) as Record<string, Feito>;
  const f = fotosCheias().Hoje[0] as ReturnType<typeof hojeDe>;
  const env = { colorScheme: 'dark', widgetFamily: 'systemMedium' };
  const r = tocar(W.Hoje.layout, f, env, 'marcar:Lixo');
  expect(r?.marcadas).toHaveLength(1);
  expect(r?.marcadas[0].id).toBe('Lixo');
  expect(r?.marcadas[0].dia).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  const de_novo = tocar(W.Hoje.layout, { ...f, marcadas: r!.marcadas }, env, 'marcar:Lixo');
  expect(de_novo?.marcadas).toEqual(r!.marcadas);
  /* marcada: conta como feita e some o círculo vazio dela */
  const u = new Set<string>();
  const s = rodar(W.Hoje.layout, { ...f, marcadas: r!.marcadas }, env, u);
  expect(s).toContain('feito agora');
  expect(s).toContain('1 de 2 feitas');
});

test('os botões de adicionar: o + do médio, os três do grande e o widget Adicionar abrem a janela no tipo', () => {
  const ios = require('../src/widgets/ios') as Record<string, Feito>,
    and = require('../src/widgets/android') as Record<string, Feito>;
  const f = fotosCheias();
  const u = new Set<string>();
  const medio = rodar(ios.Hoje.layout, f.Hoje[0], { colorScheme: 'dark', widgetFamily: 'systemMedium' }, u);
  expect(medio).toContain('homya:///adicionar?tipo=tarefa');
  expect(medio).not.toContain('tipo=gasto');
  const grande = rodar(ios.Hoje.layout, f.Hoje[0], { colorScheme: 'dark', widgetFamily: 'systemLarge' }, u);
  for (const tipo of ['tarefa', 'gasto', 'compra']) expect(grande).toContain(`homya:///adicionar?tipo=${tipo}`);
  for (const w of [ios.Adicionar, and.Adicionar]) {
    const s = rodar(w.layout, f.Adicionar[0], { colorScheme: 'dark', widgetFamily: 'systemSmall' }, u);
    for (const tipo of ['tarefa', 'gasto', 'compra']) expect(s).toContain(`homya:///adicionar?tipo=${tipo}`);
  }
  expect(rodar(and.Hoje.layout, f.Hoje[0], { colorScheme: 'dark' }, u)).toContain('"target":"homya:///adicionar?tipo=tarefa"');
});

test('as marcas do widget quando o app abre: conclui a aberta no dia do toque, não marca de novo a que outra pessoa fez e abre a velha', () => {
  const nome = (u: string) => (u === 'ana' ? 'Ana' : 'Alguém');
  const tarefas = [
    t({ id: 'a', title: 'Lixo' }),
    t({ id: 'b', title: 'Louça', status: 'done', completed_by: 'ana' }),
    t({ id: 'c', title: 'Regar', status: 'done', completed_by: EU }),
    t({ id: 'd', title: 'Varrer' }),
    t({ id: 'e', title: 'Roupa' }),
  ];
  const p = planoDasMarcas(
    [
      { id: 'a', dia: '2026-10-20' },
      { id: 'a', dia: H },
      { id: 'b', dia: H },
      { id: 'c', dia: H },
      { id: 'd', dia: '2026-10-01' },
      { id: 'e', dia: '' },
      { id: 'sumiu', dia: H },
    ],
    tarefas,
    EU,
    H,
    nome,
  );
  expect(p.concluir.map(x => [x.t.id, x.dia])).toEqual([
    ['a', '2026-10-20'],
    ['e', H],
  ]);
  expect(p.jaFeitas).toEqual([
    { titulo: 'Louça', por: 'Ana' },
    { titulo: 'Regar', por: '' },
  ]);
  expect(p.sumiram).toBe(1);
  expect(p.abrir.map(x => x.id)).toEqual(['d']);
  expect(avisoDasMarcas(p)).toBe('2 tarefas feitas pelo widget. 2 já estavam feitas. Uma tarefa marcada no widget foi apagada');
  expect(avisoDasMarcas(planoDasMarcas([{ id: 'b', dia: H }], tarefas, EU, H, nome))).toBe('Ana já tinha feito Louça');
  expect(avisoDasMarcas(planoDasMarcas([{ id: 'a', dia: H }], tarefas, EU, H, nome))).toBe('Feita pelo widget: Lixo');
  /* o dia no futuro (relógio errado) vira hoje; lixo na foto é ignorado */
  expect(planoDasMarcas([{ id: 'a', dia: '2026-12-31' }], tarefas, EU, H, nome).concluir[0].dia).toBe(H);
  expect(juntarMarcas([{ id: '', dia: H }, null as never, { id: 'a', dia: 'ontem' }], undefined)).toEqual([{ id: 'a', dia: '' }]);
});
