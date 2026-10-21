/* Com mais de uma casa e nenhuma escolhida neste aparelho, a pessoa escolhe. Sem casa, cria uma ou entra com o código
   de convite (create_household e join_household, as mesmas funções do banco que o PWA usa). */
import { House, LogOut } from 'lucide-react-native';

import { Grupo, Linha, Tela, Texto } from '@/components/ui';
import { NovaCasa } from '@/components/eu/NovaCasa';
import { useSessao } from '@/dados/sessao';

export default function Casas() {
  const { casas, escolherCasa, sair } = useSessao();
  return (
    <Tela titulo={casas.length ? 'Suas casas' : 'Sua casa'} direita={<></>}>
      {casas.length ? (
        <Grupo rotulo="Abrir qual casa?" nota="Você troca depois em Eu › Minhas casas. A escolha vale só neste aparelho.">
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
          <Texto estilo="detalhe" tom="suave" className="mb-4">
            Crie a sua casa, ou entre na de alguém com o código de convite. Morando sozinho(a), crie a sua.
          </Texto>
          <NovaCasa />
        </>
      )}
      <Grupo>
        <Linha icone={LogOut} titulo="Sair" perigo aoTocar={sair} />
      </Grupo>
    </Tela>
  );
}
