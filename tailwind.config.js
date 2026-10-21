/* As cores vêm de variáveis que o TemaProvider (src/tema) põe na raiz do app, a partir de src/tema/tokens.ts:
   trocar o tema ou a paleta muda tudo de uma vez, sem classe nova. Use só estes nomes (bg-primary, text-muted-foreground…). */
const { CORES } = require('./src/tema/cores-lista');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    colors: {
      transparent: 'transparent',
      ...Object.fromEntries(CORES.map(c => [c, `var(--${c})`])),
    },
    fontSize: {
      micro: ['11px', '13px'],
      rotulo: ['13px', '18px'],
      detalhe: ['15px', '20px'],
      botao: ['16px', '20px'],
      corpo: ['17px', '22px'],
      titulo: ['20px', '25px'],
      numero: ['28px', '34px'],
      'titulo-grande': ['34px', '41px'],
    },
    borderRadius: { none: '0', sm: '8px', md: '12px', lg: '18px', full: '999px' },
    extend: {
      minHeight: { toque: '44px' },
      minWidth: { toque: '44px' },
    },
  },
  plugins: [],
};
