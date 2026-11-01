import { fraseDaSurpresaDaCasa, fraseDaSurpresaDoVideo, modoDoPremio, MOLDURAS_DO_VIDEO } from '@/dados/regras/premios';
import { MOLDURAS } from '@/dados/regras/editarCasa';

const base = { plano: 'free' as const, flag: true, web: false, dependente: false };

test('o prêmio: vídeo no Grátis do celular, sem vídeo no Plus, nada sem a chave, na web do Grátis ou para dependente', () => {
  expect(modoDoPremio(base)).toBe('video');
  expect(modoDoPremio({ ...base, plano: 'plus' })).toBe('plus');
  expect(modoDoPremio({ ...base, flag: false })).toBeNull();
  expect(modoDoPremio({ ...base, web: true })).toBeNull();
  expect(modoDoPremio({ ...base, dependente: true })).toBeNull();
});

test('a surpresa do dia no Grátis enche com 3 vídeos e abre uma por dia', () => {
  expect(fraseDaSurpresaDoVideo(0, false)).toMatch(/Faltam 3/);
  expect(fraseDaSurpresaDoVideo(2, false)).toMatch(/Falta 1 /);
  expect(fraseDaSurpresaDoVideo(3, false)).toBe('Pronta para abrir.');
  expect(fraseDaSurpresaDoVideo(3, true)).toMatch(/já abriu/);
});

test('a surpresa da casa: frase pela vez de cada um e as bordas que só saem ali', () => {
  expect(fraseDaSurpresaDaCasa({ feitos: 2, euHoje: true, restam: 3 }, 'video')).toMatch(/Falta 1 vídeo/);
  expect(fraseDaSurpresaDaCasa({ feitos: 0, euHoje: false, restam: 0 }, 'video')).toMatch(/todas/);
  expect(MOLDURAS.filter(m => m[3] === 'video').map(m => m[0])).toEqual(MOLDURAS_DO_VIDEO.map(m => m[0]));
});
