/* O Hoje como a Rotina (Gus 16/11): a capa Próxima (a próxima coisa do dia, quanto falta, o Feito ali mesmo e o que vem depois) e a
   linha do tempo do dia (a hora à esquerda, o ponto e o fio, e a linha de verdade de cada coisa, com o círculo para marcar). Com a
   rotina ligada, os blocos dela entram na mesma linha (acordar, trabalho, academia, dormir). As regras moram em
   regras/linhaDoTempo.ts; cada linha de item é a mesma do resto do Hoje (a função `linha` do index), para o remédio, a conta e a
   tarefa terem o mesmo jeito em todo lugar. */
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Bell, Check } from 'lucide-react-native';

import { Icone, Texto } from '@/components/ui';
import { cn } from '@/lib/cn';
import { duracaoTexto, horaCurta, type NaLinha } from '@/dados/regras/rotina';
import { quandoFalta, semAHora, type NaLinhaDoHoje, type Proxima } from '@/dados/regras/linhaDoTempo';
import type { ItemHoje } from '@/dados/regras/hoje';

const marcavel = (i: ItemHoje) => i.tipo === 'tarefa' || i.tipo === 'conta' || i.tipo === 'etapa' || i.tipo === 'refeicao' || (i.tipo === 'bloco' && i.dentro.length > 0);

/* a capa do alto: a próxima coisa do dia. Rótulo, quanto do dia já foi (3 de 8) e a barra fina no pé */
export function CapaProxima({
  p,
  agora,
  feitas,
  total,
  aoFeito,
  aoAbrir,
  avisoNaHora,
  vazio,
}: {
  p: Proxima | null;
  agora: number;
  feitas: number;
  total: number;
  aoFeito: (i: ItemHoje) => void;
  aoAbrir: (i: ItemHoje) => void;
  /* o sino pequeno quando o aviso na hora vai tocar neste aparelho */
  avisoNaHora: boolean;
  vazio: ReactNode;
}) {
  const i = p?.i;
  const quando = i ? (p!.s != null ? `${horaCurta(p!.s)} · ${quandoFalta(p!.s, agora)}` : i.estado === 'atrasado' ? (i.detalhe[0] ?? 'venceu') : 'sem hora, quando der') : '';
  return (
    <View className="mb-6 rounded-[24px] border border-border bg-capa p-5">
      <View className="flex-row items-center justify-between gap-3">
        <Texto estilo="rotulo" tom="suave">
          {i ? (p!.s != null && quandoFalta(p!.s, agora) === 'agora' ? 'Agora' : 'Próxima') : 'Seu dia'}
        </Texto>
        {total ? (
          <Texto estilo="detalhe" tom="suave">
            {feitas} de {total} feitas
          </Texto>
        ) : null}
      </View>
      {i ? (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel={`Abrir ${i.titulo}`} onPress={() => aoAbrir(i)} className="mt-2 active:opacity-70">
            <Texto estilo="titulo" className="font-semi" numberOfLines={2}>
              {i.titulo}
            </Texto>
            <View className="mt-1 flex-row items-center gap-1.5">
              <Texto estilo="detalhe" className={cn(i.estado === 'atrasado' ? 'text-destructive' : 'text-muted-foreground')}>
                {quando}
              </Texto>
              {avisoNaHora && p!.s != null ? <Icone icone={Bell} tamanho={14} cor="muted-foreground" /> : null}
            </View>
          </Pressable>
          <View className="mt-4 flex-row items-center gap-3">
            {marcavel(i) ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={i.tipo === 'conta' ? `Pagar ${i.titulo}` : `Marcar ${i.titulo} como feita`}
                onPress={() => aoFeito(i)}
                className="min-h-toque flex-row items-center gap-2 rounded-full bg-primary px-5 active:opacity-80"
              >
                <Icone icone={Check} tamanho={18} cor="primary-foreground" />
                <Texto estilo="botao" className="text-primary-foreground">
                  {i.tipo === 'conta' ? 'Paguei' : 'Feito'}
                </Texto>
              </Pressable>
            ) : null}
            {p!.depois ? (
              <Texto estilo="detalhe" tom="suave" className="flex-1" numberOfLines={2}>
                Depois: {p!.depois.t}, {horaCurta(p!.depois.s)}
              </Texto>
            ) : null}
          </View>
        </>
      ) : (
        vazio
      )}
      {total ? (
        <View className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View className="h-1.5 rounded-full bg-primary" style={{ width: `${Math.round((feitas / total) * 100)}%` }} />
        </View>
      ) : null}
    </View>
  );
}

