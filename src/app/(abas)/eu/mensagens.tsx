/* Seu perfil › Mensagens da equipe: as respostas às suas mensagens. Abrir conta como visto */
import { useEffect } from 'react';

import { Mensagens } from '@/components/eu/Ajuda';
import { useSino } from '@/components/SinoCtx';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  const { equipe } = useSino();
  const ver = equipe.verRespostas;
  useEffect(() => {
    ver();
  }, [ver]);
  return (
    <Tela titulo="Mensagens da equipe" voltar={['Seu perfil', '/voce']}>
      <Mensagens respostas={equipe.respostas} />
    </Tela>
  );
}
