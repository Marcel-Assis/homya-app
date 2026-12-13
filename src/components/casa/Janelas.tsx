/* As janelas da Casa: a meta e o prêmio da semana (SHEETS.goal do PWA), um cômodo (rooms), o Dia da faxina (faxina) e uma votação
   (goalVoteHtml e taskVoteHtml em js/votos.js). Campos na ordem o quê → quando → quem → como; o botão principal no fim. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Gift, Repeat, Sparkles, Target, User, X } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { LinhasDiaHora, lerHora } from '@/components/casa/Quando';
import { Barra, Botao, Campo, Grupo, Icone, Janela, LinhaItem, Escolha, Texto, Vazio, useAberta, useAviso } from '@/components/ui';
import { useCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { novoId } from '@/dados/fila';
import {
  COMODOS_PADRAO,
  comodosDe,
  esperando,
  faxinaInicial,
  FAXINA_MINUTOS,
  horariosDaFaxina,
  meuVoto,
  metaAutomatica,
  metaPedeVoto,
  placar,
  proximaFaxina,
  proximoSabado,
  tarefasDoComodo,
  textoDaMudanca,
  ultimaVez,
  ehDependente,
  inicioDaSemana,
  type Comodo,
  type CtxCasa,
  type PassoFaxina,
  type Voto,
} from '@/dados/regras/casa';
import { semanaDoComodo, textoDaSemana } from '@/dados/regras/casaSeda';
import { deYmd, DIAS_SEMANA, diaFalado, hojeStr } from '@/lib/datas';
import { EscolhaDoIcone, IconeComodo, chaveDoIcone } from './IconeComodo';

function Nota({ children }: { children: string }) {
  return (
    <Texto estilo="detalhe" tom="suave" className="mb-5 mt-2 px-2">
      {children}
    </Texto>
  );
}
const nomeDe = (c: CtxCasa, id: string) => (id === c.eu ? 'Você' : (c.membros.find(m => m.user_id === id)?.display_name ?? 'Alguém'));

/* ---------- meta e prêmio ---------- */
export function JanelaMeta({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Desafio da semana" aoFechar={aoFechar}>
      {aberta ? <Meta aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function Meta({ aoFechar }: { aoFechar: () => void }) {
  const { ctx, salvarMeta, podeCasa } = useCasa();
  const aviso = useAviso();
  const [modo, setModo] = useState<'auto' | 'fixed'>(ctx?.info.modoMeta ?? 'auto');
  const [meta, setMeta] = useState(String(ctx?.info.metaFixa ?? 150));
  const [premio, setPremio] = useState(ctx?.info.premio ?? '');
  const [modoPremio, setModoPremio] = useState<'goal' | 'winner'>(ctx?.info.modoPremio ?? 'goal');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const lin = useAberta();
  if (!ctx) return null;
  const P = placar(ctx),
    auto = metaAutomatica(ctx, inicioDaSemana(ctx.hoje)) || 50,
    voto = metaPedeVoto(ctx),
    varias = ctx.membros.length > 1;
  const salvar = async () => {
    const n = parseInt(meta.replace(/\D/g, ''), 10);
    if (modo === 'fixed' && !(n >= 10 && n <= 5000)) return setErro('Escolha um desafio de 10 a 5000 pontos.');
    setEnviando(true);
    const r = await salvarMeta({ modoMeta: modo, meta: modo === 'fixed' ? n : null, premio, modoPremio });
    setEnviando(false);
    if (!r.ok) return aviso(r.msg);
    aoFechar();
    if (r.msg) aviso(r.msg, r.desfazer ? { desfazer: r.desfazer } : undefined);
  };
  return (
    <View>
      {varias ? (
        <Grupo brilho="quente" rotulo="Esta semana" nota={`${P.total} de ${P.meta} pts · ${P.feitas} ${P.feitas === 1 ? 'tarefa feita' : 'tarefas feitas'}`}>
          {P.por.map(r => (
            <View key={r.m.user_id} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
              <Avatar nome={r.m.display_name} tamanho={28} foto={r.m.photo} emoji={r.m.avatar} uid={r.m.user_id} />
              <Texto className="flex-1" numberOfLines={1}>
                {r.m.user_id === ctx.eu ? 'Você' : r.m.display_name}
              </Texto>
              <Texto className="font-semi">{r.p} pts</Texto>
            </View>
          ))}
        </Grupo>
      ) : null}
      {podeCasa ? (
        <>
          <Grupo nota={modo === 'auto' ? `Soma 10 pts por tarefa da casa na semana: nesta, ${auto} pts. Muda sozinha quando entram ou saem tarefas.` : undefined}>
            <Escolha
              titulo="Desafio da semana"
              icone={Target}
              opcoes={[
                ['auto', 'Automática'],
                ['fixed', 'Fixa'],
              ]}
              valor={modo}
              aoEscolher={v => (setModo(v), lin.fechar())}
              aberta={lin.aberta === 'meta'}
              aoAbrir={() => lin.abrir('meta')}
            />
          </Grupo>
          {modo === 'fixed' ? (
            <Campo rotulo="Pontos na semana" value={meta} onChangeText={v => (setMeta(v), setErro(null))} keyboardType="number-pad" placeholder="150" erro={erro} />
          ) : null}
          <Campo rotulo="Prêmio da semana" value={premio} onChangeText={setPremio} placeholder="Ex.: pizza na sexta" maxLength={60} />
          {premio.trim() && varias ? (
            <Grupo nota={modoPremio === 'goal' ? 'Todo mundo ganha quando a casa cumpre o desafio.' : 'Fica com quem fizer mais pontos na semana; empate, os dois ganham.'}>
              <Escolha
                titulo="Quem ganha"
                icone={Gift}
                opcoes={[
                  ['goal', 'A casa, no desafio'],
                  ['winner', 'Quem fizer mais'],
                ]}
                valor={modoPremio}
                aoEscolher={v => (setModoPremio(v), lin.fechar())}
                aberta={lin.aberta === 'premio'}
                aoAbrir={() => lin.abrir('premio')}
              />
            </Grupo>
          ) : null}
          {voto ? <Nota>Com mais de um responsável na casa, a mudança vira proposta e vale quando a maioria concordar.</Nota> : null}
          <Botao titulo={voto ? 'Propor à casa' : 'Salvar'} onPress={salvar} enviando={enviando} />
        </>
      ) : (
        <Nota>Só os responsáveis da casa mudam o desafio e o prêmio.</Nota>
      )}
    </View>
  );
}

/* ---------- uma votação ---------- */
export function JanelaVoto({ voto, aoFechar }: { voto: Voto | null; aoFechar: () => void }) {
  return (
    <Janela aberta={!!voto} titulo="Votação da casa" aoFechar={aoFechar}>
      {voto ? <Votar v={voto} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function Votar({ v, aoFechar }: { v: Voto; aoFechar: () => void }) {
  const { ctx, votar, cancelarVoto } = useCasa();
  const { dados } = useDados();
  const aviso = useAviso();
  const [enviando, setEnviando] = useState<'sim' | 'nao' | null>(null);
  if (!ctx) return null;
  const meu = v.created_by === ctx.eu,
    dep = ehDependente(ctx.membros.find(m => m.user_id === ctx.eu)),
    ja = meuVoto(ctx, v),
    t = v.kind === 'task' ? ctx.tarefas.find(x => x.id === v.task_id) : null;
  const titulo =
    v.kind === 'goal'
      ? `${nomeDe(ctx, v.created_by)} ${meu ? 'propôs' : 'propõe'} ${textoDe(ctx, v)}`
      : `${meu ? 'Você pediu' : `${nomeDe(ctx, v.created_by)} pediu`} para tirar “${t?.title ?? 'uma tarefa'}”`;
  const responder = async (sim: boolean) => {
    setEnviando(sim ? 'sim' : 'nao');
    const msg = await votar(v, sim);
    setEnviando(null);
    aoFechar();
    aviso(msg);
  };
  return (
    <View>
      <View className="mb-5 flex-row items-center gap-3 px-2">
        <Avatar
          nome={nomeDe(ctx, v.created_by)}
          tamanho={40}
          foto={ctx.membros.find(m => m.user_id === v.created_by)?.photo}
          emoji={ctx.membros.find(m => m.user_id === v.created_by)?.avatar}
        />
        <Texto className="flex-1 font-semi">{titulo}</Texto>
      </View>
      <Nota>
        {meu || ja || dep
          ? dep
            ? 'Os responsáveis estão votando.'
            : esperando(ctx, v, dados.perfil.parados ?? [])
          : v.kind === 'task'
            ? 'A tarefa sai da lista se a maioria concordar.'
            : 'Vale quando a maioria dos responsáveis concordar.'}
      </Nota>
      {meu ? (
        <Botao
          titulo="Cancelar a proposta"
          tipo="contorno"
          onPress={() => {
            cancelarVoto(v.id);
            aoFechar();
            aviso('Pedido cancelado');
          }}
        />
      ) : !ja && !dep ? (
        <View className="gap-2">
          <Botao titulo={v.kind === 'task' ? 'Tirar' : 'Concordo'} onPress={() => responder(true)} enviando={enviando === 'sim'} disabled={!!enviando} />
          <Botao titulo={v.kind === 'goal' ? 'Prefiro o desafio atual' : 'Manter'} tipo="contorno" onPress={() => responder(false)} enviando={enviando === 'nao'} disabled={!!enviando} />
        </View>
      ) : null}
    </View>
  );
}
const textoDe = (c: CtxCasa, v: Voto) => textoDaMudanca(c.info, v.change || {});

/* ---------- um cômodo: as tarefas dele, quanto está em dia e, para o responsável, o nome ---------- */
export function JanelaComodo({ id, aoFechar }: { id: string | null; aoFechar: () => void }) {
  const { dados } = useDados();
  const r = id === 'novo' ? null : comodosDe(dados.casa).find(x => x.id === id);
  return (
    <Janela aberta={!!id} titulo={r ? r.n : 'Novo cômodo'} aoFechar={aoFechar}>
      {id ? <UmComodo key={id} r={r ?? null} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function UmComodo({ r, aoFechar }: { r: Comodo | null; aoFechar: () => void }) {
  const { ctx, podeCasa, salvarComodos } = useCasa();
  const { concluir } = useDados();
  const aviso = useAviso();
  const [nome, setNome] = useState(r?.n ?? '');
  const [icone, setIcone] = useState<string | null>(r?.i ?? null);
  const [erro, setErro] = useState<string | null>(null);
  if (!ctx) return null;
  const lista = comodosDe(ctx.info);
  const salvar = () => {
    const n = nome.trim().slice(0, 30);
    if (!n) return setErro('Escreva o nome do cômodo, como “Quarto da Ana”.');
    if (lista.some(x => x !== r && x.n.toLowerCase() === n.toLowerCase())) return setErro('Já existe um cômodo com esse nome.');
    const nova = r
      ? lista.map(x => (x === r ? { ...x, n } : x))
      : [
          ...lista,
          {
            id: novoId()
              .replace(/[^a-z0-9]/g, '')
              .slice(0, 8),
            n,
            ...(icone ? { i: icone } : {}),
          },
        ];
    const desfazer = salvarComodos(nova);
    aoFechar();
    aviso(r ? 'Cômodo salvo' : 'Cômodo adicionado', { desfazer });
  };
  if (!r)
    return (
      <View>
        <Campo rotulo="Nome" value={nome} onChangeText={v => (setNome(v), setErro(null))} placeholder="Ex.: Quarto da Ana" maxLength={30} erro={erro} />
        {/* sem escolha, o ícone segue o nome (Quarto da Ana → cama) */}
        <EscolhaDoIcone valor={icone ?? chaveDoIcone('', nome)} aoEscolher={setIcone} />
        <Botao titulo="Adicionar cômodo" onPress={salvar} />
      </View>
    );
  const F = semanaDoComodo(ctx, r.id),
    U = ultimaVez(ctx, r.id),
    ts = tarefasDoComodo(ctx, r.id);
  return (
    <View>
      <View className="mb-6 flex-row items-center gap-4 px-2">
        <IconeComodo id={r.id} nome={r.n} icone={r.i} tamanho={28} />
        <View className="flex-1 gap-2">
          <Texto estilo="detalhe" tom="suave">
            {[F ? textoDaSemana(F) : null, U ? U.texto : 'nada feito ainda'].filter(Boolean).join(' · ')}
          </Texto>
          {F ? <Barra pct={F.p} rotulo={`${r.n}: ${textoDaSemana(F)}`} /> : null}
        </View>
      </View>
      {ts.length ? (
        <Grupo rotulo="Tarefas">
          {ts.map(t => (
            <LinhaItem
              key={t.id}
              titulo={t.title}
              detalhe={[diaFalado(t.due_date, ctx.hoje), t.assigned_to ? nomeDe(ctx, t.assigned_to) : ''].filter(Boolean)}
              estado={t.due_date < ctx.hoje ? 'atrasado' : t.due_date === ctx.hoje ? 'hoje' : 'normal'}
              aoConcluir={() => aviso(`${t.title} feita`, { desfazer: concluir(t) })}
              rotuloConcluir={`Concluir ${t.title}`}
            />
          ))}
        </Grupo>
      ) : (
        <Vazio icone={Sparkles} titulo="Nenhuma tarefa aqui" texto="Escolha este cômodo na tarefa, em Mais detalhes, e ela aparece aqui." />
      )}
      <Nota>A barra enche com as tarefas feitas no prazo nos últimos 30 dias e esvazia com as atrasadas.</Nota>
      {podeCasa ? (
        <>
          <Campo rotulo="Nome" value={nome} onChangeText={v => (setNome(v), setErro(null))} maxLength={30} erro={erro} />
          <Botao titulo="Salvar" onPress={salvar} />
          <Botao
            titulo="Excluir cômodo"
            tipo="perigo"
            className="mt-2"
            onPress={() => {
              const desfazer = salvarComodos(lista.filter(x => x !== r));
              aoFechar();
              aviso(`${r.n} excluído`, { desfazer });
            }}
          />
        </>
      ) : null}
    </View>
  );
}

/* ---------- Dia da faxina ---------- */
export function JanelaFaxina({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Dia da faxina" aoFechar={aoFechar}>
      {aberta ? <Faxina aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
const minutos = (m: number) => (m < 60 ? `${m} min` : m % 60 ? `${Math.floor(m / 60)} h ${m % 60}` : `${m / 60} h`);
function Faxina({ aoFechar }: { aoFechar: () => void }) {
  const { ctx } = useCasa();
  const [nova, setNova] = useState(false);
  const fx = ctx ? proximaFaxina(ctx) : null;
  if (!ctx) return null;
  return fx && !nova ? <FaxinaMarcada t={fx} ctx={ctx} aoFechar={aoFechar} aoNova={() => setNova(true)} /> : <NovaFaxina aoFechar={aoFechar} />;
}
/* a faxina já marcada: o dia, quem faz cada passo e a hora; desmarcar com Desfazer */
function FaxinaMarcada({ t, ctx, aoFechar, aoNova }: { t: CtxCasa['tarefas'][number]; ctx: CtxCasa; aoFechar: () => void; aoNova: () => void }) {
  const { desmarcarFaxina, podeCasa } = useCasa();
  const aviso = useAviso();
  const ps = ((t as { subtasks?: PassoFaxina[] }).subtasks ?? []) as PassoFaxina[];
  const comodos = comodosDe(ctx.info);
  return (
    <View>
      <Texto estilo="titulo" className="mb-1 px-2">
        {diaFalado(t.due_date, ctx.hoje)}
        {t.due_time ? `, às ${String(t.due_time).slice(0, 5)}` : ''}
      </Texto>
      <Nota>{t.recurrence_days ? `${[0, 6].includes(deYmd(t.due_date).getDay()) ? 'Todo' : 'Toda'} ${DIAS_SEMANA[deYmd(t.due_date).getDay()]}.` : 'Só desta vez.'}</Nota>
      <Grupo rotulo="Quem faz o quê">
        {ps.map(x => {
          const quem = x.u ? ctx.membros.find(m => m.user_id === x.u) : null;
          return (
            <View key={x.id} className="min-h-[56px] flex-row items-center gap-3 px-4 py-2">
              <Texto estilo="detalhe" className="w-12 font-semi">
                {x.h ?? ''}
              </Texto>
              <View className="flex-1">
                <Texto numberOfLines={1}>{x.t}</Texto>
                <Texto estilo="detalhe" tom="suave">
                  {[comodos.find(r => r.id === x.c)?.n, minutos(x.m || 30)].filter(Boolean).join(' · ')}
                </Texto>
              </View>
              {quem ? <Avatar nome={quem.display_name} tamanho={28} foto={quem.photo} emoji={quem.avatar} /> : null}
            </View>
          );
        })}
      </Grupo>
      {podeCasa ? (
        <>
          <Botao titulo="Marcar outro dia" tipo="contorno" onPress={aoNova} />
          <Botao
            titulo="Desmarcar o dia da faxina"
            tipo="perigo"
            className="mt-2"
            onPress={() => {
              const desfazer = desmarcarFaxina(t);
              aoFechar();
              aviso('Dia da faxina desmarcado', { desfazer });
            }}
          />
        </>
      ) : null}
    </View>
  );
}
function NovaFaxina({ aoFechar }: { aoFechar: () => void }) {
  const { ctx, marcarFaxina } = useCasa();
  const aviso = useAviso();
  const hoje = hojeStr();
  const ids = useMemo(() => ctx?.membros.map(m => m.user_id) ?? [], [ctx?.membros]);
  const [dia, setDia] = useState(proximoSabado(hoje));
  const [inicio, setInicio] = useState('09:00');
  const [semanal, setSemanal] = useState<'1' | '0'>('1');
  const [passos, setPassos] = useState<PassoFaxina[]>(() => faxinaInicial(ctx ? comodosDe(ctx.info) : COMODOS_PADRAO, ids, novoId));
  const [erro, setErro] = useState<string | null>(null);
  const lin = useAberta();
  if (!ctx) return null;
  const ps = horariosDaFaxina(passos, inicio),
    varias = ids.length > 1,
    comodos = comodosDe(ctx.info);
  const trocar = (i: number, p: Partial<PassoFaxina>) => setPassos(xs => xs.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const salvar = () => {
    if (!/^([01]?\d|2[0-3]):[0-5]\d$/.test(inicio)) return setErro('Escreva a hora assim: 09:00.');
    const desfazer = marcarFaxina({ dia, inicio, semanal: semanal === '1', passos });
    aoFechar();
    aviso('Dia da faxina marcado: cada um vê os seus passos no Hoje', { desfazer });
  };
  return (
    <View>
      <Grupo>
        <LinhasDiaHora
          dia={dia}
          hora={inicio}
          dias={8}
          horas={['08:00', '09:00', '10:00', '14:00']}
          aoDia={setDia}
          aoHora={h => (setInicio(lerHora(h) ?? h), setErro(null))}
          erro={erro}
          aberta={lin.aberta}
          aoAbrir={k => lin.setAberta(k)}
        />
        <Escolha
          titulo="Repete"
          icone={Repeat}
          opcoes={[
            ['1', 'Toda semana'],
            ['0', 'Só desta vez'],
          ]}
          valor={semanal}
          aoEscolher={v => (setSemanal(v), lin.fechar())}
          aberta={lin.aberta === 'rep'}
          aoAbrir={() => lin.abrir('rep')}
        />
      </Grupo>
      <Grupo
        rotulo="Quem faz o quê"
        nota={
          varias
            ? 'Cada um faz os seus passos em sequência, a partir da hora marcada. Toque na pessoa para trocar e no tempo para mudar.'
            : 'Os passos seguem em sequência a partir da hora marcada. Toque no tempo para mudar.'
        }>
        {ps.map((x, i) => {
          const quem = x.u ? ctx.membros.find(m => m.user_id === x.u) : null,
            sala = comodos.find(r => r.id === x.c);
          return (
            <View key={x.id} className="min-h-[60px] flex-row items-center gap-3 py-2 pl-4 pr-2">
              <View className="w-12">
                <Texto estilo="detalhe" className="font-semi">
                  {x.h}
                </Texto>
                <Texto estilo="detalhe" tom="suave">
                  {x.fim}
                </Texto>
              </View>
              <View className="flex-1">
                <Texto numberOfLines={1}>{x.t}</Texto>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${x.t} leva ${minutos(x.m)}. Tocar para mudar`}
                  onPress={() => trocar(i, { m: FAXINA_MINUTOS[(FAXINA_MINUTOS.indexOf(x.m) + 1) % FAXINA_MINUTOS.length] })}
                  hitSlop={8}>
                  <Texto estilo="detalhe" tom="suave">
                    {[sala?.n, minutos(x.m)].filter(Boolean).join(' · ')}
                  </Texto>
                </Pressable>
              </View>
              {varias ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Quem faz ${x.t}: ${quem ? nomeDe(ctx, quem.user_id) : 'ninguém'}. Tocar para trocar`}
                  onPress={() => {
                    const k = ids.indexOf(x.u ?? '');
                    trocar(i, { u: k < 0 ? ids[0] : ids[k + 1] });
                  }}
                  className="h-11 w-11 items-center justify-center">
                  {quem ? <Avatar nome={quem.display_name} tamanho={30} foto={quem.photo} emoji={quem.avatar} /> : <Icone icone={User} tamanho={20} cor="muted-foreground" />}
                </Pressable>
              ) : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Tirar ${x.t}`}
                onPress={() => {
                  const antes = passos;
                  setPassos(xs => xs.filter((_, j) => j !== i));
                  aviso(`${x.t} saiu da faxina`, { desfazer: () => setPassos(antes) });
                }}
                className="h-11 w-11 items-center justify-center">
                <Icone icone={X} tamanho={18} cor="muted-foreground" />
              </Pressable>
            </View>
          );
        })}
      </Grupo>
      <Botao titulo="Marcar o dia da faxina" onPress={salvar} disabled={!passos.length} />
    </View>
  );
}
