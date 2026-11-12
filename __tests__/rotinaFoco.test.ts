/* Rotina com foco (TDAH, Gus 12/11): o bloco um passo por vez, o tempo do passo e o Dia difícil. */
import { idDoTipo, mudarODia, tipoDoDia, type Bloco, type CfgRotina } from '@/dados/regras/rotina';
import { DIFICIL, fazPassoAPasso, minutosDoBloco, passoDaVez, tempoDoPasso, textoDoTempo } from '@/dados/regras/rotinaFoco';

const manha: Bloco = {
  id: 'mh',
  t: 'Manhã',
  h: '05:40',
  minimo: 'Só tomar o remédio',
  itens: [
    { id: 'i1', t: 'Banho', min: 10 },
    { id: 'i2', t: 'Café', min: 15 },
    { id: 'i3', t: 'Remédio' },
  ],
};
const cfg: CfgRotina = {
  v: 1,
  tipos: [
    {
      id: 'tt',
      nome: 'Trabalho',
      icone: 'trabalho',
      blocos: [
        { id: 'ac', t: 'Acordar', papel: 'acordar', h: '05:30' },
        manha,
        { id: 'je', t: 'Jantar', h: '20:00', itens: [{ id: 'j1', t: 'Jantar' }] },
        { id: 'an', t: 'Antes de dormir', papel: 'antes', antes: 45, itens: [{ id: 'a1', t: 'Ler' }] },
        { id: 'dm', t: 'Dormir', papel: 'dormir', h: '22:00' },
      ],
    },
  ],
  escalas: [{ desde: '2026-11-12', nome: 'Todo dia', ciclo: ['tt'] }],
  trocas: {},
  atrasos: {},
  aviso: 45,
};

test('o passo da vez é o primeiro que falta, pulando os pulados', () => {
  expect(passoDaVez(manha, new Set())).toMatchObject({ passo: { id: 'i1' }, n: 1, de: 3 });
  expect(passoDaVez(manha, new Set(['i1']))).toMatchObject({ passo: { id: 'i2' }, n: 2 });
  expect(passoDaVez(manha, new Set(['i1']), new Set(['i2']))).toMatchObject({ passo: { id: 'i3' }, n: 3 });
  expect(passoDaVez(manha, new Set(['i1', 'i2', 'i3']))).toBeNull();
  expect(minutosDoBloco(manha)).toBe(25);
  expect(fazPassoAPasso(manha)).toBe(true);
  expect(fazPassoAPasso({ id: 'x', t: 'x', itens: [{ id: 'a', t: 'a' }] })).toBe(false);
});

test('o tempo do passo esvazia e diz quando passou', () => {
  expect(textoDoTempo(tempoDoPasso(10, 4 * 60))).toBe('6 min');
  expect(tempoDoPasso(10, 4 * 60).pct).toBeCloseTo(0.6);
  expect(textoDoTempo(tempoDoPasso(10, 9 * 60 + 30))).toBe('menos de 1 min');
  expect(textoDoTempo(tempoDoPasso(10, 13 * 60))).toBe('passou 3 min');
  expect(textoDoTempo(tempoDoPasso(undefined, 5 * 60))).toBe('5 min');
});

test('o Dia difícil fica só com os mínimos e volta ao normal', () => {
  const c = mudarODia(cfg, '2026-11-12', DIFICIL);
  expect(idDoTipo(c, '2026-11-12')).toBe(DIFICIL);
  const t = tipoDoDia(c, '2026-11-12')!;
  expect(t.nome).toBe('Dia difícil');
  /* a Manhã vira só o remédio; o Jantar, sem mínimo, sai; acordar, antes e dormir ficam, sem coisas para marcar */
  expect(t.blocos.map(b => b.id)).toEqual(['ac', 'mh', 'an', 'dm']);
  expect(t.blocos.find(b => b.id === 'mh')!.itens).toEqual([{ id: 'mh-min', t: 'Só tomar o remédio' }]);
  expect(t.blocos.find(b => b.id === 'an')!.itens).toEqual([]);
  /* amanhã segue a escala */
  expect(tipoDoDia(c, '2026-11-13')!.nome).toBe('Trabalho');
  expect(idDoTipo(mudarODia(c, '2026-11-12', 'tt'), '2026-11-12')).toBe('tt');
});
