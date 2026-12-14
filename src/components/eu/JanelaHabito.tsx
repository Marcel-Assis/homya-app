/* A janela do hábito (objDetailHtml e o objSheet do PWA). Aberta num hábito: quanto já foi no período, o toque do dia
   (Registrar), o desempenho, os últimos registros (com Desfazer) e, no fim, Editar, Pausar, Conquistado e Excluir.
   Nova: primeiro o tipo (os prontos do Homya e os do seu jeito), depois o formulário. As páginas abrem dentro da janela. */
import { BotaoLevarParaCasa } from '@/components/casa/LevarParaCasa';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { CircleCheck, CirclePause, CirclePlay, Pencil, Target, Trash2, Trophy, Undo2 } from 'lucide-react-native';

import { Barra, Botao, BotaoPilula, Campo, EscolhaExcluir, FioDoAlto, GradeLadrilhos, Grupo, Icone, Janela, Ladrilho, Linha, Texto, Vazio, useAviso } from '@/components/ui';
import { CalendarioHabito } from '@/components/eu/Calendario';
import { useDados } from '@/dados/dados';
import { usePerfil } from '@/dados/perfil';
import { useHabitos } from '@/dados/habitos';
import { dono, GPER, GPLU, pausaAte, pausadoAgora, podeMarcar, sequencia, type Ctx, type Habito } from '@/dados/regras/habitos';
import { tarefasDoHabito } from '@/dados/regras/habitos/base';
import { perfDe, progresso } from '@/dados/regras/habitos/progresso';
import { MAIS_COMUNS, OUTROS_TIPOS, TIPOS, tipoDoTexto } from '@/dados/regras/habitos/tipos';
import { iconeDo } from './IconeHabito';
import type { FormHabito as Form } from '@/dados/regras/habitos/form';
import { horasTexto } from '@/dados/regras/habitos/jejum';
import { curto, semEmojis } from '@/lib/datas';
import { LinhaPlus } from './Plus';
import { Desempenho } from './Desempenho';
import { JanelaPlanos } from './Planos';
import { FRASE_HABITOS } from './Plus';
import { FormHabito } from './FormHabito';
import { Registrar } from './Registrar';
import { FRASE_HISTORICO } from '@/dados/regras/planos';

