/* A liga em grupos de até 20 casas (Gus 11/12/2026, DEC-M-084, v212): as primeiras sobem e as últimas descem no fim do mês,
   ninguém volta ao Bronze, "faltam X pts" e o aviso de quem passou vocês. */
import { cartaoDaLiga, dicaDaLiga, fraseDaLiga, noGrupo, quemPassou, trilha, zonas, type CasaNaLiga, type Ranking } from '../src/dados/regras/ligas';

const casa = (pos: number, pts: number, me = false): CasaNaLiga => ({ pos, id: 'c' + pos, name: me ? 'Sua casa' : `Casa ${pos}`, avatar: null, frame: null, title: null, harmony: null, lg: 3, pts, active: 2, members: 2, me });
const grupo = (eu: number, o: Partial<Ranking> = {}): Ranking => {
  const rows = Array.from({ length: 20 }, (_, i) => casa(i + 1, 400 - i * 10, i + 1 === eu));
  return { ws: '2026-12-01', ends_at: '2027-01-01T03:00:00Z', league: 3, best: 3, public: true, up: 5, down: 5, mix: null, reached: null, rows, houses: 20, grupos: true, pts: rows[eu - 1].pts, ...o };
};

test('na zona de subida: sobe para a próxima liga', () => {
  const g = noGrupo(grupo(3));
  expect(g).toMatchObject({ dentro: true, falta: 0, desce: false, prox: 4 });
  expect(fraseDaLiga(grupo(3)).texto).toBe('3º · sobe para a Safira');
});
test('fora dela: quanto falta para a 5ª', () => {
  const g = noGrupo(grupo(8));
  expect(g?.falta).toBe(31); // a 5ª tem 360, a 8ª 330
  expect(cartaoDaLiga(grupo(8)).subir?.texto).toBe('31 pts para subir à Safira');
  expect(cartaoDaLiga(grupo(8)).lugar).toBe('8º lugar no grupo de 20 casas');
});
test('na zona de descida: quanto falta para sair dela', () => {
  const g = noGrupo(grupo(18));
  expect(g).toMatchObject({ desce: true, sair: 31 }); // a 15ª tem 260, a 18ª 230
  expect(fraseDaLiga(grupo(18))).toMatchObject({ texto: '18º · +31 pts para sair da zona de descida', estado: 'atrasado' });
});
test('as três zonas do grupo', () => {
  const z = zonas(grupo(8));
  expect(z.map(x => [x.k, x.texto, x.casas.length])).toEqual([
    ['sobe', 'Sobem para a Safira', 5],
    ['fica', 'Ficam na Esmeralda', 10],
    ['desce', 'Descem para a Ouro', 5],
  ]);
});
test('a dica explica a regra e que ninguém volta ao Bronze', () => {
  expect(dicaDaLiga(grupo(8))).toBe('No fim do mês, as 5 primeiras do grupo sobem para a Safira e as 5 últimas descem para a Ouro. Ninguém volta ao Bronze: a casa começa o mês seguinte na liga que conquistou.');
});
test('a casa que passou vocês aparece no cartão', () => {
  const D = grupo(8);
  expect(quemPassou(D, ['c7', 'c9'])).toEqual([D.rows[6]]);
  expect(cartaoDaLiga(D, new Date('2026-12-10T12:00:00Z'), ['c7']).frase).toMatch(/^Casa 7 passou vocês\. Faltam 11 pts para passar de volta\./);
});
test('a trilha das ligas sem marcas de pontos', () => {
  const t = trilha({ ...grupo(8), since: null }, d => d);
  expect(t.find(l => l.i === 4)?.sub).toBe('Próxima: fique entre as 5 primeiras do grupo no fim do mês');
});
test('sem a v212 (grupos ausente), as regras antigas continuam', () => {
  expect(noGrupo(grupo(8, { grupos: undefined }))).toBeNull();
});