/* o texto do bloco da rotina na linha: "8h às 18h", "1h" ou nada */
const duracaoDoBloco = (b: NaLinha) => (b.papel === 'turno' ? `até ${horaCurta(b.e)}` : b.dur ? duracaoTexto(b.dur) : '');

/* a linha do tempo do dia: a hora, o ponto e o fio; o item na linha de sempre (com o círculo), o bloco da rotina numa faixa mais
   leve, e o agora como uma marca na cor de destaque */
/* noAgora: o que não tem hora e o que venceu, logo abaixo do agora (dá para fazer já), no fio da linha */
export function LinhaDoTempoDoHoje({
  L,
  linha,
  aoBloco,
  noAgora,
  doAgora,
}: {
  L: NaLinhaDoHoje[];
  linha: (i: ItemHoje) => ReactNode;
  aoBloco: (b: NaLinha) => void;
  noAgora?: ReactNode;
  doAgora?: string;
}) {
  return (
    <View className="mb-6">
      {L.map((x, k) => {
        const ultimo = k === L.length - 1;
        if (x.k === 'agora')
          return (
            <View key="agora">
              {/* o agora (Gus 16/11: sem a régua de ponta a ponta, que brigava com a divisória): o ponto cheio com um halo no fio e
                  uma pílula "Agora", sem traço atravessando a tela */}
              <View className="min-h-toque flex-row items-center gap-3" accessibilityLabel={`Agora, ${horaCurta(x.s)}`}>
                <Texto estilo="detalhe" tom="destaque" className="w-[44px] text-right font-semi">
                  {horaCurta(x.s)}
                </Texto>
                <View className="w-3.5 items-center self-stretch">
                  <View className={cn('w-0.5 flex-1', k === 0 ? 'bg-transparent' : 'bg-border')} />
                  <View className="h-[18px] w-[18px] items-center justify-center rounded-full bg-secondary">
                    <View className="h-2.5 w-2.5 rounded-full bg-primary" />
                  </View>
                  <View className={cn('w-0.5 flex-1', ultimo && !noAgora ? 'bg-transparent' : 'bg-border')} />
                </View>
                <View className="rounded-full bg-secondary px-3 py-1">
                  <Texto estilo="detalhe" className="font-semi text-secondary-foreground">
                    Agora
                  </Texto>
                </View>
                {doAgora ? (
                  <Texto estilo="detalhe" tom="suave" className="flex-1" numberOfLines={1}>
                    {doAgora}
                  </Texto>
                ) : null}
              </View>
              {noAgora ? (
                <View className="flex-row gap-3">
                  <View className="w-[44px]" />
                  <View className="w-3.5 items-center">{!ultimo ? <View className="w-0.5 flex-1 bg-border" /> : null}</View>
                  <View className="mb-2 mt-1 flex-1">{noAgora}</View>
                </View>
              ) : null}
            </View>
          );
        const forte = x.k === 'bloco' && (x.b.papel === 'acordar' || x.b.papel === 'dormir' || x.b.papel === 'turno');
        return (
          <View key={x.k === 'item' ? x.i.id : `b-${x.b.id}`} className="flex-row gap-3">
            <Texto estilo="detalhe" tom="suave" className={cn('w-[44px] text-right', x.k === 'item' ? 'pt-[22px]' : 'pt-[13px]')}>
              {horaCurta(x.s)}
            </Texto>
            <View className="w-3.5 items-center">
              <View className={cn('w-0.5 bg-border', x.k === 'item' ? 'h-[25px]' : 'h-[16px]', k === 0 && 'bg-transparent')} />
              <View
                className={cn(
                  'h-3 w-3 rounded-full',
                  x.k === 'item' ? 'border-2 border-primary bg-background' : forte ? 'bg-muted-foreground' : 'border-2 border-input bg-background',
                )}
              />
              {!ultimo ? <View className="w-0.5 flex-1 bg-border" /> : null}
            </View>
            {x.k === 'item' ? (
              <View className="mb-2 flex-1 overflow-hidden rounded-[20px] bg-card">{linha(semAHora(x.i))}</View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${x.b.t}, ${horaCurta(x.s)}. Abrir a rotina`}
                onPress={() => aoBloco(x.b)}
                className="mb-2 min-h-toque flex-1 flex-row items-center gap-2 px-1 active:opacity-70"
              >
                <Texto className="flex-1 text-muted-foreground" numberOfLines={1}>
                  {x.b.t}
                </Texto>
                <Texto estilo="detalhe" tom="suave">
                  {x.b.papel === 'dormir' ? '' : duracaoDoBloco(x.b)}
                </Texto>
              </Pressable>
            )}
          </View>
        );
      })}
    </View>
  );
}
