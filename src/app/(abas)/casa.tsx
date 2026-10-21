/* Casa: como está a casa? Primeiro o que é a sua vez (a capa), depois a casa em quatro blocos numerados
   (Compras, Tarefas, Semana, Mural) e quem mora. Compras já abre; o resto chega nas fases de cada área. */
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { House } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { Bloco, Blocos, Capa, Grupo, Linha, Tela, Texto } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useSessao } from '@/dados/sessao';

export default function Casa() {
  const { casa } = useSessao();
  const { dados, eu } = useDados();
  const router = useRouter();
  if (!casa) return null;
  const pessoas = casa.member_count === 1 ? '1 pessoa' : `${casa.member_count} pessoas`;
  return (
    <Tela titulo="Casa" contexto={casa.name}>
      <View className="mb-4 flex-row items-center gap-2.5">
        <Avatar nome={casa.display_name} tamanho={28} foto={dados.membros.find(m => m.user_id === eu)?.photo} />
        <Texto estilo="detalhe" tom="suave" numberOfLines={1} className="flex-1">
          {casa.member_count > 1 ? `Você e mais ${casa.member_count - 1} · ${pessoas}` : 'Só você, por enquanto'}
        </Texto>
      </View>

      <Capa className="mb-6">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          Sua vez
        </Texto>
        <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto">
          Nada é sua vez agora
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
          Quando o revezamento da casa chegar, a sua vez aparece aqui, com o botão de feito.
        </Texto>
      </Capa>

      <Texto estilo="rotulo" tom="suave" className="mb-2.5 ml-1">
        A casa
      </Texto>
      <Blocos>
        <Bloco className="w-[48.5%]" quente rotulo="01 · Compras" valor="Lista" detalhe="A lista do mercado" aoTocar={() => router.navigate('/compras')} />
        <Bloco className="w-[48.5%]" rotulo="02 · Tarefas" valor="Em breve" detalhe="As suas estão no Hoje" />
        <Bloco className="w-[48.5%]" rotulo="03 · Semana" valor="Em breve" detalhe="Meta e prêmio, na fase 5" />
        <Bloco className="w-[48.5%]" quente rotulo="04 · Mural" valor="Em breve" detalhe="Recados e votações, na fase 5" />
      </Blocos>

      <Grupo rotulo="Quem mora">
        <Linha icone={House} titulo={casa.name} detalhe={pessoas} />
      </Grupo>
    </Tela>
  );
}
