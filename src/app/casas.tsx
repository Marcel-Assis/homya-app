/* Com mais de uma casa e nenhuma escolhida neste aparelho, a pessoa escolhe. Sem casa, as boas-vindas: uma pergunta por
   tela até criar a casa ou entrar com o código de convite (components/eu/BoasVindas.tsx). As boas-vindas seguem abertas depois de a
   casa nascer (avisos, convite, "Tudo pronto"), mesmo se a lista de casas recarregar no meio (voltar da folha de compartilhar). */
import { useState } from 'react';
import { House, LogOut } from 'lucide-react-native';

import { Grupo, Linha } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { BoasVindas } from '@/components/eu/BoasVindas';
import { useSessao } from '@/dados/sessao';

export default function Casas() {
  const { casas, escolherCasa, sair } = useSessao();
  const [boasVindas] = useState(!casas.length);
  if (boasVindas || !casas.length) return <BoasVindas />;
  return (
    <Tela titulo="Suas casas" direita={<></>}>
      <Grupo rotulo="Abrir qual casa?" nota="Você troca depois em Seu perfil › Minhas casas. A escolha vale só neste aparelho.">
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
      <Grupo>
        <Linha icone={LogOut} titulo="Sair" perigo aoTocar={sair} />
      </Grupo>
    </Tela>
  );
}