/* treino: o id do treino que abre já escolhido (o "Registrar treino" da tarefa "Treino de superiores", em qualquer dia) */
export type AlvoHabito = { id: string; treino?: string } | { novo: true; kind?: string; inicial?: Partial<Form> } | null;
type Pagina = { p: 'ver' } | { p: 'editar' } | { p: 'pausar' } | { p: 'tipo' } | { p: 'form'; kind: string; titulo?: string };

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const diaDaSemana = (d: string) => `${SEMANA[new Date(d + 'T12:00:00').getDay()]}, ${curto(d)}`;
const Maiuscula = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export function JanelaHabito({
  alvo,
  aoFechar,
  aoRespirar,
  aoLutar,
  inicio,
  aoCriado,
}: {
  alvo: AlvoHabito;
  aoFechar: () => void;
  aoRespirar?: (g: Habito) => void;
  aoLutar?: (g: Habito) => void;
  /* aberta da página do hábito: já no Editar ou no Pausar, e fecha ao terminar */
  inicio?: 'editar' | 'pausar';
  /* o hábito novo abre na página dele (a janela fecha) */
  aoCriado?: (id: string) => void;
}) {
  const { ctx } = useHabitos();
  const { cheio } = usePerfil();
  const [pag, setPag0] = useState<Pagina | null>(null);
  const [criado, setCriado] = useState<string | null>(null);
  const id = alvo && 'id' in alvo ? alvo.id : criado;
  const g = id && ctx ? ctx.habitos.find(x => x.id === id) : null;
  const novo = !!alvo && !id;
  /* a página aberta: a escolhida, ou a primeira (o tipo, no novo sem tipo) */
  const P: Pagina = pag ?? (novo ? (alvo && 'kind' in alvo && alvo.kind ? { p: 'form', kind: alvo.kind } : { p: 'tipo' }) : { p: inicio ?? 'ver' });
  const fechar = (): void => void (setPag0(null), setCriado(null), aoFechar());
  const setPag = (x: Pagina | null): void => (inicio && x?.p === 'ver' && !novo ? fechar() : setPag0(x));
  const titulo = novo
    ? P.p === 'form'
      ? P.titulo || (TIPOS[P.kind]?.pronto ? TIPOS[P.kind].l : 'Novo hábito')
      : 'Novo hábito'
    : !g
      ? ''
      : P.p === 'editar'
        ? 'Editar'
        : P.p === 'pausar'
          ? 'Pausar'
          : g.title;
  const voltar = novo
    ? P.p === 'form' && !(alvo && 'kind' in alvo && alvo.kind)
      ? () => setPag({ p: 'tipo' })
      : undefined
    : P.p !== 'ver' && !inicio
      ? () => setPag({ p: 'ver' })
      : undefined;
  /* no limite do plano, o novo abre o Homya Plus no lugar (o + e a Busca chegam aqui sem passar pelo Eu) */
  if (novo && !criado && cheio('goals')) return <JanelaPlanos aberta motivo={FRASE_HABITOS} aoFechar={fechar} />;
  return (
    <Janela aberta={!!alvo} titulo={titulo} aoFechar={fechar} aoVoltar={voltar}>
      {novo ? (
        P.p === 'form' ? (
          <FormHabito
            key={`n${P.kind}`}
            g={null}
            kind={P.kind}
            inicial={P.titulo ? { ...(alvo && 'inicial' in alvo ? alvo.inicial : {}), title: P.titulo } : alvo && 'inicial' in alvo ? alvo.inicial : undefined}
            aoFim={x => (x ? (aoCriado ? (fechar(), aoCriado(x)) : (setCriado(x), setPag({ p: 'ver' }))) : fechar())}
          />
        ) : (
          <EscolherTipo aoEscolher={(kind, titulo) => setPag({ p: 'form', kind, titulo })} />
        )
      ) : g && ctx ? (
        P.p === 'editar' ? (
          <FormHabito key={`e${g.id}`} g={g} kind={g.kind} aoFim={x => (x === null ? fechar() : setPag({ p: 'ver' }))} />
        ) : P.p === 'pausar' ? (
          <Pausar g={g} aoFim={() => setPag({ p: 'ver' })} />
        ) : (
          <VerHabito
            g={g}
            c={ctx}
            aoEditar={() => setPag({ p: 'editar' })}
            aoPausar={() => setPag({ p: 'pausar' })}
            aoFechar={fechar}
            aoRespirar={aoRespirar ? () => aoRespirar(g) : undefined}
            aoLutar={aoLutar ? () => aoLutar(g) : undefined}
            treino={alvo && 'treino' in alvo ? alvo.treino : undefined}
          />
        )
      ) : alvo ? (
        <Vazio icone={Target} titulo="Não existe mais" texto="Feche a janela: este hábito foi excluído." />
      ) : null}
    </Janela>
  );
}

/* o tipo (Gus 14/12/2026, DEC-M-201): os 8 mais comuns em quadrados, iguais aos do +, os outros numa fileira de pílulas, e no alto um
   campo: o que se escreve acende o quadrado do tipo ("beber água") ou vira um hábito simples com esse nome ("alongar") */
