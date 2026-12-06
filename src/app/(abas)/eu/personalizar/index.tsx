/* Seu perfil › O que aparece nas telas (era Ajustes › Personalizar; Homya Seda, lote 2, Gus 04/12/2026): o que você usa e a página
   de cada seção; a Aparência mora em Seu perfil. O "Personalizar esta tela" do fim de cada seção abre direto a página dela. */
import { useRouter } from 'expo-router';
import { ChartColumn, Trophy, Wallet } from 'lucide-react-native';

import { SECOES_PERSONALIZAR } from '@/components/comum/Personalizar';
import { Grupo, Linha, LinhaChave } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { usePerfil } from '@/dados/perfil';

export default function Pagina() {
  const router = useRouter();
  const { ocultos, ocultar } = usePerfil();
  const on = (k: string) => !ocultos.includes(k);
  return (
    <Tela titulo="O que aparece nas telas" voltar={['Seu perfil', '/voce']}>
      <Grupo junto rotulo="Cada tela" nota="O que aparece em cada seção e em que ordem. Só muda para você, em todos os seus aparelhos.">
        {SECOES_PERSONALIZAR.filter(s => !s.parte || on(s.parte)).map(s => (
          <Linha key={s.k} titulo={s.titulo} icone={s.icone} aoTocar={() => router.push(`/eu/personalizar/${s.k}`)} />
        ))}
      </Grupo>
      <Grupo junto rotulo="O que você usa" nota="Desligado, some só para você, em todos os aparelhos. O que já existe fica guardado e volta ao ligar.">
        <LinhaChave titulo="Finanças" icone={Wallet} ligado={on('bills')} aoMudar={v => ocultar('bills', v)} />
        <LinhaChave titulo="Hábitos" icone={ChartColumn} ligado={on('goals')} aoMudar={v => ocultar('goals', v)} />
        <LinhaChave titulo="Liga, bordas e títulos" icone={Trophy} ligado={on('game')} aoMudar={v => ocultar('game', v)} />
      </Grupo>
    </Tela>
  );
}
