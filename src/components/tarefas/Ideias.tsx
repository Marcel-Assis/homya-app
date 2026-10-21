/* Ideias para a casa (SHEETS.ideias do PWA, js/agenda.js): tarefas prontas por cômodo, com a frequência de costume. Toque nas
   que quer e adicione de uma vez; a que já existe aparece marcada como "já tem". Toda semana cai no dia de hoje; mais espaçada vira
   limpeza por frequência (pede atenção, não atrasa). */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check, Circle } from 'lucide-react-native';

import { IconeComodo } from '@/components/casa/IconeComodo';
import { Botao, Grupo, Icone, Janela, Texto, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { COMODOS_PADRAO, comodosDe } from '@/dados/regras/casa';
import { IDEIAS, comodoDaIdeia, frequenciaDaIdeia, tarefaDaIdeia, temIdeia } from '@/dados/regras/tarefas';
import { useTarefas } from '@/dados/tarefas';
import { hojeStr } from '@/lib/datas';

export function JanelaIdeias({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Ideias para a casa" aoFechar={aoFechar}>
      {aberta ? <Lista aoFechar={aoFechar} /> : null}
    </Janela>
  );
}

function Lista({ aoFechar }: { aoFechar: () => void }) {
  const { dados } = useDados();
  const { criarLinhas } = useTarefas();
  const aviso = useAviso();
  const [sel, setSel] = useState<string[]>([]);
  const comodos = comodosDe(dados.casa);
  const grupos = COMODOS_PADRAO.map(c => ({ c, casa: comodoDaIdeia(c.id, comodos), xs: IDEIAS.filter(x => x.comodo === c.id) })).filter(g => g.xs.length);
  const adicionar = () => {
    const cols = IDEIAS.filter(x => sel.includes(x.id)).map(x => tarefaDaIdeia(x, comodoDaIdeia(x.comodo, comodos)?.id ?? null, hojeStr()));
    const desfazer = criarLinhas(cols);
    if (!desfazer) return;
    aoFechar();
    aviso(cols.length === 1 ? `${cols[0].title}: em Tarefas` : `${cols.length} tarefas em Tarefas`, { desfazer });
  };
  return (
    <>
      <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
        Toque nas que a casa faz. Elas entram em Tarefas com a frequência ao lado, e você muda depois.
      </Texto>
      {grupos.map(g => (
        <Grupo key={g.c.id} rotulo={g.casa?.n ?? g.c.n}>
          {g.xs.map(x => {
            const ja = temIdeia(x, dados.tarefas, g.casa?.id ?? null), on = sel.includes(x.id);
            return (
              <Pressable
                key={x.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on || ja, disabled: ja }}
                accessibilityLabel={`${x.titulo}, ${frequenciaDaIdeia(x.dias)}${ja ? ', já tem' : ''}`}
                disabled={ja}
                onPress={() => setSel(s => (s.includes(x.id) ? s.filter(i => i !== x.id) : [...s, x.id]))}
                className="min-h-toque flex-row items-center gap-3 px-4 py-2">
                <Icone icone={on || ja ? Check : Circle} tamanho={20} cor={ja ? 'muted-foreground' : on ? 'success' : 'muted-foreground'} />
                <View className="flex-1">
                  <Texto className={ja ? 'text-muted-foreground' : undefined}>{x.titulo}</Texto>
                  <Texto estilo="detalhe" tom="suave">
                    {ja ? 'já tem' : frequenciaDaIdeia(x.dias)}
                  </Texto>
                </View>
                <IconeComodo id={g.c.id} nome={g.c.n} tamanho={16} cor="muted-foreground" />
              </Pressable>
            );
          })}
        </Grupo>
      ))}
      <Botao titulo={sel.length ? `Adicionar ${sel.length === 1 ? '1 tarefa' : `${sel.length} tarefas`}` : 'Escolha as tarefas'} disabled={!sel.length} onPress={adicionar} />
    </>
  );
}
