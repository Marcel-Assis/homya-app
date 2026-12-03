/* Homya 2: o tema próprio da área fechada (Gus, 03/12: "moderno, clean, futurista, simples, premium"; "só escuro, nada de claro
   por enquanto"). A paleta da direção visual: Obsidiana #08090B (base), Grafite #181B20 (superfície), Titânio #929DAA (texto
   suave), Prata azulada #B9C9DC (destaque) e Branco #F4F5F7 (texto). A cor só aparece quando diz algo (feito, atrasado, atenção):
   o resto é neutro. Parte do tema Grafite do app (estado e gráficos ficam iguais) e troca a base e o destaque. O contraste AA é
   conferido em __tests__/tokens.test.ts, como o resto. */
import { coresDe, type Cores } from './tokens';

const BASE_H2: Partial<Cores> = {
  background: '#08090B', foreground: '#F4F5F7', card: '#111317', 'card-foreground': '#F4F5F7',
  primary: '#B9C9DC', 'primary-foreground': '#08090B', destaque: '#B9C9DC', ring: '#B9C9DC', nome: '#B9C9DC',
  secondary: '#181B20', 'secondary-foreground': '#C9D5E4', accent: '#181B20', 'accent-foreground': '#C9D5E4',
  muted: '#181B20', 'muted-foreground': '#929DAA', border: '#22252B', input: '#6B7280', exemplo: '#737885',
  'grafico-1': '#B9C9DC', 'pessoa-1': '#B9C9DC', 'brilho-1': '#B9C9DC', 'brilho-2': '#B9C9DC',
  capa: '#111317', 'capa-texto': '#F4F5F7', 'luz-1': '#111317', 'luz-2': '#111317', 'luz-3': '#111317',
  vidro: '#08090BCC', 'vidro-borda': '#22252BCC',
};

/** As cores da área do Homya 2 (sempre o escuro). */
export const coresH2 = (): Cores => ({ ...coresDe('escuro', 'grafite'), ...BASE_H2 });

/* a forma da IA (Orbe): vidro escuro com reflexo de prata e um fio de iridescência, que só acende quando a IA trabalha.
   Decoração: não carrega texto nem é o alvo do toque, então fica fora da conta do AA */
export const ORBE_H2 = {
  nucleo: '#0B0E13',
  corpo: '#2A3340',
  borda: '#B9C9DC',
  nevoa: '#929DAA',
  brilho: '#F4F5F7',
  iris: ['#7FD3EA', '#B9A2F0', '#F0B79E'] as const,
};
