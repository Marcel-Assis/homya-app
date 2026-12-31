/* Quem fez o quê › Tempo nas tarefas (DEC-M-259, Homya Plus): quanto tempo cada tarefa levou, somado e por vez, na semana ou no mês. Uma linha
   na página, que abre a janela. As contas são as do tempoGasto (regras/tarefas.ts), com os minutos do cronômetro. */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Timer } from 'lucide-react-native';

import { PreviaPlus } from '@/components/eu/Plus';
import { AbasSeda, Barra, Grupo, Janela, Linha, Texto, Vazio } from '@/components/ui';
import { useCtxCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { fmtMin, tempoGasto } from '@/dados/regras/tarefas';
import { hojeStr } from '@/lib/datas';

export function TempoNasTarefas() {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Grupo>
        <Linha icone={Timer} titulo="Tempo nas tarefas" aoTocar={() => setAberta(true)} />
      </Grupo>
      <Janela aberta={aberta} titulo="Tempo nas tarefas" aoFechar={() => setAberta(false)}>
        {aberta ? <Relatorio /> : null}
      </Janela>
    </>
  );
}

function Relatorio() {
  const ctx = useCtxCasa();
  const { dados } = useDados();
  const [p, setP] = useState<'semana' | 'mes'>('semana');
  const T = useMemo(() => (ctx ? tempoGasto(dados.conclusoes, ctx.membros, p, hojeStr(), ctx.eu) : null), [ctx, dados.conclusoes, p]);
  if (!ctx || !T) return null;
  const nome = (u: string) => (u === ctx.eu ? 'Você' : (ctx.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const maior = T.porTarefa[0]?.min || 1;
  return (
    <PreviaPlus titulo="Quanto tempo cada tarefa leva" motivo="O cronômetro e o tempo das tarefas são do Homya Plus." altura={420} perda="Toque no play ao começar a tarefa, e o tempo aparece aqui.">
      <View className="mb-4">
        <AbasSeda rotulo="Período" opcoes={[['semana', 'Semana'], ['mes', 'Mês']]} valor={p} aoMudar={setP} />
      </View>
      {!T.total ? (
        <Grupo>
          <Vazio icone={Timer} titulo={`Nenhum tempo ${T.nome}`} texto="Toque no play ao lado da tarefa quando começar. Ao concluir, o tempo aparece aqui." />
        </Grupo>
      ) : (
        <>
          <Grupo rotulo={`${fmtMin(T.total)} ${T.nome}`}>
            {T.porTarefa.map(x => (
              <View key={x.titulo} className="gap-1 px-4 py-3">
                <View className="flex-row gap-2">
                  <Texto className="flex-1" numberOfLines={2}>
                    {x.titulo}
                  </Texto>
                  <Texto className="font-semi">{fmtMin(x.min)}</Texto>
                </View>
                <Barra pct={x.min / maior} rotulo={`${x.titulo}: ${fmtMin(x.min)}`} />
                <Texto estilo="detalhe" tom="suave">
                  {x.n > 1 ? `${x.n} vezes · ${fmtMin(x.min / x.n)} cada` : '1 vez'}
                </Texto>
              </View>
            ))}
          </Grupo>
          {T.porPessoa.length > 1 ? (
            <Grupo rotulo="Por pessoa">
              {T.porPessoa.map(x => (
                <Linha key={x.u} titulo={nome(x.u)} valor={fmtMin(x.min)} />
              ))}
            </Grupo>
          ) : null}
        </>
      )}
    </PreviaPlus>
  );
}
