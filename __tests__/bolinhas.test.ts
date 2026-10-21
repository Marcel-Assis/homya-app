/* A bolinha nas abas: o que alguém da casa fez depois da sua última visita e do sino; no Hoje, o dia novo com tarefa sua */
import { abasComNovidade } from '../src/dados/regras/bolinhas';
import type { Evento } from '../src/dados/regras/casa';

const t = (iso: string) => new Date(iso).getTime();
const ev = (tipo: Evento['tipo'], quem: string, quando: string) => ({ tipo, id: tipo + quando, quem, quando, texto: '' }) as Evento;
const base = { eu: 'eu', sino: 0, inicioDoDia: t('2026-10-21T00:00:00'), temParaHoje: false };

test('acende a aba do que alguém fez depois da sua visita; o que você fez não acende', () => {
  const eventos = [ev('compras', 'ma', '2026-10-21T10:00:00'), ev('pagou', 'ma', '2026-10-21T12:00:00'), ev('feita', 'eu', '2026-10-21T11:00:00')];
  const s = abasComNovidade({ ...base, eventos, visitas: { casa: t('2026-10-21T09:00:00'), dinheiro: t('2026-10-21T13:00:00') } });
  expect([...s]).toEqual(['casa']);
  expect(abasComNovidade({ ...base, eventos: [eventos[2]], visitas: { casa: 1 } }).size).toBe(0);
});

test('abrir o sino depois do evento apaga; aba nunca aberta não acende', () => {
  const eventos = [ev('recado', 'ma', '2026-10-21T10:00:00')];
  expect(abasComNovidade({ ...base, eventos, visitas: { casa: t('2026-10-21T09:00:00') }, sino: t('2026-10-21T10:30:00') }).size).toBe(0);
  expect(abasComNovidade({ ...base, eventos, visitas: {} }).size).toBe(0);
});

test('Hoje: acende no dia novo só com tarefa sua para hoje', () => {
  expect(abasComNovidade({ ...base, eventos: [], visitas: { index: t('2026-10-20T22:00:00') }, temParaHoje: true }).has('index')).toBe(true);
  expect(abasComNovidade({ ...base, eventos: [], visitas: { index: t('2026-10-21T08:00:00') }, temParaHoje: true }).has('index')).toBe(false);
  expect(abasComNovidade({ ...base, eventos: [], visitas: { index: t('2026-10-20T22:00:00') } }).has('index')).toBe(false);
});
