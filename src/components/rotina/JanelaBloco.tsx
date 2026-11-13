/* Um bloco do dia (Gus, 12/11): o nome, a hora, quanto dura, as coisas para marcar e, se quiser, o que ele mostra do app (o treino
   com os exercícios, o estudo com as matérias, uma tarefa com os passos, o próximo passo de uma meta, a lista do mercado).
   A chave "Tarefas sem hora" faz o bloco receber as tarefas sem hora do dia. Acordar e Dormir não se excluem: são o começo e o fim do dia. */
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BellRing, Clock, Hourglass, Link2, ListOrdered, Plus, X } from 'lucide-react-native';

import { Botao, Campo, Escolha, Fichas, Grupo, Icone, Janela, LinhaChave, SetaQueGira, Texto, useAberta } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useMetas } from '@/dados/metas';
import { ehHabito } from '@/dados/regras/habitos/base';
import { planos } from '@/dados/regras/habitos/treino';
import { TIPOS } from '@/dados/regras/habitos/tipos';
import { OPCOES_DO_PLANO } from '@/dados/regras/rotinaLigas';
import { duracaoTexto, horaDoCampo, minDe, novoIdLocal, type Bloco, type Coisa, type Liga } from '@/dados/regras/rotina';
import { AVISOS, MINUTOS_DO_PASSO, minutosDoBloco } from '@/dados/regras/rotinaFoco';

