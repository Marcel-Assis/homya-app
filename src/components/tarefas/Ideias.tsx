/* Ideias para a casa (SHEETS.ideias do PWA, js/agenda.js): tarefas prontas por cômodo, com a frequência de costume. Toque nas
   que quer e adicione de uma vez; a que já existe aparece marcada como "já tem". Toda semana cai no dia de hoje; mais espaçada vira
   limpeza por frequência (pede atenção, não atrasa). Tocar no nome abre a página da ideia: em que cômodos (e, toda semana, em que dia de
   cada um) e quem faz, antes de criar (ideaPageHtml do PWA). */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check, ChevronRight, Circle, Users } from 'lucide-react-native';

import { JanelaPlanos } from '@/components/eu/Planos';
import { usePerfil } from '@/dados/perfil';
import { fraseDoLimite, limite, usado } from '@/dados/regras/planos';
import { useJanelaPlanos } from '@/components/eu/Plus';
import { IconeComodo } from '@/components/casa/IconeComodo';
import { Botao, Escolha, Grupo, Icone, Janela, LinhaChave, Texto, useAberta, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { COMODOS_PADRAO, comodosDe } from '@/dados/regras/casa';
import { IDEIAS, comodoDaIdeia, frequenciaDaIdeia, tarefaDaIdeia, tarefasDaIdeia, temIdeia, type Ideia } from '@/dados/regras/tarefas';
import { useTarefas } from '@/dados/tarefas';
import { hojeStr } from '@/lib/datas';

export function JanelaIdeias({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const [ideia, setIdeia] = useState<Ideia | null>(null);
  const { cheio } = usePerfil();
  const fechar = () => (setIdeia(null), aoFechar());
  /* no Grátis, com as 30 tarefas por fazer, as ideias (que viram tarefas) abrem o Plus */
  if (aberta && cheio('tasks')) return <JanelaPlanos aberta motivo={fraseDoLimite('tasks')} aoFechar={fechar} />;
  return (
    <Janela aberta={aberta} titulo={ideia?.titulo ?? 'Ideias para a casa'} aoFechar={fechar} aoVoltar={ideia ? () => setIdeia(null) : undefined}>
      {aberta ? ideia ? <PaginaDaIdeia key={ideia.id} x={ideia} aoFechar={fechar} /> : <Lista aoFechar={fechar} aoAbrir={setIdeia} /> : null}
    </Janela>
  );
}

const DIAS: [number, string][] = [
  [-1, 'Não'],
  [1, 'Segunda'],
  [2, 'Terça'],
  [3, 'Quarta'],
  [4, 'Quinta'],
  [5, 'Sexta'],
  [6, 'Sábado'],
  [0, 'Domingo'],
];

/* a página da ideia: os cômodos (toda semana, o dia de cada um), quem faz e o botão no fim */
function PaginaDaIdeia({ x, aoFechar }: { x: Ideia; aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const { criarLinhas } = useTarefas();
  const aviso = useAviso();
  const { aberta, abrir, fechar } = useAberta();
  const comodos = comodosDe(dados.casa);
  const semana = x.dias === 7;
  const hoje = hojeStr();
  const doIdeia = comodoDaIdeia(x.comodo, comodos);
  const [on, setOn] = useState<Record<string, number>>(doIdeia ? { [doIdeia.id]: new Date(`${hoje}T12:00:00`).getDay() } : {});
  const varios = dados.membros.length > 1;
  const [quem, setQuem] = useState<'r' | 'q' | 'v'>(varios ? 'r' : 'v');
  const n = Object.keys(on).length;
  const marcar = (id: string, d: number | null) => setOn(o => (d == null || d < 0 ? Object.fromEntries(Object.entries(o).filter(([k]) => k !== id)) : { ...o, [id]: d }));
  /* no Grátis, até 3 tarefas que se repetem (Gus, 02/11): as ideias que se repetem e passam disso abrem o Plus */
  const { ligados, plano } = usePerfil();
  const planos = useJanelaPlanos();
  const adicionar = () => {
    if (!eu || !n) return;
    const linhas = tarefasDaIdeia(x, on, hoje, quem, dados.membros.map(m => m.user_id), eu);
    const repetem = linhas.filter(l => l.recurrence_days).length;
    if (repetem && repetem > limite('rotinas', ligados, plano) - usado('rotinas', eu, dados, hoje)) return planos.abrir(fraseDoLimite('rotinas'));
    const desfazer = criarLinhas(linhas);
    if (!desfazer) return;
    aoFechar();
    aviso(n > 1 ? `${n} tarefas adicionadas` : 'Tarefa adicionada', { desfazer });
  };
  return (
    <>
      <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
        {`Sugerido: ${frequenciaDaIdeia(x.dias)}. ${semana ? 'Escolha em que dia cada cômodo entra.' : 'Escolha os cômodos.'}`}
      </Texto>
      <Grupo rotulo={semana ? 'Onde e quando' : 'Onde'}>
        {comodos.map(c =>
          semana ? (
            <Escolha
              key={c.id}
              titulo={c.n}
              opcoes={DIAS}
              valor={on[c.id] ?? -1}
              aoEscolher={d => (marcar(c.id, d), fechar())}
              aberta={aberta === c.id}
              aoAbrir={() => abrir(c.id)}
            />
          ) : (
            <LinhaChave key={c.id} titulo={c.n} ligado={on[c.id] != null} aoMudar={v => marcar(c.id, v ? 0 : null)} />
          ),
        )}
      </Grupo>
      {varios ? (
        <Grupo>
          <Escolha
            titulo="Quem faz"
            icone={Users}
            opcoes={[
              ['r', 'Rodízio'],
              ['q', 'Qualquer um'],
              ['v', 'Você'],
            ]}
            valor={quem}
            aoEscolher={v => (setQuem(v), fechar())}
            aberta={aberta === 'quem'}
            aoAbrir={() => abrir('quem')}
          />
        </Grupo>
      ) : null}
      <Botao titulo={n > 1 ? `Adicionar ${n} tarefas` : 'Adicionar tarefa'} disabled={!n} onPress={adicionar} />
      {planos.janela}
    </>
  );
}

function Lista({ aoFechar, aoAbrir }: { aoFechar: () => void; aoAbrir: (x: Ideia) => void }) {
  const { dados, eu } = useDados();
  const { ligados, plano } = usePerfil();
  const planos = useJanelaPlanos();
  const { criarLinhas } = useTarefas();
  const aviso = useAviso();
  const [sel, setSel] = useState<string[]>([]);
  const comodos = comodosDe(dados.casa);
  const grupos = COMODOS_PADRAO.map(c => ({ c, casa: comodoDaIdeia(c.id, comodos), xs: IDEIAS.filter(x => x.comodo === c.id) })).filter(g => g.xs.length);
  const adicionar = () => {
    const cols = IDEIAS.filter(x => sel.includes(x.id)).map(x => tarefaDaIdeia(x, comodoDaIdeia(x.comodo, comodos)?.id ?? null, hojeStr()));
    const repetem = cols.filter(c => c.recurrence_days).length;
    if (eu && repetem && repetem > limite('rotinas', ligados, plano) - usado('rotinas', eu, dados, hojeStr())) return planos.abrir(fraseDoLimite('rotinas'));
    const desfazer = criarLinhas(cols);
    if (!desfazer) return;
    aoFechar();
    aviso(cols.length === 1 ? `${cols[0].title}: em Tarefas` : `${cols.length} tarefas em Tarefas`, { desfazer });
  };
  return (
    <>
      <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
        Marque as que a casa faz e adicione de uma vez, com a frequência ao lado. Toque no nome para escolher os cômodos, o dia e quem faz.
      </Texto>
      {grupos.map(g => (
        <Grupo key={g.c.id} rotulo={g.casa?.n ?? g.c.n}>
          {g.xs.map(x => {
            const ja = temIdeia(x, dados.tarefas, g.casa?.id ?? null), on = sel.includes(x.id);
            return (
              <View key={x.id} className="min-h-toque flex-row items-center">
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on || ja, disabled: ja }}
                  accessibilityLabel={`${x.titulo}, ${frequenciaDaIdeia(x.dias)}${ja ? ', já tem' : ''}`}
                  disabled={ja}
                  onPress={() => setSel(s => (s.includes(x.id) ? s.filter(i => i !== x.id) : [...s, x.id]))}
                  className="min-h-toque min-w-toque items-center justify-center pl-2">
                  <Icone icone={on || ja ? Check : Circle} tamanho={20} cor={ja ? 'muted-foreground' : on ? 'primary' : 'muted-foreground'} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${x.titulo}: escolher os cômodos, o dia e quem faz`}
                  onPress={() => aoAbrir(x)}
                  className="min-h-toque flex-1 flex-row items-center gap-3 py-2 pr-4 active:bg-accent">
                  <View className="flex-1">
                    <Texto className={ja ? 'text-muted-foreground' : undefined}>{x.titulo}</Texto>
                    <Texto estilo="detalhe" tom="suave">
                      {ja ? 'já tem' : frequenciaDaIdeia(x.dias)}
                    </Texto>
                  </View>
                  <IconeComodo id={g.c.id} nome={g.c.n} icone={g.c.i} tamanho={16} cor="muted-foreground" />
                  <Icone icone={ChevronRight} tamanho={18} cor="muted-foreground" />
                </Pressable>
              </View>
            );
          })}
        </Grupo>
      ))}
      <Botao titulo={sel.length ? `Adicionar ${sel.length === 1 ? '1 tarefa' : `${sel.length} tarefas`}` : 'Escolha as tarefas'} disabled={!sel.length} onPress={adicionar} />
      {planos.janela}
    </>
  );
}
