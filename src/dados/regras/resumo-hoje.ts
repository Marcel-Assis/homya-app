/* O Resumo no fim do Hoje (Gus, 02/11: "deixar o hoje mais enxuto embaixo, pra ser mesmo um resumo do que espera o usuário no dia,
   de todas as seções resumidas no hoje"): uma linha por seção, na ordem fixa (Tarefas, Hábitos, Compras, Dinheiro, Metas, Casa),
   com o nome e o que espera você ali, em poucas palavras, à direita. Seção desligada ou sem nada não entra. O texto mora aqui (sem
   tela) para o teste conferir cada caso. */
import { brl } from '@/lib/datas';

export type SecaoDoResumo = 'tarefas' | 'habitos' | 'compras' | 'dinheiro' | 'metas' | 'casa';
export type LinhaDoResumo = { k: SecaoDoResumo; titulo: string; valor: string; alerta?: boolean };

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
  /* a Casa: o texto curto (prêmio, desafio ou liga) e o nome; null = linha da casa desligada */
  casa: { titulo: string; valor: string } | null;
};

const n = (x: number, um: string, varios: string) => `${x} ${x === 1 ? um : varios}`;
const curto = (v: number) => brl(v).replace(/,00$/, '');

export function linhasDoResumo(e: EntradaDoResumo): LinhaDoResumo[] {
  const L: LinhaDoResumo[] = [];
  const { abertas, atrasadas } = e.tarefas;
  if (atrasadas) L.push({ k: 'tarefas', titulo: 'Tarefas', valor: n(atrasadas, 'atrasada', 'atrasadas'), alerta: true });
  else if (abertas) L.push({ k: 'tarefas', titulo: 'Tarefas', valor: n(abertas, 'aberta', 'abertas') });
  else L.push({ k: 'tarefas', titulo: 'Tarefas', valor: 'em dia' });
  if (e.habitos && e.habitos.de) L.push({ k: 'habitos', titulo: 'Hábitos', valor: e.habitos.feitos >= e.habitos.de ? 'todos feitos hoje' : `${e.habitos.feitos} de ${e.habitos.de} hoje` });
  const c = e.compras;
  if (c)
    L.push(
      !c.itens
        ? { k: 'compras', titulo: 'Compras', valor: 'lista vazia' }
        : c.alerta
          ? { k: 'compras', titulo: 'Compras', valor: c.alerta, alerta: true }
          : { k: 'compras', titulo: 'Compras', valor: c.hoje ? `mercado hoje · ${n(c.itens, 'item', 'itens')}` : n(c.itens, 'item', 'itens') },
    );
  const d = e.dinheiro;
  if (d)
    L.push(
      d.atrasadas
        ? { k: 'dinheiro', titulo: 'Dinheiro', valor: n(d.atrasadas, 'conta atrasada', 'contas atrasadas'), alerta: true }
        : d.hoje
          ? { k: 'dinheiro', titulo: 'Dinheiro', valor: d.hoje === 1 ? '1 conta vence hoje' : `${d.hoje} contas vencem hoje` }
          : d.contas
            ? { k: 'dinheiro', titulo: 'Dinheiro', valor: `falta ${curto(d.falta)} no mês` }
            : { k: 'dinheiro', titulo: 'Dinheiro', valor: 'tudo pago no mês' },
    );
  if (e.metas.ativas)
    L.push({
      k: 'metas',
      titulo: 'Metas',
      valor: e.metas.atras ? `${e.metas.atras} atrás do ritmo` : n(e.metas.ativas, 'ativa', 'ativas'),
      alerta: e.metas.atras > 0,
    });
  if (e.casa) L.push({ k: 'casa', titulo: e.casa.titulo, valor: e.casa.valor });
  return L;
}
