/* Na web o navegador não deixa o Homya abrir a página da Sefaz por dentro: a nota entra pelo total (NotaFiscal.tsx). */
import type { ResultadoDaPagina } from '@/dados/regras/paginaDaNota';

export function NotaNaPagina(_: { url: string; aoTerminar: (r: ResultadoDaPagina) => void }) {
  return null;
}
