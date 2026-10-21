/* Com mais de uma casa e nenhuma escolhida neste aparelho, a pessoa escolhe. Sem casa, o caminho para criar ou entrar numa. */
import { Linking } from 'react-native';
import { House, LogOut } from 'lucide-react-native';

import { Botao, Grupo, Linha, Tela, Vazio } from '@/components/ui';
import { useSessao } from '@/dados/sessao';

export default function Casas() {
  const { casas, escolherCasa, recarregar, sair } = useSessao();
  return (
    <Tela titulo="Suas casas">
      {casas.length ? (
        <Grupo rotulo="Abrir qual casa?" nota="Você troca depois em Eu › Casa aberta. A escolha vale só neste aparelho.">
          {casas.map(c => (
            <Linha
              key={c.id}
              icone={House}
              titulo={c.name}
              detalhe={`${c.member_count === 1 ? '1 pessoa' : `${c.member_count} pessoas`} · você é ${c.display_name}`}
              aoTocar={() => escolherCasa(c.id)}
            />
          ))}
        </Grupo>
      ) : (
        <>
          <Vazio
            icone={House}
            titulo="Você ainda não tem uma casa"
            texto="Por enquanto, crie ou entre numa casa pelo homya.app. Ela aparece aqui na hora."
            botao={{ titulo: 'Abrir o homya.app', aoTocar: () => Linking.openURL('https://homya.app') }}
          />
          <Botao titulo="Já entrei numa casa, atualizar" tipo="texto" onPress={recarregar} className="mb-6" />
        </>
      )}
      <Grupo>
        <Linha icone={LogOut} titulo="Sair" perigo aoTocar={sair} />
      </Grupo>
    </Tela>
  );
}
