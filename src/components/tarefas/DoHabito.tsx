/* Na janela da tarefa que um hábito pôs em Tarefas (kitTaskHtml do PWA): o treino com os exercícios e a última carga, a corrida ou a
   matéria da vez do ciclo, e o botão que abre o hábito para registrar. Registrar já conclui a tarefa (o hábito marca o dia). */
import { useState } from 'react';
import { View } from 'react-native';
import { Play, Plus } from 'lucide-react-native';

import { JanelaHabito, type AlvoHabito } from '@/components/eu/JanelaHabito';
import { Rotulo } from '@/components/eu/campos';
import { Botao, Grupo, Linha, Texto } from '@/components/ui';
import { useCtxHabitos } from '@/dados/habitos';
import type { Tarefa } from '@/dados/regras/hoje';
import { habitoDaTarefa } from '@/dados/regras/tarefaHabito';

export function DoHabito({ t }: { t: Tarefa }) {
  const ctx = useCtxHabitos();
  const [alvo, setAlvo] = useState<AlvoHabito>(null);
  const h = ctx ? habitoDaTarefa(t.title, ctx) : null;
  if (!h) return null;
  /* o treino abre no treino desta tarefa, com os exercícios para anotar, mesmo fora do dia dele (a usuária, 02/11: abria no de hoje) */
  const abrir = () => setAlvo(h.k === 'treino' ? { id: h.g.id, treino: h.p.id } : { id: h.g.id });
  return (
    <View className="mb-1 mt-5">
      {h.k === 'treino' && h.exs.length ? (
        <>
          <Rotulo>Exercícios</Rotulo>
          <Grupo>
            {h.exs.map(x => (
              <Linha key={x.id} titulo={x.n} valor={x.ultima || undefined} />
            ))}
          </Grupo>
        </>
      ) : null}
      {h.k === 'estudo' ? (
        <Texto estilo="detalhe" tom="suave" className="mb-3 px-2">
          {`Agora no ciclo: ${h.materia.n}. Se hoje não der, ela continua a próxima.`}
        </Texto>
      ) : null}
      <Botao
        titulo={h.k === 'treino' ? 'Registrar treino' : h.k === 'corrida' ? 'Registrar corrida' : `Estudar ${h.materia.n}`}
        icone={h.k === 'estudo' ? Play : Plus}
        tipo="contorno"
        onPress={abrir}
      />
      <View className="h-5" />
      <JanelaHabito alvo={alvo} aoFechar={() => setAlvo(null)} />
    </View>
  );
}
