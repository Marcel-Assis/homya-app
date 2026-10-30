/* O perfil de outro morador (nível de acesso) e a liga vista de fora (o resultado da semana e a borda de quem é de outra casa) */
import { erroDoAcesso, permDe, podeMudarAcesso, pontosDeCada, pontosEsperam, textoDeFeita } from '../src/dados/regras/acesso';
import { linhasDoResultado } from '../src/dados/regras/ligas';
import { bordaDeFora } from '../src/dados/regras/perfil';

const membros = [
  { user_id: 'eu', role: 'admin' },
  { user_id: 'ma', role: 'admin' },
  { user_id: 'fi', role: 'dependent', perms: { bills: true, shop: false } },
];

test('dependente: a chave ligada vale, a que falta usa o padrão; responsável pode tudo', () => {
  const fi = membros[2];
  expect(permDe(fi, 'bills')).toBe(true);
  expect(permDe(fi, 'shop')).toBe(false);
  expect(permDe(fi, 'own_tasks')).toBe(true);
  expect(permDe(fi, 'house')).toBe(false);
  expect(permDe(membros[0], 'house')).toBe(true);
});

test('só um responsável muda o acesso de outra pessoa, e a casa nunca fica sem responsável', () => {
  expect(podeMudarAcesso(membros, 'eu', 'fi')).toBe(true);
  expect(podeMudarAcesso(membros, 'eu', 'eu')).toBe(false);
  expect(podeMudarAcesso(membros, 'fi', 'ma')).toBe(false);
  expect(erroDoAcesso(membros, 'ma', 'dependent')).toBeNull();
  expect(erroDoAcesso([membros[0], membros[2]], 'eu', 'dependent')).toMatch(/pelo menos um responsável/);
  expect(erroDoAcesso([membros[0], membros[2]], 'fi', 'admin')).toBeNull();
});

test('resultado da semana: lugar, média, subiu/ficou/desceu e o destaque', () => {
  const base = { league: 1, pos: 2, houses: 8, pts: 53, hit: true, moved: 1, mvp: 'ma', mvp_pts: 40 };
  const nome = (id: string) => (id === 'ma' ? 'Marcel' : null);
  const l = linhasDoResultado(base, nome);
  expect(l.map(x => x.titulo)).toEqual(['2º lugar na Liga Prata', 'Média por morador', 'Subiu para a Liga Ouro', 'Destaque da casa: Marcel']);
  expect(l[1]).toMatchObject({ valor: '53 pts', detalhe: 'e a casa cumpriu o desafio' });
  expect(linhasDoResultado({ ...base, moved: -1 }, nome)[2].titulo).toBe('Desceu para a Liga Bronze');
  expect(linhasDoResultado({ ...base, moved: 0, mvp: null }, nome).map(x => x.titulo)).toEqual(['2º lugar na Liga Prata', 'Média por morador', 'Ficou na Liga Prata']);
  /* morando sozinho, sem destaque */
  expect(linhasDoResultado(base, () => null)).toHaveLength(3);
});

test('borda de quem é de outra casa: a do nível, a especial ou a do nível quando a escolhida passa dele', () => {
  expect(bordaDeFora(null, 3)).toBe(3);
  expect(bordaDeFora(2, 3)).toBe(2);
  expect(bordaDeFora(7, 3)).toBe(3);
  expect(bordaDeFora(11, 1)).toBe(11);
  expect(bordaDeFora(120, 1)).toBe(120);
});

test('os pontos do dependente sem "Ganhar pontos sem o ok" esperam um responsável; a só sua não espera', () => {
  const dep = { user_id: 'k', role: 'dependent', perms: { task_ok: false } };
  expect(pontosEsperam(dep, { private: false })).toBe(true);
  expect(pontosEsperam(dep, { private: true })).toBe(false);
  expect(pontosEsperam({ ...dep, perms: { task_ok: true } }, {})).toBe(false);
  expect(pontosEsperam({ user_id: 'a', role: 'admin' }, {})).toBe(false);
  expect(textoDeFeita('Louça', true, 10)).toBe('Feita! Os 10 pts valem quando um responsável aprovar');
  expect(textoDeFeita('Louça', false, 10)).toBe('Feita: Louça');
});

test('os pontos de cada um como o banco: 10 + 5 no prazo, divididos para cima', () => {
  expect([pontosDeCada('2026-10-25', '2026-10-25'), pontosDeCada('2026-10-24', '2026-10-25'), pontosDeCada('2026-10-25', '2026-10-25', 2), pontosDeCada('2026-10-25', '2026-10-25', 3)]).toEqual([15, 10, 8, 5]);
});
