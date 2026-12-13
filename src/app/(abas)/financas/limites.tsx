/* Montar os limites por área (Gus 12/12/2026 13:15Z a 13:19Z): a divisão da renda e o limite de cada área, que se ajustam sozinhos.
   Só no Plus, como toda Finanças (no Grátis a aba já mostra a prévia). A peça é MontarLimites (também no check-up). */
import { useRouter } from 'expo-router';

import { MontarLimites } from '@/components/dinheiro/MontarLimites';
import { Tela } from '@/components/ui/Tela';
import { LinhaDaMya } from '@/components/seda/CartaoSugestaoIA';

export default function PaginaLimites() {
  const router = useRouter();
  return (
    <Tela titulo="Limites do mês" voltar={['Finanças', '/financas']} aba="financas">
      <MontarLimites aoUsar={() => router.navigate('/financas')} />
      {/* a Mya logo abaixo dos limites (DEC-M-140) */}
      <LinhaDaMya tela="financas" bloco="financas-limites" />
    </Tela>
  );
}
