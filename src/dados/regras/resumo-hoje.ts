/* O Resumo no fim do Hoje (Gus, 02/11: "deixar o hoje mais enxuto embaixo, pra ser mesmo um resumo do que espera o usuário no dia,
   de todas as seções resumidas no hoje"; depois, "pode virar cards"): um cartão por seção, na ordem fixa (Tarefas, Hábitos, Compras,
   Dinheiro, Metas, Casa), com o número do que espera você ali e, no pé, o detalhe (o que pede atenção em vermelho). Seção desligada
   ou sem nada não entra. O texto mora aqui (sem tela) para o teste conferir cada caso. */
import { brl } from '@/lib/datas';

export type SecaoDoResumo = 'tarefas' | 'habitos' | 'compras' | 'dinheiro' | 'metas' | 'casa';
export type CartaoDoResumo = { k: SecaoDoResumo; titulo: string; numero?: string; unidade: string; detalhe?: string; alerta?: boolean; pct?: number };

export type EntradaDoResumo = {
  /* as suas tarefas abertas (de hoje em diante) e as que venceram */
  tarefas: { abertas: number; atrasadas: number };
  /* os hábitos de hoje: quantos já fechou o dia; null = Hábitos desligado */
  habitos: { feitos: number; de: number } | null;
  /* a lista do mercado: quantos itens faltam, se a ida é hoje e o alerta da linha do mercado (passou da verba, o dia passou);
     null = linha do mercado desligada */
  compras: { itens: number; hoje: boolean; alerta: string } | null;
  /* o que falta pagar no mês (o seu), a que vence hoje e as atrasadas; null = Dinheiro desligado */
  dinheiro: { falta: number; contas: number; hoje: number; atrasadas: number } | null;
  /* as metas ativas que você vê, pelo estado do ritmo */
  metas: { atras: number; ativas: number };
  /* a Casa, já no formato do cartão (prêmio, desafio, liga ou Sua semana); null = linha da casa desligada */
  casa: Omit<CartaoDoResumo, 'k'> | null;
};

const n = (x: number, um: string, varios: string) => (x === 1 ? um : varios);
const curto = (v: number) => brl(v).replace(/,00$/, '');

export function cartoesDoResumo(e: EntradaDoResumo): CartaoDoResumo[] {
  const L: CartaoDoResumo[] = [];
  const { abertas, atrasadas } = e.tarefas;
  L.push(
    atrasadas
      ? { k: 'tarefas', titulo: 'Tarefas', numero: String(abertas), unidade: n(abertas, 'aberta', 'abertas'), detalhe: `${atrasadas} ${n(atrasadas, 'atrasada', 'atrasadas')}`, alerta: true }
      : abertas
        ? { k: 'tarefas', titulo: 'Tarefas', numero: String(abertas), unidade: n(abertas, 'aberta', 'abertas'), detalhe: 'nenhuma atrasada' }
        : { k: 'tarefas', titulo: 'Tarefas', numero: '0', unidade: 'abertas', detalhe: 'tudo em dia' },
  );
  const h = e.habitos;
  if (h && h.de)
    L.push({ k: 'habitos', titulo: 'Hábitos', numero: String(h.feitos), unidade: `de ${h.de} hoje`, pct: h.feitos / h.de, detalhe: h.feitos >= h.de ? 'todos feitos' : undefined });
  const c = e.compras;
  if (c)
    L.push(
      c.itens
        ? { k: 'compras', titulo: 'Compras', numero: String(c.itens), unidade: n(c.itens, 'item', 'itens'), detalhe: c.alerta || (c.hoje ? 'mercado hoje' : 'na lista'), alerta: !!c.alerta }
        : { k: 'compras', titulo: 'Compras', numero: '0', unidade: 'itens', detalhe: 'lista vazia' },
    );
  const d = e.dinheiro;
  if (d)
    L.push(
      d.contas
        ? {
            k: 'dinheiro',
            titulo: 'Dinheiro',
            numero: curto(d.falta),
            unidade: 'a pagar',
            detalhe: d.atrasadas
              ? `${d.atrasadas} ${n(d.atrasadas, 'conta atrasada', 'contas atrasadas')}`
              : d.hoje
                ? `${d.hoje} ${n(d.hoje, 'vence hoje', 'vencem hoje')}`
                : `${d.contas} ${n(d.contas, 'conta', 'contas')} no mês`,
            alerta: d.atrasadas > 0,
          }
        : { k: 'dinheiro', titulo: 'Dinheiro', numero: 'R$ 0', unidade: 'a pagar', detalhe: 'tudo pago no mês' },
    );
  const m = e.metas;
  if (m.ativas)
    L.push({
      k: 'metas',
      titulo: 'Metas',
      numero: String(m.ativas),
      unidade: n(m.ativas, 'ativa', 'ativas'),
      detalhe: m.atras ? `${m.atras} atrás do ritmo` : undefined,
      alerta: m.atras > 0,
    });
  if (e.casa) L.push({ k: 'casa', ...e.casa });
  return L;
}
