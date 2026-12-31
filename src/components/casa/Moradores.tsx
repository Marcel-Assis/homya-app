/* Casa › Quem mora (curadoria de espaço, 01/11): quem mora, convidar, o código e Editar casa, numa página; na Casa fica uma linha */
import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, Copy, UserPlus } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';

import { Avatar } from '@/components/Avatar';
import { MaisDaCasa } from '@/components/casa/Mais';
import { CaixaDoIcone, Grupo, Icone, Linha, Texto, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useConvite } from '@/dados/convite';
import { useDados } from '@/dados/dados';
import { ehDependente, PARADO_DIAS } from '@/dados/regras/casa';

export function PaginaMoradores() {
  const { dados, eu } = useDados();
  const router = useRouter();
  const aviso = useAviso();
  const { codigo: convite, mandar: convidar } = useConvite();
  const varias = dados.membros.length > 1;
  const parados = (dados.perfil.parados ?? []).filter(u => u !== eu);
  return (
    <Tela titulo="Quem mora" voltar={['Casa', '/casa']} aba="casa">
      <Grupo junto nota={varias ? undefined : 'Convide quem mora com você: as tarefas, a lista e as contas ficam juntas.'}>
        {dados.membros.map(m => (
          <Pressable
            key={m.user_id}
            accessibilityRole="button"
            accessibilityLabel={`${m.user_id === eu ? 'Você' : m.display_name}, ${parados.includes(m.user_id) ? `${PARADO_DIAS} dias sem abrir o app` : ehDependente(m) ? 'dependente' : 'responsável'}`}
            onPress={() => (m.user_id === eu ? router.push({ pathname: '/eu/perfil', params: { de: 'moradores' } }) : router.push({ pathname: '/casa/morador/[id]', params: { id: m.user_id } }))}
            className="min-h-toque flex-row items-center gap-3 px-4 py-2 active:bg-accent">
            <CaixaDoIcone>
              <Avatar nome={m.display_name} tamanho={32} foto={m.photo} emoji={m.avatar} uid={m.user_id} />
            </CaixaDoIcone>
            <Texto className="flex-1" numberOfLines={1}>
              {m.user_id === eu ? `${m.display_name} (você)` : m.display_name}
            </Texto>
            {/* quem não abre o app há 2 dias: o aviso no lugar do papel (abre a pessoa, com o Chamar de volta) */}
            <Texto estilo="detalhe" tom={parados.includes(m.user_id) ? 'atencao' : 'suave'}>
              {parados.includes(m.user_id) ? `${PARADO_DIAS} dias sem abrir` : ehDependente(m) ? 'Dependente' : 'Responsável'}
            </Texto>
            <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} />
          </Pressable>
        ))}
        {convite && !ehDependente(dados.membros.find(m => m.user_id === eu)) ? <Linha icone={UserPlus} titulo="Chamar alguém para a casa" aoTocar={convidar} /> : null}
        {convite && !ehDependente(dados.membros.find(m => m.user_id === eu)) ? (
          <Linha
            icone={Copy}
            titulo="Código da casa"
            valor={convite}
            aoTocar={async () => {
              await Clipboard.setStringAsync(convite);
              aviso('Código copiado');
            }}
          />
        ) : null}
      </Grupo>
      <MaisDaCasa soEditar />
    </Tela>
  );
}