const DURACOES = [0, 15, 30, 45, 60, 90, 120, 180, 240, 360, 480, 600, 720, 1440];
const ANTES = [15, 30, 45, 60, 90, 120];
const curta = (h: string | null | undefined) => {
  const m = minDe(h);
  return m == null ? '' : `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};
const chaveDaLiga = (l?: Liga | null) => (!l ? '' : l.k === 'mercado' ? 'mercado' : `${l.k[0]}:${l.id}`);

export function JanelaBloco({ bloco, aoFechar, aoSalvar, aoExcluir }: { bloco: Bloco | 'novo' | null; aoFechar: () => void; aoSalvar: (b: Bloco) => void; aoExcluir: (b: Bloco) => void }) {
  const { dados, eu } = useDados();
  const { metas } = useMetas();
  const lin = useAberta();
  const novo = bloco === 'novo';
  const b0: Bloco | null = bloco === 'novo' ? null : bloco;
  const [t, setT] = useState('');
  const [h, setH] = useState('');
  const [dur, setDur] = useState(0);
  const [antes, setAntes] = useState(45);
  const [itens, setItens] = useState<Coisa[]>([]);
  /* foco (TDAH): a deixa, a versão mínima, o aviso antes e a recompensa */
  const [deixa, setDeixa] = useState('');
  const [minimo, setMinimo] = useState('');
  const [avisa, setAvisa] = useState(0);
  const [premio, setPremio] = useState('');
  const [minDoItem, setMinDoItem] = useState<string | null>(null);
  const [mais, setMais] = useState(false);
  const [nova, setNova] = useState('');
  const [liga, setLiga] = useState('');
  const [plano, setPlano] = useState<NonNullable<Liga['plano']>>('seq');
  const [pid, setPid] = useState('');
  const [qd, setQd] = useState(false);
  const [erros, setErros] = useState<{ t?: string; h?: string }>({});
  useEffect(() => {
    if (!bloco) return;
    setT(b0?.t ?? '');
    setH(curta(b0?.h));
    setDur(b0?.dur ?? 0);
    setAntes(b0?.antes ?? 45);
    setItens(b0?.itens ?? []);
    setNova('');
    setLiga(chaveDaLiga(b0?.liga));
    setPlano(b0?.liga?.plano ?? 'seq');
    setPid(b0?.liga?.pid ?? '');
    setQd(!!b0?.qd);
    setDeixa(b0?.deixa ?? '');
    setMinimo(b0?.minimo ?? '');
    setAvisa(b0?.avisa ?? 0);
    setPremio(b0?.premio ?? '');
    setMinDoItem(null);
    setMais(false);
    setErros({});
    lin.fechar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bloco]);

  const papel = b0?.papel;
  const meusHabitos = dados.habitos.filter(g => ehHabito(g) && g.status === 'active' && g.created_by === eu);
  const minhasTarefas = eu ? dados.tarefas.filter(x => x.status === 'open' && (!x.assigned_to || x.assigned_to === eu)).slice(0, 40) : [];
  const opcoesLiga: [string, string][] = [
    ['', 'Nada'],
    ...meusHabitos.map(g => [`h:${g.id}`, (TIPOS[g.kind]?.l ?? 'Hábito') === g.title ? g.title : `${TIPOS[g.kind]?.l ?? 'Hábito'}: ${g.title}`] as [string, string]),
    ...metas.filter(m => m.created_by === eu || !m.private).map(m => [`m:${m.id}`, `Meta: ${m.title}`] as [string, string]),
    ['mercado', 'Lista do mercado'],
    ...minhasTarefas.map(x => [`t:${x.id}`, `Tarefa: ${x.title}`] as [string, string]),
  ];
  const nomeDaLiga = opcoesLiga.find(o => o[0] === liga)?.[1] ?? 'Nada';
  const gLigado = liga.startsWith('h:') ? meusHabitos.find(g => g.id === liga.slice(2)) : null;
  const ps = gLigado?.kind === 'gym' ? planos(gLigado) : [];

  /* o que "Mais opções" já tem, em palavras: "Aviso, recompensa" ou "Nenhuma" */
  const resumoMais = [deixa.trim() && 'Começo', avisa && 'Aviso', minimo.trim() && 'Mínimo', premio.trim() && 'Recompensa'].filter(Boolean).join(', ') || 'Nenhuma';

  const addItem = () => {
    const x = nova.trim().slice(0, 60);
    if (!x) return;
    setItens(L => [...L, { id: novoIdLocal(), t: x }].slice(0, 20));
    setNova('');
  };

  const salvar = () => {
    const es: typeof erros = {};
    const nome = t.trim().slice(0, 40);
    if (!nome) es.t = 'Dê um nome ao bloco, como Jantar ou Estudo.';
    const hora = papel === 'antes' ? null : horaDoCampo(h);
    if (papel !== 'antes' && !hora) es.h = 'Escreva a hora, como 7 ou 19:30.';
    setErros(es);
    if (Object.keys(es).length) return;
    const l: Liga | null = !liga
      ? null
      : liga === 'mercado'
        ? { k: 'mercado' }
        : { k: liga[0] === 'h' ? 'habito' : liga[0] === 'm' ? 'meta' : 'tarefa', id: liga.slice(2), ...(ps.length ? { plano, ...(plano === 'fixo' ? { pid: pid || ps[0].id } : {}) } : {}) };
    const extra = nova.trim() ? [{ id: novoIdLocal(), t: nova.trim().slice(0, 60) }] : [];
    const b: Bloco = {
      ...(b0 ?? { id: novoIdLocal() }),
      t: nome,
      ...(papel === 'antes' ? { antes, h: null } : { h: hora }),
      dur: papel === 'acordar' || papel === 'dormir' ? null : dur || null,
      itens: [...itens, ...extra],
      liga: l,
      qd: !papel && qd ? true : undefined,
      deixa: deixa.trim().slice(0, 60) || undefined,
      minimo: minimo.trim().slice(0, 60) || undefined,
      avisa: avisa || undefined,
      premio: premio.trim().slice(0, 60) || undefined,
    };
    aoSalvar(b);
    aoFechar();
  };

  return (
    <Janela aberta={!!bloco} titulo={novo ? 'Novo no dia' : (b0?.t ?? '')} aoFechar={aoFechar} aoSalvar={novo ? undefined : salvar}>
      <Campo rotulo="Nome" value={t} onChangeText={v => (setT(v), setErros(e => ({ ...e, t: undefined })))} erro={erros.t} placeholder="Jantar, Estudo, Ir para o trabalho" maxLength={40} />
      {papel !== 'antes' ? <Campo rotulo="Hora" mascara="hora" value={h} onChangeText={v => (setH(v), setErros(e => ({ ...e, h: undefined })))} erro={erros.h} /> : null}
      <Grupo>
        {papel === 'antes' ? (
          <Escolha
            titulo="Começa"
            icone={Clock}
            opcoes={ANTES.map(m => [m, `${duracaoTexto(m)} antes de dormir`] as [number, string])}
            valor={antes}
            aoEscolher={v => (setAntes(v), lin.fechar())}
            aberta={lin.aberta === 'antes'}
            aoAbrir={() => lin.abrir('antes')}
          />
        ) : null}
        {papel !== 'acordar' && papel !== 'dormir' ? (
          <Escolha
            titulo="Quanto dura"
            icone={Hourglass}
            opcoes={DURACOES.map(m => [m, m ? duracaoTexto(m) : 'Até o próximo'] as [number, string])}
            valor={dur}
            aoEscolher={v => (setDur(v), lin.fechar())}
            aberta={lin.aberta === 'dur'}
            aoAbrir={() => lin.abrir('dur')}
          />
        ) : null}
        {papel !== 'acordar' && papel !== 'dormir' ? (
          <Escolha
            titulo="Mostrar do app"
            icone={Link2}
            opcoes={opcoesLiga}
            valor={liga}
            mostra={nomeDaLiga}
            aoEscolher={v => (setLiga(v), lin.fechar())}
            aberta={lin.aberta === 'liga'}
            aoAbrir={() => lin.abrir('liga')}
          />
        ) : null}
        {ps.length ? (
          <Escolha
            titulo="Qual treino"
            icone={ListOrdered}
            opcoes={OPCOES_DO_PLANO}
            valor={plano}
            aoEscolher={v => (setPlano(v), lin.fechar())}
            aberta={lin.aberta === 'plano'}
            aoAbrir={() => lin.abrir('plano')}
          />
        ) : null}
        {ps.length && plano === 'fixo' ? (
          <Escolha
            titulo="Sempre o"
            opcoes={ps.map(p => [p.id, p.n] as [string, string])}
            valor={pid || ps[0].id}
            aoEscolher={v => (setPid(v), lin.fechar())}
            aberta={lin.aberta === 'pid'}
            aoAbrir={() => lin.abrir('pid')}
          />
        ) : null}
        {!papel ? <LinhaChave titulo="Tarefas sem hora vêm para cá" ligado={qd} aoMudar={setQd} /> : null}
      </Grupo>
      {ps.length && plano === 'seq' ? (
        <Texto estilo="detalhe" tom="suave" className="-mt-2 mb-4 px-1">
          A cada dia deste tipo, o próximo treino: {ps.map(p => p.n).join(', ')}.
        </Texto>
      ) : null}

      {papel !== 'acordar' && papel !== 'dormir' ? (
        <>
          <Texto estilo="rotulo" tom="suave" className="mb-2 px-1">
            Coisas para marcar
          </Texto>
          {itens.length ? (
            <View className="mb-3 overflow-hidden rounded-[20px] bg-card">
              {itens.map((x, k) => (
                <View key={x.id}>
                  {k ? <View className="ml-4 h-px bg-border" /> : null}
                  <View className="min-h-toque flex-row items-center pl-4">
                    <Texto className="flex-1" numberOfLines={2}>
                      {x.t}
                    </Texto>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Quanto tempo leva ${x.t}: ${x.min ? duracaoTexto(x.min) : 'sem tempo'}`}
                      onPress={() => setMinDoItem(m => (m === x.id ? null : x.id))}
                      className="min-h-toque justify-center px-2">
                      <Texto estilo="detalhe" tom={minDoItem === x.id ? 'destaque' : 'suave'}>
                        {x.min ? duracaoTexto(x.min) : 'tempo'}
                      </Texto>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Tirar ${x.t}`} onPress={() => setItens(L => L.filter(y => y.id !== x.id))} className="h-11 w-11 items-center justify-center">
                      <Icone icone={X} cor="muted-foreground" tamanho={18} />
                    </Pressable>
                  </View>
                  {minDoItem === x.id ? (
                    <View className="pb-3">
                      <Fichas
                        rotulo={`Quanto tempo leva ${x.t}`}
                        opcoes={MINUTOS_DO_PASSO}
                        valor={x.min ?? 0}
                        sobreCartao
                        aoTocar={v => (setItens(L => L.map(y => (y.id === x.id ? { ...y, min: v || undefined } : y))), setMinDoItem(null))}
                      />
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}
          {itens.length >= 2 ? (
            <Texto estilo="detalhe" tom="suave" className="-mt-1 mb-3 px-1">
              {minutosDoBloco({ id: '', t: '', itens }) ? `Ao todo, uns ${duracaoTexto(minutosDoBloco({ id: '', t: '', itens }))}. ` : ''}No Hoje, o bloco se faz um passo por vez.
            </Texto>
          ) : null}
          <View className="flex-row items-start gap-2">
            <View className="flex-1">
              <Campo rotulo="Nova coisa" value={nova} onChangeText={setNova} placeholder="Tomar o remédio" maxLength={60} onSubmitEditing={addItem} returnKeyType="done" />
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Adicionar" onPress={addItem} className="mt-7 h-11 w-11 items-center justify-center rounded-full bg-secondary">
              <Icone icone={Plus} cor="secondary-foreground" tamanho={20} />
            </Pressable>
          </View>
        </>
      ) : null}

 {papel !== 'acordar' && papel !== 'dormir' ? (
        /* o que nem todo mundo usa (a deixa, o aviso, o mínimo e a recompensa) fica recolhido numa linha, com o que já está escolhido à direita */
        <>
          <Grupo className="mt-2">
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: mais }}
              accessibilityLabel={`Mais opções, ${resumoMais}`}
              onPress={() => setMais(m => !m)}
              className="min-h-toque flex-row items-center gap-3 px-4 py-3 active:bg-accent">
              <Texto className="flex-1">Mais opções</Texto>
              <Texto estilo="detalhe" tom="suave" numberOfLines={1} className="max-w-[55%] shrink text-right">
                {resumoMais}
              </Texto>
              <SetaQueGira aberta={mais} baixo />
            </Pressable>
          </Grupo>
          {mais ? (
            <>
              <Campo rotulo="Começa depois de" value={deixa} onChangeText={setDeixa} placeholder="Depois de chegar do plantão" maxLength={60} />
              <Grupo>
                <Escolha
                  titulo="Avisar antes"
                  icone={BellRing}
                  opcoes={AVISOS}
                  valor={avisa}
                  aoEscolher={v => (setAvisa(v), lin.fechar())}
                  aberta={lin.aberta === 'avisa'}
                  aoAbrir={() => lin.abrir('avisa')}
                />
              </Grupo>
              <Campo rotulo="No dia difícil, só" value={minimo} onChangeText={setMinimo} placeholder="Tomar o remédio" maxLength={60} />
              <Campo rotulo="Recompensa no fim" value={premio} onChangeText={setPremio} placeholder="20 min de jogo" maxLength={60} />
            </>
          ) : null}
        </>
      ) : null}

      <View className="mt-2">
        {novo ? <Botao titulo="Adicionar ao dia" onPress={salvar} /> : null}
        {b0 && papel !== 'acordar' && papel !== 'dormir' ? (
          <Botao
            titulo="Excluir do dia"
            tipo="perigo"
            onPress={() => {
              aoExcluir(b0);
              aoFechar();
            }}
          />
        ) : null}
      </View>
    </Janela>
  );
}
