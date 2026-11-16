/* "O que mudou": para quem já usava o site (homya.app) e abre o app novo pela primeira vez, um grupo no Hoje, logo abaixo do
   resumo do dia, com o que mudou de lugar e o toque que leva até lá. Não abre sozinho: fica no Hoje até o "Entendi" (que vale na
   conta, em todos os aparelhos). Quem fez as boas-vindas no app novo nunca vê. As regras: src/dados/regras/dicas.ts. */
import { useRouter, type Href } from 'expo-router';
import { CircleUserRound, ListChecks, NotebookPen, ShoppingCart, Sparkles, type LucideIcon } from 'lucide-react-native';

import { useAbrirCriar } from '@/components/CriarJanela';
import { Grupo, Linha } from '@/components/ui';
import { useDicas } from '@/dados/dicas';
import { MUDOU_DE_LUGAR, O_QUE_MUDOU } from '@/dados/regras/dicas';

const ICONES: LucideIcon[] = [ListChecks, ShoppingCart, Sparkles, NotebookPen, CircleUserRound];

export function OQueMudou() {
  const { mostra, marcar } = useDicas();
  const router = useRouter();
  const criar = useAbrirCriar();
  if (!mostra(O_QUE_MUDOU, 'veterano')) return null;
  return (
    <Grupo
      rotulo="O Homya mudou de cara"
      acao={{ titulo: 'Entendi', aoTocar: () => marcar(O_QUE_MUDOU), rotulo: 'Entendi, esconder o que mudou' }}
      nota="Tudo o que você tinha continua aqui. Toque numa linha para ir até lá.">
      {MUDOU_DE_LUGAR.map(([o, onde, rota], i) => (
        <Linha key={o} icone={ICONES[i]} titulo={o} detalhe={onde} aoTocar={() => (rota ? router.navigate(rota as Href) : criar())} rotuloAcessivel={`${o}: ${onde}`} />
      ))}
    </Grupo>
  );
}
