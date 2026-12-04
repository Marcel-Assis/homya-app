/* As cores vêm de variáveis que o TemaProvider (src/tema) põe na raiz do app, a partir de src/tema/tokens.ts:
   trocar o tema ou a paleta muda tudo de uma vez, sem classe nova. Use só estes nomes (bg-primary, text-muted-foreground…). */
const { CORES } = require('./src/tema/cores-lista');

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  /* o tema claro ou escuro vem do TemaProvider (variáveis), não de "dark:"; com "media", o NativeWind trava no modo
     de desenvolvimento da web ("Cannot manually set color scheme") */
  darkMode: 'class',
  presets: [require('nativewind/preset')],
  theme: {
    colors: {
      transparent: 'transparent',
      ...Object.fromEntries(CORES.map(c => [c, `var(--${c})`])),
    },
    fontSize: {
      micro: ['11px', '13px'],
      rotulo: ['11px', '15.5px'],
      detalhe: ['13px', '17px'],
      botao: ['13.5px', '17px'],
      corpo: ['14.5px', '18.5px'],
      /* a letra dos campos de texto: 16 px, abaixo disso o iPhone aproxima a tela no campo (src/tema/escala.ts) */
      campo: ['16px', '21px'],
      titulo: ['17px', '21px'],
      numero: ['24px', '29px'],
      chamada: ['25.5px', '29px'],
      'titulo-grande': ['29px', '34px'],
      /* o cronômetro grande (a luta), como o Timer do iPhone */
      relogio: ['68px', '75px'],
    },
    /* Hanken Grotesk, um arquivo por peso (no Android o peso não troca o arquivo sozinho): use font-leve…font-forte, nunca font-bold */
    fontFamily: {
      leve: ['HankenGrotesk_300Light'],
      regular: ['HankenGrotesk_400Regular'],
      media: ['HankenGrotesk_500Medium'],
      semi: ['HankenGrotesk_600SemiBold'],
      forte: ['HankenGrotesk_700Bold'],
    },
    borderRadius: { none: '0', sm: '8px', md: '12px', lg: '15px', xl: '19px', full: '999px' },
    /* o tamanho do app em 85% (Gus, 04/12/2026; src/tema/escala.ts): a régua de espaço do Tailwind (4 px por passo) em px,
       igual na web e no celular; a área de toque continua em 44 px (min-h-toque), e o 11 e o 12 (44 e 48 px) ficam inteiros, porque
       são o tamanho dos botões redondos e dos círculos de marcar (h-11 w-11) */
    spacing: Object.fromEntries(
      [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96]
        .map(n => [String(n), n === 11 || n === 12 ? `${n * 4}px` : `${Math.round(n * 4 * 0.85 * 2) / 2}px`])
        .concat([['px', '1px']]),
    ),
    extend: {
      minHeight: { toque: '44px' },
      minWidth: { toque: '44px' },
    },
  },
  plugins: [],
};
