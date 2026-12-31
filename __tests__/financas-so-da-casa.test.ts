/* Finanças e Análises só da casa (Marcel 30/12/2026, DEC-M-254): sem as abas Casa, Pessoal e Tudo, e a conta diz Quem paga, não Quem vê. */
/* eslint-disable @typescript-eslint/no-require-imports */
declare const require: (m: string) => any;
declare const __dirname: string;
const fs = require('fs');
const path = require('path');

const ler = (f: string): string => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('Finanças e Análises usam o recorte fixo da casa, sem filtro de bolsos', () => {
  for (const f of ['src/app/(abas)/financas.tsx', 'src/app/(abas)/analises.tsx']) {
    const s = ler(f);
    expect(s).toContain('recorteDaCasa(varios)');
    expect(s).not.toContain('rotulo="O que mostrar"');
    expect(s).not.toContain('Novo bolso');
  }
});

test('a página da conta diz quem paga', () => {
  const s = ler('src/app/(abas)/conta/[id].tsx');
  expect(s).toContain('titulo="Quem paga"');
  expect(s).not.toContain('titulo="Quem vê"');
});
