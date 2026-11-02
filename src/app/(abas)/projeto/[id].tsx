/* A página do projeto (Gus 25/10, "Páginas dedicadas": Todoist, TickTick, Notion): a capa com as etapas feitas e o prazo; Etapas
   (prazo e quem faz, a nova no fim, as feitas recolhidas), Quadro (A fazer · Fazendo · Feito), Notas e Atividade (o que foi feito e
   por quem; o ritmo e a previsão no Plus). Mora em Tarefas; Editar abre a janela do nome, do prazo e das ações raras. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ClipboardList, Trash2, Undo2 } from 'lucide-react-native';

import { NovaEtapa } from '@/components/tarefas/Projetos';
import { JanelaEtapa } from '@/components/tarefas/Etapa';
import { LinhaPlus, PreviaPlus, useTravas } from '@/components/eu/Plus';
import { Barra, Botao, Campo, Capa, Escolha, Grupo, Janela, Linha, LinhaItem, Segmentado, SetaQueGira, Texto, Vazio, abrindo, useAberta, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { FazParteDe } from '@/components/metas/FazParteDe';
import { useDados } from '@/dados/dados';
import { novoId } from '@/dados/fila';
import { useHabitos } from '@/dados/habitos';
import type { Habito } from '@/dados/regras/habitos/base';
import { atividadeDoProjeto, diaDoPrazo, PRAZOS, progressoDoProjeto, quadroDoProjeto, ritmoDoProjeto, textoDoPrazo, trocarEtapa, type Etapa } from '@/dados/regras/projetos';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { saiuDasMetas } from '@/dados/regras/metas';
import { curto, hojeStr } from '@/lib/datas';
import { porItem } from '@/lib/porItem';

type Secao = 'etapas' | 'quadro' | 'notas' | 'atividade';

function PaginaProjeto() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { dados } = useDados();
  const [sec, setSec] = useState<Secao>('etapas');
  const [editar, setEditar] = useState(false);
  const g = dados.habitos.find(x => x.id === id && x.kind === 'steps');
  const voltar: [string, '/tarefas'] = ['Tarefas', '/tarefas'];
  if (!g)
    return (
      <Tela titulo="Projeto" voltar={voltar} aba="index">
        <Grupo>
          <Vazio icone={ClipboardList} titulo="Não existe mais" texto="Este projeto foi excluído." />
        </Grupo>
      </Tela>
    );
  return (
    <Tela
      titulo={g.title}
      voltar={voltar}
      aba="index"
      direita={
        <Pressable accessibilityRole="button" onPress={() => setEditar(true)} className="min-h-toque justify-center px-2">
          <Texto estilo="botao" tom="destaque">
            Editar
          </Texto>
        </Pressable>
      }>
      <CapaDoProjeto g={g} />
      <FazParteDe id={g.id} />
      <View className="mb-5">
        <Segmentado
          rotulo="Seções do projeto"
          opcoes={[
            ['etapas', 'Etapas'],
            ['quadro', 'Quadro'],
            ['notas', 'Notas'],
            ['atividade', 'Atividade'],
          ]}
          valor={sec}
          aoMudar={setSec}
        />
      </View>
      {sec === 'etapas' ? <Etapas g={g} /> : sec === 'quadro' ? <Quadro g={g} /> : sec === 'notas' ? <Notas g={g} /> : <Atividade g={g} />}
      <JanelaEditar g={g} aberta={editar} aoFechar={() => setEditar(false)} />
    </Tela>
  );
}

function CapaDoProjeto({ g }: { g: Habito }) {
  const { dados } = useDados();
  const P = progressoDoProjeto(g, dados.entradas, dados.conclusoes);
  const prazo = textoDoPrazo(g.due, hojeStr());
  return (
    <Capa className="mb-5">
      <Texto estilo="rotulo" className="text-capa-texto opacity-75">
        {g.status === 'done' ? 'Concluído' : 'Etapas feitas'}
      </Texto>
      <Texto estilo="tituloGrande" className="mt-2 text-capa-texto">
        {`${P.feitas} de ${P.total}`}
      </Texto>
      <View className="mt-3">
        <Barra pct={P.pct} rotulo={`${g.title}: ${P.texto}`} cor={P.total && P.feitas >= P.total ? 'success' : 'grafico-1'} />
      </View>
      {prazo ? (
        <Texto estilo="detalhe" className="mt-2 text-capa-texto opacity-80">
          {`Prazo: ${prazo}`}
        </Texto>
      ) : null}
    </Capa>
  );
}

/* quem faz a etapa e o prazo, as duas informações da linha */
function useDetalhe() {
  const { dados, eu } = useDados();
  const hoje = hojeStr();
  /* o prazo vencido vem primeiro, para a cor de atrasado ficar nele; o "fazendo" do Quadro antes de quem faz */
  return (x: Etapa, fazendo = false) => {
    const quem = x.u ? (x.u === eu ? 'você' : (dados.membros.find(m => m.user_id === x.u)?.display_name.split(' ')[0] ?? '')) : '';
    const prazo = textoDoPrazo(x.d, hoje);
    const late = !!x.d && x.d < hoje;
    return [late ? prazo : '', fazendo && x.s === 'doing' ? 'fazendo' : '', quem, late ? '' : prazo].filter(Boolean).slice(0, 2);
  };
}

