/* Ajustes › Personalizar (projeto de UX, Gus 12/11): a porta única. A Aparência, o que você usa e a página de cada seção, juntos
   num lugar só; o "Personalizar esta tela" do fim de cada seção abre direto a página dela. */
import { useRouter } from 'expo-router';
import { ChartColumn, Palette, Trophy, Wallet } from 'lucide-react-native';

import { SECOES_PERSONALIZAR } from '@/components/comum/Personalizar';
import { Grupo, Linha, LinhaChave } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { usePerfil } from '@/dados/perfil';
import { useTema } from '@/tema/TemaProvider';
import { PALETAS } from '@/tema/tokens';

export default function Pagina() {
  const router = useRouter();
  const { ocultos, ocultar } = usePerfil();
  const on = (k: string) => !ocultos.includes(k);
  const { prefModo, paleta } = useTema();
  const aparencia = `${PALETAS.find(x => x.id === paleta)?.nome ?? ''} · ${prefModo === 'auto' ? 'Automático' : prefModo === 'claro' ? 'Claro' : 'Escuro'}`;
  return (
    <Tela titulo="O que aparece nas telas" voltar={['Seu perfil', '/voce']}>
      <Grupo junto>
        <Linha titulo="Aparência" icone={Palette} valor={aparencia} aoTocar={() => router.push('/eu/aparencia')} />
      </Grupo>
      <Grupo junto rotulo="Cada tela" nota="O que aparece em cada seção e em que ordem. Só muda para você, em todos os seus aparelhos.">
        {SECOES_PERSONALIZAR.filter(s => !s.parte || on(s.parte)).map(s => (
          <Linha key={s.k} titulo={s.titulo} icone={s.icone} aoTocar={() => router.push(`/eu/personalizar/${s.k}`)} />
        ))}
      </Grupo>
      <Grupo junto rotulo="O que você usa" nota="Desligado, some só para você, em todos os aparelhos. O que já existe fica guardado e volta ao ligar.">
        <LinhaChave titulo="Dinheiro" icone={Wallet} ligado={on('bills')} aoMudar={v => ocultar('bills', v)} />
        <LinhaChave titulo="Hábitos" icone={ChartColumn} ligado={on('goals')} aoMudar={v => ocultar('goals', v)} />
        <LinhaChave titulo="Pontos e ranking" icone={Trophy} ligado={on('game')} aoMudar={v => ocultar('game', v)} />
      </Grupo>
    </Tela>
  );
}
