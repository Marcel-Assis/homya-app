import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/* os tamanhos de texto do design system (tailwind.config.js) são tamanho, não cor: sem isto, "text-corpo text-foreground"
   perderia o tamanho, porque o tailwind-merge acharia que são duas cores */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['micro', 'rotulo', 'detalhe', 'botao', 'corpo', 'campo', 'titulo', 'numero', 'chamada', 'titulo-grande'] }],
      'font-family': [{ font: ['leve', 'regular', 'media', 'semi', 'forte'] }],
    },
  },
});

/* junta classes do Tailwind sem repetir (a última ganha), como o cn() do shadcn */
export const cn = (...v: ClassValue[]) => twMerge(clsx(v));
