/* As peças do que era Ajustes (SHEETS.prefs do PWA): a página Ajustes saiu e tudo mora em Seu perfil (Homya Seda, lote 2, Gus 04/12/2026;
   app/(abas)/voce.tsx). Aqui ficou Pausar por uns dias; os Avisos foram para AvisosSeda.tsx e a Aparência para AparenciaSeda.tsx
   (redesenho etapa 2, Gus 10/12/2026). */
import { View } from 'react-native';

import { Botao, Grupo, Linha, Texto, useAviso } from '@/components/ui';
import { useHabitos } from '@/dados/habitos';
import { usePerfil } from '@/dados/perfil';
import { pausaDeAgora, PAUSA_MAX } from '@/dados/regras/pontos';
import { curto, hojeStr, somarDias } from '@/lib/datas';

/* Pausar por uns dias (SHEETS.away do PWA, como pausar os anéis do Apple Fitness): de hoje até a data, a sequência fica guardada
   (set_away) e os seus hábitos ativos pausam até lá (voltam sozinhos no dia seguinte). Até 30 dias; "Voltar agora" encerra */
export function PausarDias({ aoFim }: { aoFim: () => void }) {
  const { pausas, pausarDias } = usePerfil();
  const { ctx, pausar } = useHabitos();
  const aviso = useAviso();
  const hoje = hojeStr(),
    agora = pausaDeAgora(pausas, hoje);
  const meus = (ctx?.habitos || []).filter(g => g.created_by === ctx?.eu);
  const por = (n: number) => {
    const ate = somarDias(hoje, n - 1),
      hs = meus.filter(g => g.status === 'active');
    const volta = [pausarDias(ate), ...hs.map(g => pausar(g, n))];
    aoFim();
    aviso(`Pausado até ${curto(ate)}. A sequência${hs.length ? ' e os seus hábitos ficam guardados' : ' fica guardada'}.`, { desfazer: () => volta.forEach(f => f()) });
  };
  const voltar = () => {
    if (!agora) return;
    meus.filter(g => g.status === 'paused' && (u => u && u[0] === agora[0] && u[1] === agora[1])(g.cfg?.pauses?.at(-1))).forEach(g => pausar(g, null));
    pausarDias(null);
    aoFim();
    aviso('Pausa encerrada: a sequência e os hábitos voltaram');
  };
  if (agora)
    return (
      <View>
        <Texto estilo="detalhe" tom="suave" className="mb-6 px-2">{`Pausado até ${curto(agora[1])}. A sequência e os seus hábitos voltam sozinhos no dia seguinte.`}</Texto>
        <Botao titulo="Voltar agora" onPress={voltar} />
      </View>
    );
  const op = (n: number, t: string) => <Linha key={n} titulo={t} aoTocar={() => por(n)} />;
  return (
    <Grupo rotulo="Por quanto tempo" nota={`De hoje até no máximo ${curto(somarDias(hoje, PAUSA_MAX - 1))}. As tarefas da casa continuam com a casa.`}>
      {op(3, '3 dias')}
      {op(7, '1 semana')}
      {op(14, '2 semanas')}
      {op(PAUSA_MAX, `${PAUSA_MAX} dias`)}
    </Grupo>
  );
}
