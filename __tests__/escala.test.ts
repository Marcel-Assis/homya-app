/* O tamanho do app em 85% (Gus, 04/12/2026): o toque e a letra dos campos não encolhem. */
import { cn } from '../src/lib/cn';
import { LETRA_DO_CAMPO, tam } from '../src/tema/escala';
import { ESPACO_SEDA } from '../src/tema/seda';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const config = require('../tailwind.config.js');

test('tam reduz para 85% com meio pixel de precisão', () => {
  expect(tam(20)).toBe(17);
  expect(tam(17)).toBe(14.5);
});

test('a área de toque e os botões redondos (h-11, h-12) ficam com 44 e 48 px', () => {
  expect(ESPACO_SEDA.toque).toBe(44);
  expect(config.theme.extend.minHeight.toque).toBe('44px');
  expect(config.theme.spacing['11']).toBe('44px');
  expect(config.theme.spacing['12']).toBe('48px');
});

test('a letra dos campos fica em 16 px e não some no cn com a cor do texto', () => {
  expect(LETRA_DO_CAMPO).toBe(16);
  expect(config.theme.fontSize.campo[0]).toBe('16px');
  expect(cn('text-campo text-foreground')).toBe('text-campo text-foreground');
});