function Etapas({ g }: { g: Habito }) {
  const { dados, eu } = useDados();
  const { registrar, apagarRegistro, salvar } = useHabitos();
  const aviso = useAviso();
  const detalhe = useDetalhe();
  const [verFeitas, setVerFeitas] = useState(false);
  const [etapa, setEtapa] = useState<Etapa | null>(null);
  const P = progressoDoProjeto(g, dados.entradas, dados.conclusoes);
  const aberto = g.status === 'active';
  const dono = g.created_by === eu;
  const Q = quadroDoProjeto(P);
  const abertas = [...Q.fazendo, ...Q.fazer].sort((a, b) => P.etapas.indexOf(a) - P.etapas.indexOf(b));
  const nome = (uid: string | null) => (uid === eu ? 'você' : (dados.membros.find(m => m.user_id === uid)?.display_name.split(' ')[0] ?? ''));
  return (
    <>
      <Grupo>
        {abertas.map(({ x }) => (
          <LinhaItem
            key={x.id}
            titulo={x.t}
            detalhe={detalhe(x, true)}
            estado={x.d && x.d < hojeStr() ? 'atrasado' : 'normal'}
            rotuloConcluir={`Marcar ${x.t}`}
            aoConcluir={aberto ? () => aviso(`Etapa feita: ${x.t}`, { desfazer: registrar(g, 1, { note: x.id }).desfazer }) : undefined}
            aoTocar={dono && aberto ? () => setEtapa(x) : undefined}
          />
        ))}
        {aberto && dono && P.total < 30 ? (
          <NovaEtapa
            rotulo="Nova etapa"
            dica="Adicionar etapa"
            aoPor={t => {
              const steps: Etapa[] = [...((g.steps as Etapa[]) ?? []), { id: novoId().slice(0, 8), t }];
              aviso(`Etapa adicionada: ${t}`, { desfazer: salvar(g, { steps }) });
            }}
          />
        ) : null}
      </Grupo>
      {Q.feito.length ? (
        <Grupo>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: verFeitas }} onPress={() => setVerFeitas(v => !v)} className="min-h-toque flex-row items-center gap-3 px-4 py-3">
            <Texto className="flex-1">{`${Q.feito.length} ${Q.feito.length === 1 ? 'feita' : 'feitas'}`}</Texto>
            <SetaQueGira aberta={verFeitas} />
          </Pressable>
          {verFeitas
            ? abrindo(
                Q.feito.map(({ x, st }) => (
                  <LinhaItem
                    key={x.id}
                    titulo={x.t}
                    feito
                    detalhe={[`${nome(st!.uid)}${st!.dia ? ` · ${curto(st!.dia)}` : ''}`]}
                    rotuloConcluir={`Desmarcar ${x.t}`}
                    aoDesmarcar={aberto && st?.entrada && (st.entrada.user_id === eu || dono) ? () => aviso(`Etapa desmarcada: ${x.t}`, { desfazer: apagarRegistro(st.entrada!) }) : undefined}
                  />
                )),
              )
            : null}
        </Grupo>
      ) : null}
      <JanelaEtapa g={g} x={etapa} aoFechar={() => setEtapa(null)} />
    </>
  );
}

