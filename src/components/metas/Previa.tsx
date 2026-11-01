/* A prévia das Metas (Gus, 31/10): na primeira vez que a pessoa abre a seção, uma janela mostra como uma meta fica, com um exemplo
   pronto, antes de pedir qualquer coisa. Fecha no "Agora não" ou leva direto à criação em páginas; volta pela linha
   "Como funciona uma meta" (a ajuda no lugar). O desenho da trilha (TrilhaDesenho) é o mesmo da última página da criação. */
import { View } from 'react-native';
import { Check, Flag, Footprints, ListChecks, Target } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';

import { Botao, Grupo, Icone, Texto } from '@/components/ui';
import { Janela } from '@/components/ui/Janela';
import { cn } from '@/lib/cn';

export type PassoDesenho = { titulo: string; detalhe?: string; estado: 'feito' | 'agora' | 'depois'; pct?: number; itens?: string[] };

/* a trilha sem toque: o círculo de cada passo (✓, o ponto do "agora" ou o número), o fio verde até o primeiro que falta e a chegada */
export function TrilhaDesenho({ passos, chegada }: { passos: PassoDesenho[]; chegada: string }) {
  const ate = passos.findIndex(x => x.estado !== 'feito');
  return (
    <View className="px-4 pt-3">
      {passos.map((x, i) => (
        <View key={i} className="flex-row gap-3">
          <View className="w-11 items-center">
            <View className="min-h-toque min-w-toque items-center justify-center">
              <View
                className={cn(
                  'h-8 w-8 items-center justify-center rounded-full border-2',
                  x.estado === 'feito' ? 'border-success bg-success' : x.estado === 'agora' ? 'border-primary bg-secondary' : 'border-border bg-card',
                )}>
                {x.estado === 'feito' ? (
                  <Icone icone={Check} tamanho={16} cor="background" />
                ) : x.estado === 'agora' ? (
                  <View className="h-3 w-3 rounded-full bg-primary" />
                ) : (
                  <Texto estilo="detalhe" tom="suave">
                    {String(i + 1)}
                  </Texto>
                )}
              </View>
            </View>
            {i < passos.length - 1 ? (
              <View className={cn('w-0.5 flex-1', ate < 0 || i < ate ? 'bg-success' : 'bg-border')} style={{ minHeight: 14 }} />
            ) : null}
          </View>
          <View className="flex-1 pb-4">
            <View className="min-h-toque justify-center">
              <View className="flex-row items-baseline justify-between gap-2">
                <Texto numberOfLines={2} tom={x.estado === 'feito' ? 'suave' : 'normal'} className={cn('flex-1', x.estado === 'agora' && 'font-semi')}>
                  {x.titulo}
                </Texto>
                {x.estado === 'agora' && x.pct ? (
                  <Texto estilo="detalhe" className="font-semi">{`${Math.round(x.pct * 100)}%`}</Texto>
                ) : null}
              </View>
              {x.detalhe ? (
                <Texto estilo="detalhe" tom={x.estado === 'agora' ? 'destaque' : 'suave'} numberOfLines={1}>
                  {x.detalhe}
                </Texto>
              ) : null}
            </View>
            {x.itens?.map((t, j) => (
              <Texto key={j} estilo="detalhe" tom="suave" numberOfLines={1} className="mt-1">
                {`· ${t}`}
              </Texto>
            ))}
          </View>
        </View>
      ))}
      <View className="flex-row items-center gap-3 pb-4">
        <View className="w-11 items-center">
          <Icone icone={Flag} tamanho={22} cor="destaque" />
        </View>
        <Texto className="flex-1 font-semi">{chegada}</Texto>
      </View>
    </View>
  );
}

/* o exemplo da prévia: uma viagem, com um passo feito, um no meio e um por vir */
const EXEMPLO: PassoDesenho[] = [
  { titulo: 'Tirar o passaporte', detalhe: 'Feito', estado: 'feito' },
  { titulo: 'Juntar R$ 8.000', detalhe: 'Você está aqui · R$ 3.200 de R$ 8.000', estado: 'agora', pct: 0.4, itens: ['Guardar R$ 800 por mês', 'Gastar menos com delivery'] },
  { titulo: 'Comprar as passagens', detalhe: '1 tarefa', estado: 'depois' },
  { titulo: 'Reservar a hospedagem', detalhe: '1 conta', estado: 'depois' },
];
const PONTOS: [LucideIcon, string, string][] = [
  [Target, 'O que e até quando', 'Você dá um nome e uma data. O Homya diz se você está no ritmo.'],
  [Footprints, 'Um passo de cada vez', 'A meta vira um caminho. Dá para fazer um passo antes do outro: o ✓ fica.'],
  [ListChecks, 'Cada passo junta o que leva até ele', 'Tarefas, contas, hábitos e dinheiro. O que você registra no Homya soma sozinho.'],
];

export function PreviaMetas({ aberta, primeira, aoCriar, aoFechar }: { aberta: boolean; primeira: boolean; aoCriar: () => void; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Como funciona" aoFechar={aoFechar}>
      <Texto estilo="chamada" accessibilityRole="header" className="mb-2">
        Conquiste algo grande, um passo de cada vez
      </Texto>
      <Texto estilo="detalhe" tom="suave" className="mb-6">
        Um exemplo de como fica:
      </Texto>
      <Grupo rotulo="✈️ Viagem para Lisboa · 1 de 4 passos">
        <TrilhaDesenho passos={EXEMPLO} chegada="Chegada: jul/2027" />
      </Grupo>
      <Grupo>
        {PONTOS.map(([ic, t, s]) => (
          <View key={t} className="min-h-toque flex-row items-center gap-3 px-4 py-3">
            <Icone icone={ic} tamanho={22} cor="destaque" />
            <View className="flex-1">
              <Texto className="font-media">{t}</Texto>
              <Texto estilo="detalhe" tom="suave">
                {s}
              </Texto>
            </View>
          </View>
        ))}
      </Grupo>
      <Botao titulo={primeira ? 'Criar minha primeira meta' : 'Criar uma meta'} onPress={aoCriar} />
      <Botao titulo="Agora não" tipo="texto" onPress={aoFechar} className="mt-2" />
    </Janela>
  );
}