const Maiusc = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t);
function EscolherTipo({ aoEscolher }: { aoEscolher: (k: string, titulo?: string) => void }) {
  const [texto, setTexto] = useState('');
  const t = texto.trim().replace(/\s+/g, ' ');
  const tipo = tipoDoTexto(t);
  /* o nome escrito vale para o hábito simples e para o Parar de ("Parar de fumar"); nos outros prontos fica o nome do tipo */
  const seguir = () => (t ? aoEscolher(tipo ?? 'habit', !tipo || tipo === 'quit' ? Maiusc(t).slice(0, 60) : undefined) : undefined);
  return (
    <View>
      <Campo
        rotulo="O que você quer fazer?"
        value={texto}
        onChangeText={setTexto}
        placeholder="Ex.: alongar"
        maxLength={60}
        returnKeyType="go"
        onSubmitEditing={seguir}
        dica={t ? (tipo ? `Abre ${MAIS_COMUNS.find(x => x[0] === tipo)?.[1] ?? TIPOS[tipo].l}.` : `Vira um hábito simples: ${Maiusc(t)}.`) : 'Escreveu algo que não está aqui? Vira um hábito simples.'}
      />
      {t ? (
        <View className="mb-5 flex-row">
          <BotaoPilula principal titulo="Continuar" rotulo={`Continuar com ${t}`} aoTocar={seguir} />
        </View>
      ) : null}
      <GradeLadrilhos>
        {MAIS_COMUNS.map(([k, titulo, exemplo]) => (
          <Ladrilho key={k} icone={iconeDo(k)} titulo={titulo} exemplo={exemplo} aceso={tipo === k} rotulo={`${titulo}: ${exemplo}`} aoTocar={() => aoEscolher(k)} />
        ))}
      </GradeLadrilhos>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 8 }} keyboardShouldPersistTaps="handled">
        {OUTROS_TIPOS.map(([k, titulo]) => (
          <BotaoPilula key={k} titulo={titulo} rotulo={k === 'habit' ? 'Outro hábito' : titulo} aoTocar={() => aoEscolher(k)} />
        ))}
      </ScrollView>
    </View>
  );
}

