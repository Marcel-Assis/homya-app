/* Seu perfil › Novidades: os avisos da equipe e o que mudou em cada versão. Abrir apaga o ponto do sino */
import { useEffect } from 'react';

import { Novidades } from '@/components/eu/Ajuda';
import { useSino } from '@/components/SinoCtx';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  const { equipe } = useSino();
  const ver = equipe.verNovidades;
  useEffect(() => {
    ver();
  }, [ver]);
  return (
    <Tela titulo="Novidades" voltar={['Seu perfil', '/voce']}>
      <Novidades avisos={equipe.avisos} />
    </Tela>
  );
}
