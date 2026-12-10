/* As contas do Seu perfil na Seda (redesenho etapa 2, Gus 10/12/2026, print 17-perfil): o selo do plano embaixo do nome, a linha
   "Quem mora aqui" e o nome de "Quantos avisos". Puras, para os testes (__tests__/perfil-seda.test.ts). */
import type { Plano } from '@/dados/dados';
import { planoAtivo } from './planos';

const dataBr = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
};

/* o selo embaixo do nome: o plano que vale para você agora e até quando. O seu plano primeiro; senão, o Plus Casa de quem mora com você.
   Presente de 14 dias diz "Presente de Plus"; Plus para sempre (ou sem data) fica sem o "até" */
export function seloDoPlano(eu: string, planos: Plano[] | null, agora = new Date()): { texto: string; plus: boolean } {
  const ativos = (planos || []).filter(p => planoAtivo(p, agora));
  const p = ativos.find(x => x.user_id === eu) ?? ativos.find(x => x.casa !== false);
  if (!p) return { texto: 'Grátis', plus: false };
  const nome = p.source === 'presente' ? 'Presente de Plus' : p.casa === false ? 'Plus Só Eu' : 'Plus Casa';
  return { texto: p.until && !p.lifetime ? `${nome} · até ${dataBr(p.until)}` : nome, plus: true };
}

/* "Quem mora aqui": os outros pelo nome e "você" no fim ("Marcel e você", "Ana, Léo e você"); a partir de 4 pessoas, "4 pessoas" */
export function quemMora(eu: string, membros: { user_id: string; display_name: string }[]): string {
  const outros = membros.filter(m => m.user_id !== eu).map(m => m.display_name.trim().split(/\s+/)[0] || 'Alguém');
  if (!outros.length) return 'Só você';
  if (outros.length >= 3) return `${outros.length + 1} pessoas`;
  return `${outros.join(', ')} e você`;
}

/* quantos avisos por dia, pelo limite guardado (2, 4 ou 6; Avisos › Quantos avisos) */
export const QUANTOS_AVISOS: [string, string][] = [
  ['2', 'Poucos'],
  ['4', 'Normal'],
  ['6', 'Mais'],
];
export const nomeDoLimite = (cap: number) => QUANTOS_AVISOS.find(([n]) => Number(n) === cap)?.[1] ?? `${cap} por dia`;
