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
      rotulo: ['13px', '18px'],
      detalhe: ['15px', '20px'],
      botao: ['16px', '20px'],
      corpo: ['17px', '22px'],
      titulo: ['20px', '25px'],
      numero: ['28px', '34px'],
      chamada: ['30px', '34px'],
      'titulo-grande': ['34px', '40px'],
      /* o cronômetro grande (a luta), como o Timer do iPhone */
      relogio: ['80px', '88px'],
    },
    /* Hanken Grotesk, um arquivo por peso (no Android o peso não troca o arquivo sozinho): use font-leve…font-forte, nunca font-bold */
    fontFamily: {
      leve: ['HankenGrotesk_300Light'],
      regular: ['HankenGrotesk_400Regular'],
      media: ['HankenGrotesk_500Medium'],
      semi: ['HankenGrotesk_600SemiBold'],
      forte: ['HankenGrotesk_700Bold'],
    },
    borderRadius: { none: '0', sm: '9px', md: '14px', lg: '18px', xl: '22px', full: '999px' },
    extend: {
      minHeight: { toque: '44px' },
      minWidth: { toque: '44px' },
    },
  },
  plugins: [],
};
