/* Ajuda, Novidades e a conta: a busca (como a do PWA), os avisos que valem neste aparelho, o ponto de Novidades e a senha. */
import { acha, avisosParaMim, COMO_FACO, FAQ, naoVistas, problemaDaSenha, temNovidade, versaoMenor, type Aviso } from '../src/dados/regras/ajuda';

test('busca: cada palavra, em qualquer ordem, sem acento e sem as de ligação', () => {
  expect(acha('como faço para trocar a senha', 'Trocar a senha em Seu perfil › Sua conta')).toBe(true);
  expect(acha('senha trocar', 'Trocar a senha')).toBe(true);
  expect(acha('pix', 'Salvar a chave Pix para os acertos')).toBe(true);
  expect(acha('pix senha', 'Salvar a chave Pix')).toBe(false);
  expect(acha('como', 'qualquer coisa')).toBe(false); // só palavra de ligação não acha nada
});

test('busca: os sinônimos do dia a dia (apagar, cor, convite)', () => {
  expect(acha('apagar cadastro', 'Como excluo meu cadastro?')).toBe(true);
  expect(acha('cor', 'Mudar a aparência')).toBe(true);
  expect(acha('convite', 'Convidar alguém para a casa')).toBe(true);
  expect(acha('calendario', 'Ver os compromissos no calendário do celular')).toBe(true);
});

test('todo "Como faço…" tem o caminho e as perguntas não se repetem', () => {
  for (const c of COMO_FACO) expect(c.onde && c.passos).toBeTruthy();
  const qs = FAQ.flatMap(a => a.qs.map(([p]) => p));
  expect(new Set(qs).size).toBe(qs.length);
  expect(new Set(COMO_FACO.map(c => c.id)).size).toBe(COMO_FACO.length);
});

const av = (o: Partial<Aviso>): Aviso => ({ id: 'a', title: 'T', body: 'B', created_at: '2026-10-20T10:00:00Z', audience: 'all', send_at: null, platform: null, below_version: null, ...o });

test('avisos: para todos, já na hora, deste aparelho; os limitados à versão do site ficam fora', () => {
  const agora = new Date('2026-10-21T12:00:00Z');
  const xs = [
    av({ id: '1' }),
    av({ id: '2', audience: 'me' }),
    av({ id: '3', send_at: '2026-10-22T10:00:00Z' }),
    av({ id: '4', platform: 'android' }),
    av({ id: '5', platform: 'ios', created_at: '2026-10-21T10:00:00Z' }),
    av({ id: '6', below_version: '0.48.0' }),
  ];
  expect(avisosParaMim(xs, 'ios', agora).map(a => a.id)).toEqual(['5', '1']);
});

test('Novidades: acende com versão nova ou aviso novo depois da última visita', () => {
  const a = [av({ created_at: '2026-10-21T10:00:00Z' })];
  expect(versaoMenor('0.1.3')).toBe('0.1');
  expect(temNovidade({ v: '0.1', aviso: '2026-10-21T10:00:00Z' }, '0.1.3', a)).toBe(false);
  expect(temNovidade({ v: '0.1', aviso: '2026-10-20T00:00:00Z' }, '0.1.0', a)).toBe(true);
  expect(temNovidade({ v: '0.1', aviso: null }, '0.2.0', [])).toBe(true);
});

test('Mensagens da equipe: só as que a pessoa ainda não viu contam', () => {
  const r = (id: string, visto: string | null) => ({ id, kind: 'sugestao', message: 'm', created_at: '', reply: 'r', replied_at: '', reply_seen_at: visto });
  expect(naoVistas([r('1', null), r('2', '2026-10-20')]).map(x => x.id)).toEqual(['1']);
});

test('senha: 8 caracteres, com letras e números (a regra do PWA)', () => {
  expect(problemaDaSenha('abc12')).toMatch(/8 caracteres/);
  expect(problemaDaSenha('abcdefgh')).toMatch(/letras e números/);
  expect(problemaDaSenha('12345678')).toMatch(/letras e números/);
  expect(problemaDaSenha('casa2026')).toBeNull();
});

test('a Ajuda não fala mais de moedas, recompensas nem linha do tempo (limpeza, Gus 04/12/2026)', () => {
  const { COMO_FACO, FAQ } = require('../src/dados/regras/ajuda');
  const textos = [
    ...COMO_FACO.map((c: { t: string; onde: string; passos: string }) => `${c.t} ${c.onde} ${c.passos}`),
    ...FAQ.flatMap((a: { qs: [string, string][] }) => a.qs.map(([p, r]) => `${p} ${r}`)),
  ];
  expect(textos.filter((s: string) => /moedas?\b|Recompensas|Linha do tempo|capa Agora/i.test(s))).toEqual([]);
});

test('o que é da IA fica marcado para aparecer só com a IA liberada', () => {
  const { COMO_FACO, FAQ } = require('../src/dados/regras/ajuda');
  const daIA = COMO_FACO.filter((c: { soComIA?: boolean }) => c.soComIA).map((c: { id: string }) => c.id);
  expect(daIA).toEqual(['pedir', 'pedirduvida']);
  expect(FAQ.filter((a: { soComIA?: boolean }) => a.soComIA).map((a: { t: string }) => a.t)).toEqual(['Peça ao Homya (IA)']);
  expect(COMO_FACO.filter((c: { soComIA?: boolean; ir?: string }) => c.soComIA).every((c: { ir?: string }) => c.ir === '/pedir')).toBe(true);
});
