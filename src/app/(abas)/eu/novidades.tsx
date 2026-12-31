/* Ajustes › Novidades: os avisos da equipe e o que mudou em cada versão. Abrir apaga o ponto do sino */
import { useEffect } from 'react';

import { Mensagens, Novidades } from '@/components/eu/Ajuda';
import { useSino } from '@/components/SinoCtx';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  const { equipe } = useSino();
  const ver = equipe.verNovidades;
  const verRespostas = equipe.verRespostas;
  useEffect(() => {
    ver();
  }, [ver]);
  useEffect(() => {
    verRespostas();
  }, [verRespostas]);
  return (
    <Tela titulo="Novidades" voltar={['Ajustes', '/voce']}>
      {/* a página Mensagens da equipe saiu na DEC-M-249: as respostas ao Fale com a gente aparecem aqui, no alto (DEC-M-258) */}
      {equipe.respostas.length ? <Mensagens respostas={equipe.respostas} /> : null}
      <Novidades avisos={equipe.avisos} />
    </Tela>
  );
}
