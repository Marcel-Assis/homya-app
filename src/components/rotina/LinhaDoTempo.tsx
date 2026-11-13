/* A linha do tempo de um dia da rotina (a hora, o ponto e o bloco), do acordar ao dormir: o modelo do tipo de dia e a aba Rotina
   usam a mesma. Cada bloco mostra as coisas para marcar, o que ele mostra do app e, na aba Rotina, o que o app já põe naquele dia
   sozinho (a tarefa, o compromisso e a conta com hora caem no bloco da hora deles). Tocar no bloco abre a janela dele. */
import { Pressable, View } from 'react-native';
import { CalendarDays, CircleCheck, Link2, Wallet, type LucideIcon } from 'lucide-react-native';

import { Icone, Texto } from '@/components/ui';
import { cn } from '@/lib/cn';
import { duracaoTexto, horaCurta, type Bloco, type NaLinha } from '@/dados/regras/rotina';
import { iconeDoBloco } from '@/components/rotina/icones';

/* o que o app põe no dia sozinho: a hora (em minutos), o nome e de onde vem */
export type DoApp = { id: string; s: number; t: string; k: 'tarefa' | 'compromisso' | 'conta' };
const ICONE_DO_APP: Record<DoApp['k'], LucideIcon> = { tarefa: CircleCheck, compromisso: CalendarDays, conta: Wallet };

/* em que bloco cai cada coisa do app: o último bloco que começa até a hora dela */
function porBloco(linha: NaLinha[], doApp: DoApp[]) {
  const m = new Map<string, DoApp[]>();
  for (const x of [...doApp].sort((a, b) => a.s - b.s)) {
    const b = [...linha].reverse().find(y => y.s <= x.s && y.papel !== 'dormir') ?? linha[0];
    if (b) m.set(b.id, [...(m.get(b.id) ?? []), x]);
  }
  return m;
}

export function LinhaDoTempo({
  linha,
  iconeDoTipo,
  acordar,
  nomeDoLigado,
  doApp = [],
  aoTocar,
}: {
  linha: NaLinha[];
  iconeDoTipo: string;
  acordar: number;
  nomeDoLigado: (b: Bloco) => string | null;
  doApp?: DoApp[];
  aoTocar: (b: NaLinha) => void;
}) {
  const doBloco = porBloco(linha, doApp);
  return (
    <View className="mb-4">
      {linha.map((b, k) => {
        const forte = b.papel === 'acordar' || b.papel === 'dormir' || b.papel === 'turno';
        const lig = nomeDoLigado(b);
        const app = doBloco.get(b.id) ?? [];
        return (
          <View key={b.id} className="flex-row gap-3">
            <Texto estilo="detalhe" tom="suave" className="w-[52px] pt-4 text-right">
              {horaCurta(b.s)}
            </Texto>
            <View className="w-3.5 items-center">
              <View className={cn('mt-5 h-3 w-3 rounded-full', forte ? 'bg-primary' : 'border-2 border-input bg-background')} />
              {k < linha.length - 1 ? <View className="w-0.5 flex-1 bg-border" /> : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${b.t}, ${horaCurta(b.s)}. Mudar`}
              onPress={() => aoTocar(b)}
              className={cn('mb-2 flex-1 rounded-[20px] px-4 py-3 active:opacity-80', b.papel === 'turno' ? 'bg-secondary' : 'bg-card')}>
              <View className="flex-row items-center gap-2">
                <Texto className={cn('flex-1 font-media', b.papel === 'turno' && 'text-secondary-foreground')} numberOfLines={1}>
                  {b.t}
                </Texto>
                {b.papel === 'turno' || b.dur ? (
                  <Texto estilo="detalhe" className={b.papel === 'turno' ? 'text-secondary-foreground' : 'text-muted-foreground'}>
                    {b.papel === 'turno' ? `${horaCurta(b.s)} às ${horaCurta(b.e)}` : duracaoTexto(b.e - b.s)}
                  </Texto>
                ) : (
                  <Icone icone={iconeDoBloco(b, iconeDoTipo)} cor="muted-foreground" tamanho={16} />
                )}
              </View>
              {b.papel === 'dormir' ? (
                <Texto estilo="detalhe" tom="suave">
                  {duracaoTexto(Math.max(0, acordar + 1440 - b.s))} de sono até as {horaCurta(acordar)}
                </Texto>
              ) : null}
              {lig ? (
                <View className="mt-1 flex-row items-center gap-1.5">
                  <Icone icone={Link2} cor="destaque" tamanho={14} />
                  <Texto estilo="detalhe" tom="destaque" numberOfLines={1} className="flex-1">
                    {lig}
                  </Texto>
                </View>
              ) : null}
              {b.qd ? (
                <Texto estilo="detalhe" tom="suave">
                  Recebe as tarefas sem hora
                </Texto>
              ) : null}
              {b.itens?.length || app.length ? (
                <View className="mt-2 gap-1.5">
                  {b.itens?.map(x => (
                    <View key={x.id} className="flex-row items-center gap-2">
                      <View className="h-4 w-4 rounded-full border-2 border-input" />
                      <Texto estilo="detalhe" className="flex-1" numberOfLines={1}>
                        {x.t}
                      </Texto>
                    </View>
                  ))}
                  {app.map(x => (
                    <View key={x.id} className="flex-row items-center gap-2" accessibilityLabel={`${horaCurta(x.s)}, ${x.t}: vem do app`}>
                      <Icone icone={ICONE_DO_APP[x.k]} cor="muted-foreground" tamanho={16} />
                      <Texto estilo="detalhe" className="flex-1" numberOfLines={1}>
                        {x.t}
                      </Texto>
                      <Texto estilo="detalhe" tom="suave">
                        {horaCurta(x.s)}
                      </Texto>
                    </View>
                  ))}
                </View>
              ) : null}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
