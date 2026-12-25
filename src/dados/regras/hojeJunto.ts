/* Hoje junto com o Nivo (Gus 24/12/2026, ok aos prints hoje-junto/1-hoje-do-homya 25/12 01:24Z; DEC-M-241; combinado integracao-homya
   v9, seção 10). Regras sem tela e sem rede do bloco "Do Nivo" no Hoje e da seção Nivo dos Ajustes (testadas em __tests__/hoje-junto.test.ts).
   O Nivo manda os passos dos planos e os hábitos de hoje da pessoa (public.nivo_hoje, v241); só ela vê: a casa, a Mya e o conector não
   leem. Onde ver tudo é uma escolha só, que vale para os dois apps: no Homya (o Hoje daqui mostra o bloco), no Nivo (o Hoje daqui mostra
   só uma linha para abrir o Nivo) ou nos dois. */

export type OndeVer = 'homya' | 'nivo' | 'dois';
export type NivoItem = { id: string; dia: string; titulo: string; area: string | null; minutos: number | null; tipo: 'passo' | 'habito'; feito: boolean; ordem: number };

export const OPCOES_ONDE: { v: OndeVer; titulo: string }[] = [
  { v: 'homya', titulo: 'No Homya' },
  { v: 'nivo', titulo: 'No Nivo' },
  { v: 'dois', titulo: 'Nos dois' },
];
/* quantas linhas do Nivo antes do "Ver tudo no Nivo" (o bloco fica curto: o Hoje é da casa) */
export const ATE_NIVO = 3;
/* o caminho do Nivo que começa a ligação (o Nivo faz o Entrar com o Homya e chama /nivo/ligar) */
export const CAMINHO_DE_LIGAR = '/homya/juntar';

const ONDES: readonly string[] = ['homya', 'nivo', 'dois'];
export const ondeValido = (v: unknown): OndeVer | null => (typeof v === 'string' && ONDES.includes(v) ? (v as OndeVer) : null);

/* as linhas que o banco devolve, do jeito que a tela guarda (minutos e ordem em número, o dia sem hora) */
export function lerNivoHoje(linhas: Record<string, unknown>[]): NivoItem[] {
  return linhas
    .filter(l => typeof l.id === 'string' && typeof l.titulo === 'string' && (l.tipo === 'passo' || l.tipo === 'habito'))
    .map(l => ({
      id: l.id as string,
      dia: String(l.dia ?? '').slice(0, 10),
      titulo: l.titulo as string,
      area: typeof l.area === 'string' && l.area ? l.area : null,
      minutos: l.minutos == null ? null : Number(l.minutos),
      tipo: l.tipo as NivoItem['tipo'],
      feito: l.feito === true,
      ordem: Number(l.ordem) || 0,
    }));
}

/* os de hoje, na ordem que o Nivo mandou (as feitas no fim, como no resto do Hoje) */
export function doNivoHoje(itens: NivoItem[], hoje: string): NivoItem[] {
  return itens.filter(i => i.dia === hoje).sort((a, b) => Number(a.feito) - Number(b.feito) || a.ordem - b.ordem);
}

/* "15 min" ou "4 dias seguidos" não vêm do Nivo por enquanto: o detalhe é o tempo, ou "hábito" */
export function detalheDoNivo(i: NivoItem): string | undefined {
  if (i.minutos) return `${i.minutos} min`;
  return i.tipo === 'habito' ? 'hábito' : undefined;
}

/* o que o Hoje daqui mostra: o bloco (No Homya, Nos dois), a linha para abrir o Nivo (No Nivo) ou nada (sem ligar) */
export function comoMostrar(ligacao: { onde: OndeVer } | null): 'bloco' | 'linha' | null {
  if (!ligacao) return null;
  return ligacao.onde === 'nivo' ? 'linha' : 'bloco';
}

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
/* a linha quando o principal é o Nivo: "Seu dia todo está no Nivo" e quanto falta lá, com as da casa que também vão */
export function textoDaLinhaDoNivo(faltamNoNivo: number, daCasa: number): { titulo: string; detalhe: string } {
  const partes = [faltamNoNivo ? n(faltamNoNivo, 'passo seu', 'passos seus') : '', daCasa ? `${daCasa === 1 ? 'esta' : 'estas'} ${daCasa} da casa` : ''].filter(Boolean);
  return { titulo: 'Seu dia todo está no Nivo', detalhe: partes.length ? partes.join(' e ') : 'abrir o Nivo' };
}

/* a nota da seção dos Ajustes */
export const TEXTO_O_QUE_VAI = 'suas tarefas da casa de hoje e as contas que você paga, sem o valor';
