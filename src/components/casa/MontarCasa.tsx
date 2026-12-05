/* "Montar a casa" (Gus, 31/10): a Casa configurada em etapas na primeira vez, como o Montar o seu mês. Cômodos (fichas) →
   tarefas de cada cômodo (as Ideias para a casa, as comuns já marcadas) → quem faz (só morando junto) → prêmio da semana (só com
   pontos) → pronto, com o resumo. Nada é gravado até o fim; no fim tudo entra pelas funções de sempre e o aviso tem um Desfazer só.
   As regras moram em dados/regras/montarCasa.ts. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check, Circle, Gift, Home, ListChecks, Users } from 'lucide-react-native';

import { Campo, Capa, Etapas, Fichas, Grupo, Icone, Linha, Segmentado, Texto, useAviso } from '@/components/ui';
import { novoId } from '@/dados/fila';
import { useCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { usePerfil } from '@/dados/perfil';
import { COMODOS_PADRAO, comodosDe, type Comodo } from '@/dados/regras/casa';
import {
  cabemTarefas,
  chaveDaIdeia,
  comodoNovo,
  etapasDaCasa,
  ideiasDoComodo,
  ideiasIniciais,
  outraEtapaDaCasa,
  PREMIOS_SUGERIDOS,
  tarefasDaCasa,
} from '@/dados/regras/montarCasa';
import { limite, usado } from '@/dados/regras/planos';
import { frequenciaDaIdeia, temIdeia } from '@/dados/regras/tarefas';
import { useTarefas } from '@/dados/tarefas';
import { placarNaTela } from '@/dados/regras/pontos';
import { hojeStr } from '@/lib/datas';

export function MontarCasa({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const { ctx, salvarComodos, salvarMeta } = useCasa();
  const { criarLinhas } = useTarefas();
  const { jogo: jogoLigado, ligados, plano } = usePerfil();
  /* o prêmio da semana só com o placar na tela (DEC-M-034) */
  const jogo = placarNaTela(jogoLigado);
  const aviso = useAviso();
  const hoje = hojeStr();
  const varias = dados.membros.length > 1;
  const etapas = useMemo(() => etapasDaCasa(varias, jogo), [varias, jogo]);

  const atuais = comodosDe(dados.casa);
  /* as fichas: os cômodos desta casa e os do padrão que ela não tem */
  const [todos, setTodos] = useState<Comodo[]>(() => [...atuais, ...COMODOS_PADRAO.filter(p => !atuais.some(c => c.id === p.id))]);
  const [sel, setSel] = useState<string[]>(() => atuais.map(c => c.id));
  const [outro, setOutro] = useState('');
  const escolhidos = todos.filter(c => sel.includes(c.id));
  const [marcadas, setMarcadas] = useState<string[] | null>(null);
  const [quem, setQuem] = useState<'r' | 'q' | 'v'>('r');
  const [premio, setPremio] = useState(dados.casa.premio ?? '');
  const [i, setI] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const etapa = etapas[i];

  const marcadasAgora = marcadas ?? ideiasIniciais(escolhidos, dados.tarefas);
  const cabem = eu ? cabemTarefas(limite('tasks', ligados, plano), usado('tasks', eu, dados, hoje)) : 0;

  const fechar = () => {
    setI(0);
    setErro(null);
    aoFechar();
  };
  const voltar = () => (setErro(null), setI(n => outraEtapaDaCasa(n, -1, etapas.length)));
  const seguir = () => (setErro(null), setI(n => outraEtapaDaCasa(n, 1, etapas.length)));
  const tocarComodo = (id: string) => {
    setSel(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));
    setMarcadas(null); // as marcadas seguem os cômodos até a pessoa mexer nas tarefas
    setErro(null);
  };
  const tocarIdeia = (k: string) => setMarcadas(m => ((m ?? marcadasAgora).includes(k) ? (m ?? marcadasAgora).filter(x => x !== k) : [...(m ?? marcadasAgora), k]));

  const continuar = () => {
    if (etapa === 'comodos') {
      let lista = escolhidos;
      if (outro.trim()) {
        const c = comodoNovo(outro, todos, novoId());
        if (!c) return setErro('Já existe um cômodo com esse nome.');
        setTodos(t => [...t, c]);
        setSel(s => [...s, c.id]);
        lista = [...lista, c];
        setOutro('');
      }
      if (!lista.length) return setErro('Escolha pelo menos um cômodo.');
      return seguir();
    }
    if (etapa === 'tarefas') {
      if (marcadasAgora.length > cabem)
        return setErro(`No Grátis, cabem mais ${cabem} ${cabem === 1 ? 'tarefa' : 'tarefas'} por fazer. Desmarque algumas ou veja o Homya Plus.`);
      /* e até 3 que se repetem (Gus, 02/11) */
      const repetem = tarefasDaCasa(marcadasAgora, escolhidos, hoje, 'v', [eu ?? ''], eu ?? '').filter(c => c.recurrence_days).length;
      const cabemRotinas = eu ? cabemTarefas(limite('rotinas', ligados, plano), usado('rotinas', eu, dados, hoje)) : 0;
      if (repetem > cabemRotinas)
        return setErro(`No Grátis, cabem mais ${cabemRotinas} ${cabemRotinas === 1 ? 'tarefa que se repete' : 'tarefas que se repetem'}. Desmarque algumas ou veja o Homya Plus.`);
      return seguir();
    }
    if (etapa === 'quem' || etapa === 'premio') return seguir();
    salvar();
  };

  /* pronto: grava tudo de uma vez, com um Desfazer só */
  const salvar = async () => {
    if (!eu || !ctx) return;
    const volta: (() => void)[] = [];
    const mudouComodos = escolhidos.length !== atuais.length || escolhidos.some((c, k) => atuais[k]?.id !== c.id || atuais[k]?.n !== c.n);
    if (mudouComodos) volta.push(salvarComodos(escolhidos));
    const cols = tarefasDaCasa(marcadasAgora, escolhidos, hoje, varias ? quem : 'v', dados.membros.map(m => m.user_id), eu);
    const d = cols.length ? criarLinhas(cols) : null;
    if (d) volta.push(d);
    let msgPremio = '';
    if (jogo && premio.trim() !== (ctx.info.premio ?? '')) {
      const antes = { modoMeta: ctx.info.modoMeta, meta: ctx.info.metaFixa, premio: ctx.info.premio ?? '', modoPremio: ctx.info.modoPremio };
      const r = await salvarMeta({ ...antes, premio: premio.trim() });
      if (r.ok && r.desfazer) volta.push(r.desfazer);
      else if (r.ok) volta.push(() => void salvarMeta(antes));
      if (r.ok && /Proposta/.test(r.msg)) msgPremio = ' O prêmio foi para a votação da casa.';
    }
    fechar();
    aviso(`${cols.length ? `${cols.length} ${cols.length === 1 ? 'tarefa' : 'tarefas'} na casa.` : 'Casa montada.'}${msgPremio}`, {
      desfazer: volta.length ? () => [...volta].reverse().forEach(f => f()) : undefined,
    });
  };

  let pergunta = '';
  let sub = '';
  let corpo: React.ReactNode = null;
  if (etapa === 'comodos') {
    pergunta = 'Quais cômodos a casa tem?';
    sub = 'Cada tarefa fica no cômodo dela, e o cartão do cômodo mostra o que está em dia.';
    corpo = (
      <>
        <Fichas rotulo="Cômodos" opcoes={todos.map(c => [c.id, c.n] as [string, string])} valores={sel} aoTocar={tocarComodo} className="mb-6" />
        <Campo rotulo="Outro cômodo (se tiver)" value={outro} onChangeText={v => (setOutro(v), setErro(null))} placeholder="Ex.: Escritório" returnKeyType="done" />
      </>
    );
  } else if (etapa === 'tarefas') {
    pergunta = 'O que vocês fazem em cada um?';
    sub = 'As mais comuns já vêm marcadas, com a frequência de costume. Você muda o dia e a frequência depois, em Tarefas.';
    const grupos = escolhidos.map(c => ({ c, xs: ideiasDoComodo(c, escolhidos) })).filter(g => g.xs.length);
    corpo = grupos.length ? (
      grupos.map(g => (
        <Grupo key={g.c.id} rotulo={g.c.n}>
          {g.xs.map(x => {
            const k = chaveDaIdeia(x, g.c),
              ja = temIdeia(x, dados.tarefas, g.c.id),
              on = ja || marcadasAgora.includes(k);
            return (
              <Pressable
                key={k}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on, disabled: ja }}
                accessibilityLabel={`${x.titulo}, ${frequenciaDaIdeia(x.dias)}${ja ? ', já tem' : ''}`}
                disabled={ja}
                onPress={() => tocarIdeia(k)}
                className="min-h-toque flex-row items-center gap-3 px-4 py-2 active:bg-accent">
                <Icone icone={on ? Check : Circle} tamanho={20} cor={ja ? 'muted-foreground' : on ? 'primary' : 'muted-foreground'} />
                <View className="flex-1">
                  <Texto className={ja ? 'text-muted-foreground' : undefined}>{x.titulo}</Texto>
                  <Texto estilo="detalhe" tom="suave">
                    {ja ? 'já tem' : frequenciaDaIdeia(x.dias)}
                  </Texto>
                </View>
              </Pressable>
            );
          })}
        </Grupo>
      ))
    ) : (
      <Texto estilo="detalhe" tom="suave" className="mb-6 px-2">
        Para esses cômodos o Homya ainda não tem sugestões. Siga e crie as tarefas em Tarefas, com o +.
      </Texto>
    );
  } else if (etapa === 'quem') {
    pergunta = 'Quem faz as tarefas?';
    sub = 'No revezamento, a vez passa para a próxima pessoa a cada vez que a tarefa é feita. Dá para mudar em cada tarefa.';
    corpo = (
      <View className="mb-6">
        <Segmentado
          rotulo="Quem faz"
          opcoes={[
            ['r', 'Revezar'],
            ['q', 'Qualquer um'],
            ['v', 'Eu faço'],
          ]}
          valor={quem}
          aoMudar={setQuem}
        />
      </View>
    );
  } else if (etapa === 'premio') {
    pergunta = 'Qual o prêmio da semana?';
    sub = 'Cada tarefa feita dá pontos. Se a casa vencer o desafio da semana, sai o prêmio que vocês combinarem.';
    corpo = (
      <>
        <Fichas rotulo="Sugestões" opcoes={PREMIOS_SUGERIDOS.map(p => [p, p] as [string, string])} valor={premio} aoTocar={setPremio} className="mb-6" />
        <Campo rotulo="Prêmio" value={premio} onChangeText={setPremio} placeholder="Ex.: Pizza no sábado" returnKeyType="done" />
      </>
    );
  } else {
    pergunta = 'Sua casa está pronta';
    sub = 'Confira e salve. Tudo continua na Casa e em Tarefas, e cada coisa se muda tocando nela.';
    const n = marcadasAgora.length;
    corpo = (
      <>
        <Capa rotulo="Na casa" className="mb-6">
          <Texto estilo="numero" className="-mt-1 text-capa-texto">
            {n ? `${n} ${n === 1 ? 'tarefa' : 'tarefas'}` : 'Sem tarefas'}
          </Texto>
          <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
            {`Em ${escolhidos.length} ${escolhidos.length === 1 ? 'cômodo' : 'cômodos'}. As de toda semana se espalham pelos dias, a partir de hoje.`}
          </Texto>
        </Capa>
        <Grupo rotulo="O que vai entrar">
          <Linha icone={Home} titulo="Cômodos" valor={String(escolhidos.length)} />
          <Linha icone={ListChecks} titulo="Tarefas" valor={String(n)} />
          {varias ? <Linha icone={Users} titulo="Quem faz" valor={quem === 'r' ? 'Revezar' : quem === 'q' ? 'Qualquer um' : 'Eu faço'} /> : null}
          {jogo ? <Linha icone={Gift} titulo="Prêmio" valor={premio.trim() || 'sem prêmio'} /> : null}
        </Grupo>
      </>
    );
  }

  return (
    <Etapas
      aberta={aberta}
      i={i}
      n={etapas.length}
      pergunta={pergunta}
      sub={sub}
      botao={etapa === 'pronto' ? 'Salvar a casa' : 'Continuar'}
      aoContinuar={continuar}
      aoVoltar={voltar}
      aoFechar={fechar}
      aoPular={etapa === 'premio' ? () => (setPremio(ctx?.info.premio ?? ''), seguir()) : undefined}
      erro={erro}>
      {corpo}
    </Etapas>
  );
}