/* o Quadro, em três grupos (no celular as colunas cortariam o nome): o botão de cada linha leva para a próxima coluna */
function Quadro({ g }: { g: Habito }) {
  const { dados, eu } = useDados();
  const { registrar, apagarRegistro, salvar } = useHabitos();
  const aviso = useAviso();
  const detalhe = useDetalhe();
  const P = progressoDoProjeto(g, dados.entradas, dados.conclusoes);
  const Q = quadroDoProjeto(P);
  const pode = g.status === 'active';
  const mover = (x: Etapa, s: 'doing' | null, txt: string) => aviso(txt, { desfazer: salvar(g, { steps: trocarEtapa((g.steps as Etapa[]) ?? [], x.id, { s }) }) });
  const coluna = (rotulo: string, xs: typeof Q.fazer, acao: (e: (typeof Q.fazer)[number]) => [string, () => void] | null) => (
    <Grupo rotulo={`${rotulo} · ${xs.length}`}>
      {xs.length ? (
        xs.map(e => {
          const a = pode ? acao(e) : null;
          return (
            <View key={e.x.id} className="min-h-toque flex-row items-center gap-2 pl-4 pr-2">
              <View className="flex-1 py-2">
                <Texto>{e.x.t}</Texto>
                {detalhe(e.x).length ? (
                  <Texto estilo="detalhe" tom="suave">
                    {detalhe(e.x).join(' · ')}
                  </Texto>
                ) : null}
              </View>
              {a ? <Botao titulo={a[0]} pequeno tipo="contorno" onPress={a[1]} /> : null}
            </View>
          );
        })
      ) : (
        <Texto tom="suave" className="px-4 py-3">
          Nada aqui.
        </Texto>
      )}
    </Grupo>
  );
  return (
    <>
      {coluna('A fazer', Q.fazer, e => ['Começar', () => mover(e.x, 'doing', `Fazendo: ${e.x.t}`)])}
      {coluna('Fazendo', Q.fazendo, e => ['Feito', () => aviso(`Etapa feita: ${e.x.t}`, { desfazer: registrar(g, 1, { note: e.x.id }).desfazer })])}
      {coluna('Feito', Q.feito, e => (e.st?.entrada && (e.st.entrada.user_id === eu || g.created_by === eu) ? ['Voltar', () => aviso(`Voltou: ${e.x.t}`, { desfazer: apagarRegistro(e.st!.entrada!) })] : null))}
    </>
  );
}

/* as notas do projeto (medidas, orçamentos, telefones): grava ao sair do campo */
function Notas({ g }: { g: Habito }) {
  const { eu } = useDados();
  const { salvar } = useHabitos();
  const aviso = useAviso();
  const antes = String(g.cfg?.nota ?? '');
  const [txt, setTxt] = useState(antes);
  const dono = g.created_by === eu;
  return (
    <>
      <Campo
        rotulo="Notas do projeto"
        value={txt}
        onChangeText={setTxt}
        onBlur={() => txt !== antes && aviso('Notas salvas', { desfazer: salvar(g, { cfg: { ...(g.cfg || {}), nota: txt.trim() || undefined } }) })}
        placeholder="Medidas, orçamentos, telefone do pedreiro…"
        multiline
        maxLength={2000}
        editable={dono}
        className="min-h-[160px] rounded-lg"
        textAlignVertical="top"
      />
      <Texto estilo="detalhe" tom="suave" className="mt-2 px-2">
        {dono ? 'Fica salvo ao sair do campo. Quem vê o projeto vê as notas.' : 'Só quem criou o projeto muda as notas.'}
      </Texto>
    </>
  );
}

