/* A bolinha nas abas do menu (tabHasNew do PWA, js/render.js), sem tela e sem rede (testado em __tests__/bolinhas.test.ts): acende
   quando alguém da casa fez algo na seção (os mesmos eventos do "Na casa" e do sino) depois da sua última visita à aba e da última
   vez que você abriu o sino. No Hoje, quando virou o dia e há tarefa sua para hoje. Aba nunca aberta neste aparelho não acende
   (para não acender tudo na primeira vez). */
import type { Evento } from './casa';

export type Aba = 'index' | 'eu' | 'casa' | 'dinheiro';
/* em que aba cada evento mora: Compras fica dentro da Casa; o pagamento, em Dinheiro */
export const ABA_DO_EVENTO: Record<Evento['tipo'], Aba> = { feita: 'casa', compras: 'casa', recado: 'casa', voto: 'casa', pagou: 'dinheiro' };

export function abasComNovidade(o: {
  eventos: Evento[];
  eu: string;
  /* a última visita a cada aba (ms) */
  visitas: Partial<Record<Aba, number>>;
  /* a última vez que abriu o sino (ms) */
  sino: number;
  /* meia-noite de hoje (ms) e se há tarefa sua para hoje ou atrasada */
  inicioDoDia: number;
  temParaHoje: boolean;
}): Set<Aba> {
  const out = new Set<Aba>();
  if ((o.visitas.index ?? 0) < o.inicioDoDia && o.temParaHoje) out.add('index');
  for (const e of o.eventos) {
    const aba = ABA_DO_EVENTO[e.tipo],
      v = o.visitas[aba];
    if (!v || e.quem === o.eu) continue;
    if (new Date(e.quando).getTime() > Math.max(v, o.sino)) out.add(aba);
  }
  return out;
}
