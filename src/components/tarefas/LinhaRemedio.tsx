/* A linha do remédio no Hoje (e na linha do tempo, que desenha pela mesma linha(i)): o círculo marca que tomou, o nome fica na coluna dos outros
   (Gus 31/10) e o detalhe traz a hora (ou "venceu") e a dose. Tocar abre a janela do remédio. */
import { LinhaItem, type AcaoDaLinha } from '@/components/ui';
import type { ItemHoje } from '@/dados/regras/hoje';
import { detalheDoRemedio } from '@/dados/regras/remedios';
import { COR_DO_ASSUNTO } from '@/tema/tokens';

type ItemTarefa = Extract<ItemHoje, { tipo: 'tarefa' }>;

export function LinhaRemedio({ i, aoConcluir, aoAbrir, acoes }: { i: ItemTarefa; aoConcluir: () => void; aoAbrir: () => void; acoes?: AcaoDaLinha[] }) {
  return (
    <LinhaItem
      titulo={i.titulo}
      detalhe={[i.detalhe[0] ?? '', detalheDoRemedio(i.t)].filter(Boolean)}
      estado={i.estado}
      cor={COR_DO_ASSUNTO.tarefa}
      rotuloConcluir={`Tomei ${i.titulo}`}
      aoConcluir={aoConcluir}
      aoTocar={aoAbrir}
      rotuloTocar={`Abrir o remédio ${i.titulo}`}
      acoes={acoes}
    />
  );
}