/* a Atividade: cada etapa feita, com quem e quando (o mês atual no Grátis); o ritmo e a previsão no Plus */
function Atividade({ g }: { g: Habito }) {
  const { dados, eu } = useDados();
  const { histDesde } = useTravas();
  const P = progressoDoProjeto(g, dados.entradas, dados.conclusoes);
  const A = atividadeDoProjeto(P, histDesde);
  const R = ritmoDoProjeto(P, hojeStr());
  const nome = (uid: string | null) => (uid === eu ? 'Você' : (dados.membros.find(m => m.user_id === uid)?.display_name.split(' ')[0] ?? 'Alguém'));
  return (
    <>
      <Grupo rotulo="Feito">
        {A.lista.length ? (
          A.lista.map(({ x, st }) => <Linha key={x.id} titulo={x.t} valor={`${nome(st!.uid)}, ${curto(st!.dia)}`} />)
        ) : (
          <Texto tom="suave" className="px-4 py-3">
            Nenhuma etapa feita ainda.
          </Texto>
        )}
      </Grupo>
      {A.antes ? <LinhaPlus titulo={`Mais ${A.antes} dos meses anteriores`} motivo={FRASE_HISTORICO} /> : null}
      <PreviaPlus titulo="Ritmo e previsão de fim" motivo="O ritmo das etapas e quando o projeto deve terminar são do Homya Plus.">
        <Grupo rotulo="Ritmo">
          <Linha titulo="Etapas por semana" valor={R.porSemana ? String(Math.round(R.porSemana * 10) / 10).replace('.', ',') : '0'} />
          <Linha titulo="Deve terminar" valor={!R.faltam ? 'tudo feito' : R.fim ? `por volta de ${curto(R.fim)}` : 'faça uma etapa para prever'} />
        </Grupo>
      </PreviaPlus>
    </>
  );
}

/* Editar: o nome, o prazo do projeto e, no fim, as ações raras (concluir, reabrir, excluir) */
function JanelaEditar({ g, aberta, aoFechar }: { g: Habito; aberta: boolean; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Editar projeto" aoFechar={aoFechar}>
      {aberta ? <Editar key={g.id} g={g} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function Editar({ g, aoFechar }: { g: Habito; aoFechar: () => void }) {
  const router = useRouter();
  const { dados, eu } = useDados();
  const { salvar, conquistar, reabrir, excluir } = useHabitos();
  const aviso = useAviso();
  const { aberta, abrir, fechar } = useAberta();
  const [nome, setNome] = useState(g.title);
  const [erro, setErro] = useState<string | null>(null);
  const hoje = hojeStr();
  const dono = g.created_by === eu;
  const gravar = () => {
    const t = nome.trim();
    if (!t) return setErro('Escreva o nome do projeto, como “Reformar o banheiro”.');
    if (t !== g.title) aviso('Projeto salvo', { desfazer: salvar(g, { title: t.slice(0, 60) }) });
    aoFechar();
  };
  if (!dono)
    return (
      <Texto tom="suave" className="px-2">
        Só quem criou o projeto muda o nome, o prazo e as etapas.
      </Texto>
    );
  return (
    <>
      <Campo rotulo="Nome" value={nome} onChangeText={v => (setNome(v), setErro(null))} maxLength={60} erro={erro} />
      <View className="h-4" />
      <Grupo>
        <Escolha<number>
          titulo="Prazo"
          opcoes={[[-1, 'Sem prazo'], ...PRAZOS]}
          valor={null}
          mostra={g.due ? curto(g.due) : 'Sem prazo'}
          aoEscolher={n => (salvar(g, { due: n < 0 ? null : diaDoPrazo(n, hoje) }), fechar())}
          aberta={aberta === 'prazo'}
          aoAbrir={() => abrir('prazo')}
        />
      </Grupo>
      <Botao titulo="Salvar" onPress={gravar} />
      <View className="mt-6 gap-3">
        {g.status === 'active' ? (
          <Botao titulo="Concluir projeto" icone={Check} tipo="contorno" onPress={() => (aoFechar(), aviso(`Projeto concluído: ${g.title}`, { desfazer: conquistar(g) }))} />
        ) : (
          <Botao titulo="Reabrir projeto" icone={Undo2} tipo="contorno" onPress={() => (aoFechar(), aviso(`Projeto reaberto: ${g.title}`, { desfazer: reabrir(g) }))} />
        )}
        <Botao
          titulo="Excluir projeto"
          tipo="perigo"
          icone={Trash2}
          onPress={() => {
            const { desfazer } = excluir(g);
            aoFechar();
            aviso(`Projeto excluído: ${g.title}${saiuDasMetas(g.id, dados.habitos)}`, { desfazer });
            router.back(); // volta para onde a pessoa veio (Tarefas), com o Desfazer à vista
          }}
        />
      </View>
    </>
  );
}

export default porItem(PaginaProjeto, 'id');