export type ParteHabito = 'resumo' | 'registrar' | 'calendario' | 'desempenho' | 'registros' | 'acoes';
export function VerHabito({
  g,
  c,
  aoEditar,
  aoPausar,
  aoFechar,
  aoRespirar,
  aoLutar,
  aoExercicio,
  so,
  desde,
  parte,
  treino,
}: {
  g: Habito;
  c: Ctx;
  /* o treino que abre escolhido (o da tarefa) */
  treino?: string;
  aoExercicio?: (ex: string) => void;
  /* na página do hábito, cada seção mostra só as suas partes */
  so?: ParteHabito[];
  /* na seção Histórico da página: todos os registros desde esta data ("AAAA-MM-DD"; null = todos), em vez dos últimos 8 */
  desde?: string | null;
  /* a dieta: só o Hoje ou só o Plano */
  parte?: 'hoje' | 'plano';
  aoEditar: () => void;
  aoPausar: () => void;
  aoFechar: () => void;
  aoRespirar?: () => void;
  aoLutar?: () => void;
}) {
  const { dados } = useDados();
  const { apagarRegistro, pausar, conquistar, reabrir, excluir } = useHabitos();
  const aviso = useAviso();
  const P = progresso(g, c),
    perf = perfDe(g, c),
    meu = dono(g, c),
    pode = podeMarcar(g, c),
    vivo = g.status === 'active',
    pausado = pausadoAgora(g, c.hoje);
  const seq = g.kind === 'habit' || g.kind === 'tasks' ? sequencia(g, c).n : 0;
  const per = (GPER[String(g.period)] || GPER.week)[0].toLowerCase();
  const nome = (u: string) => (u === c.eu ? 'você' : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'alguém'));
  const frase = pausado
    ? `Pausado${(t => (t ? ` até ${curto(t)}` : ''))(pausaAte(g))}. A sequência fica guardada.`
    : g.status === 'done'
      ? `Conquistado${g.done_at ? ` em ${curto(String(g.done_at).slice(0, 10))}` : ''}!`
      : `${Maiuscula(P.falta)}${/[.!?]$/.test(P.falta) ? '' : '.'}${seq ? ` ${seq} ${seq === 1 ? per : GPLU[String(g.period)] || 'semanas'} seguid${seq === 1 && per === 'semana' ? 'a' : seq === 1 ? 'o' : per === 'semana' ? 'as' : 'os'}.` : ''}`;
  const todosRegs = P.log.filter(r => r.entrada || r.tarefa),
    regs = desde === undefined ? todosRegs.slice(0, 8) : todosRegs.filter(r => !desde || String(r.dia).slice(0, 10) >= desde).slice(0, 200),
    antigos = desde ? todosRegs.length - regs.length : 0;

  /* excluir (Gus, 31/10): com tarefas que ele pôs em Tarefas, pergunta antes no próprio lugar do botão; sem nada
     ligado, exclui direto, com Desfazer */
  const tarefasDele = tarefasDoHabito(g, c);
  const [perguntar, setPerguntar] = useState(false);
  const feito = (soOHabito: boolean) => {
    const { n, desfazer } = excluir(g, soOHabito);
    aoFechar();
    aviso(`${g.title} excluído${n ? ` com ${n} tarefa${n === 1 ? '' : 's'}` : ''}`, { desfazer });
  };
  const tirar = () => (tarefasDele.length ? setPerguntar(true) : feito(false));
  const nT = tarefasDele.length;

  const ver = (x: ParteHabito) => !so || so.includes(x);
  return (
    <View>
      {ver('resumo') ? (
      <View className="mb-5 overflow-hidden rounded-[20px] bg-card p-4">
        <FioDoAlto />
        <Texto estilo="numero">
          {P.val}
          {P.de ? <Texto estilo="detalhe" tom="suave">{` de ${P.de}`}</Texto> : null}
        </Texto>
        <View className="my-3">
          <Barra pct={P.anel ? P.anel.pct : P.pct} rotulo={P.anel ? P.anel.aria : `${Math.round(P.pct * 100)}% de ${P.de}`} />
        </View>
        <Texto estilo="detalhe" tom={g.status === 'done' || P.pct >= 1 ? 'feito' : 'suave'}>
          {frase}
        </Texto>
        {g.task_title ? (
          <Texto estilo="detalhe" tom="suave" className="mt-2">
            {`Conta quando ${g.private || g.contrib === 'me' ? 'você conclui' : 'alguém conclui'} “${g.task_title}” em Tarefas.`}
          </Texto>
        ) : null}
      </View>
      ) : null}

      {ver('registrar') && vivo && pode ? <Registrar g={g} c={c} aoRespirar={aoRespirar} aoLutar={aoLutar} aoExercicio={aoExercicio} parte={parte} treino={treino} /> : null}

      {/* o mês em grade, como no Loop e no Streaks (o de marcar deixa marcar um dia que passou) */}
      {ver('calendario') && g.kind !== 'number' && g.kind !== 'quit' ? <CalendarioHabito g={g} c={c} /> : null}

      {/* no Grátis, o desempenho vem borrado com o convite do Plus (PreviaPlus, dentro do Desempenho) */}
      {ver('desempenho') && perf ? (
        <View className="mb-6">
          <Desempenho o={perf} />
        </View>
      ) : null}

      {ver('registros') && regs.length ? (
        <Grupo rotulo={g.kind === 'quit' ? 'Recaídas' : desde === undefined ? 'Últimos registros' : desde ? 'Este mês' : 'Registros'}>
          {regs.map((r, i) => {
            const e = r.entrada && r.id ? c.entradas.find(x => x.id === r.id) : null;
            const desfaz = e && (e.user_id === c.eu || meu) && g.status !== 'done';
            return (
              <View key={r.id || `${r.dia}${i}`} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
                <View className="flex-1">
                  {/* na página (Histórico), o dia é o título, como no Saúde; na janela, o que foi feito */}
                  <Texto numberOfLines={1}>
                    {desde !== undefined && !r.tarefa
                      ? diaDaSemana(String(r.dia).slice(0, 10))
                      : r.tarefa
                        ? `Concluiu “${r.tarefa}”`
                        : g.kind === 'number'
                          ? 'Anotou'
                          : g.kind === 'habit'
                            ? 'Fez'
                            : g.kind === 'quit'
                              ? 'Recaída'
                              : g.kind === 'fast'
                                ? 'Jejum'
                                : 'Registrou'}
                  </Texto>
                  <Texto estilo="detalhe" tom="suave">
                    {desde !== undefined && !r.tarefa ? nome(r.uid) : [nome(r.uid), curto(String(r.dia).slice(0, 10))].join(' · ')}
                  </Texto>
                </View>
                {g.kind === 'habit' || g.kind === 'quit' || r.tarefa ? null : <Texto estilo="detalhe">{g.kind === 'fast' ? horasTexto(r.v) : perf ? semEmojis(perf.fmt(r.v)) : String(r.v).replace('.', ',')}</Texto>}
                {desfaz ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Apagar o registro de ${curto(String(r.dia).slice(0, 10))}`}
                    onPress={() => aviso('Registro apagado', { desfazer: apagarRegistro(e!) })}
                    className="min-h-toque min-w-toque items-center justify-center">
                    <Icone icone={Undo2} tamanho={18} cor="muted-foreground" />
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </Grupo>
      ) : null}
      {ver('registros') && antigos > 0 ? <LinhaPlus titulo={`Mais ${antigos} ${antigos === 1 ? 'registro antigo' : 'registros antigos'} com o Plus`} motivo={FRASE_HISTORICO} /> : null}

      {ver('acoes') && meu ? (
        <Grupo>
          {/* na página, o Editar fica no alto */}
          {g.status === 'done' || so ? null : <Linha titulo="Editar" icone={Pencil} aoTocar={aoEditar} />}
          {g.status === 'done' ? null : pausado ? (
            <Linha titulo="Retomar" icone={CirclePlay} aoTocar={() => aviso(`${g.title} voltou`, { desfazer: pausar(g, null) })} />
          ) : (
            <Linha titulo="Pausar" icone={CirclePause} aoTocar={aoPausar} />
          )}
          {g.status === 'done' ? (
            <Linha titulo="Voltar a fazer" icone={CirclePlay} aoTocar={() => aviso(`${g.title} voltou`, { desfazer: reabrir(g) })} />
          ) : (
            <Linha titulo="Marcar como conquistado" icone={Trophy} aoTocar={() => aviso(`${g.title} conquistado!`, { desfazer: conquistar(g) })} />
          )}
        </Grupo>
      ) : null}
      {/* levar para outra casa onde a pessoa também mora (v209, Gus 10/12/2026) */}
      {ver('acoes') && meu ? <BotaoLevarParaCasa tipo="habito" id={g.id} titulo={g.title} podeMover /> : null}
      {/* Excluir longe de Pausar e Conquistado, sozinho no fim, como na página da conta */}
      {ver('acoes') && meu ? (
        perguntar ? (
          <EscolhaExcluir
            frase={nT ? `${g.title} pôs ${nT === 1 ? 'uma tarefa' : `${nT} tarefas`} em Tarefas. Quer que ${nT === 1 ? 'ela saia' : 'saiam'} junto?` : `Excluir ${g.title}?`}
            rotulo={nT ? 'Tarefas do hábito' : undefined}
            ligados={tarefasDele.map(t => ({ id: t.id, titulo: t.title, onde: 'Tarefas', icone: CircleCheck }))}
            opcoes={
              nT
                ? [
                    { titulo: nT === 1 ? 'Excluir o hábito e a tarefa' : `Excluir o hábito e as ${nT} tarefas`, tipo: 'perigo', aoTocar: () => feito(false) },
                    { titulo: 'Excluir só o hábito', tipo: 'contorno', aoTocar: () => feito(true) },
                  ]
                : [{ titulo: 'Excluir hábito', tipo: 'perigo', aoTocar: () => feito(false) }]
            }
            aoCancelar={() => setPerguntar(false)}
          />
        ) : (
          <Botao titulo="Excluir hábito" tipo="perigo" icone={Trash2} onPress={tirar} />
        )
      ) : null}
    </View>
  );
}

/* pausar sem perder a sequência (viagem, doença): sai do Hoje e dos anéis até a data */
function Pausar({ g, aoFim }: { g: Habito; aoFim: () => void }) {
  const { pausar } = useHabitos();
  const aviso = useAviso();
  const op = (n: number, t: string) => (
    <Linha
      key={n}
      titulo={t}
      aoTocar={() => {
        const desfazer = pausar(g, n);
        aoFim();
        aviso(`${g.title} pausado${n ? ` por ${t.toLowerCase()}` : ''}`, { desfazer });
      }}
    />
  );
  return (
    <Grupo nota="Na pausa, o hábito sai do Hoje e a sequência não quebra. Ele volta sozinho na data.">
      {op(3, '3 dias')}
      {op(7, '1 semana')}
      {op(14, '2 semanas')}
      {op(0, 'Sem data')}
    </Grupo>
  );
}
