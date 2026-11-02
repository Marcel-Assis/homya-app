/* Casa › Pontos e prêmios, uma página (Gus, 25/10; a página "pontos" do PWA): a capa da semana, Semana · Liga · Combinados e, no fim, o
   acompanhamento (as semanas que passaram; no Plus, o gráfico e quem mais somou). Semana: a sua sequência, o saldo, a missão em
   dupla e o que dá pontos. Liga: a posição da casa. Combinados: trocar o saldo pelo que os moradores combinaram (Gus 01/11: "Loja"
   parecia uma loja de verdade no app; no código e no banco continua loja e reward). A sequência, combinar a missão, as ligas, outra casa da liga,
   o prêmio e a semana passada abrem numa janela. As contas moram em src/dados/regras (ligas.ts e pontos.ts). */
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { CalendarCheck, ChevronRight, Flame, Gift, Handshake, Pencil, Plus, Shield, Trophy, Users } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { LinhaPlus, PreviaPlus, useTravas } from '@/components/eu/Plus';
import { Barra, Barras, Bloco, Blocos, Botao, Campo, Capa, Fichas, Grupo, Icone, Janela, Linha, Segmentado, Texto, Troca, Vazio, corDaFatia, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCtxCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { useCasaDaLiga } from '@/dados/ligaCasa';
import { useDupla, useJogo, useLoja, usePode, usePublicarNaLiga, useRanking, useSemanas, useSequencia, valorDaLoja, type Premio } from '@/dados/pontos';
import type { CtxCasa } from '@/dados/regras/casa';
import { ETAPAS, nomeDoTitulo } from '@/dados/regras/editarCasa';
import { contagem, dicaDaLiga, fraseDaLiga, listaCurta, nomeDaLiga, ptsDoMes, trilha, zonas, type CasaNaLiga, type Ranking } from '@/dados/regras/ligas';
import { bordaDeFora, nivelDe } from '@/dados/regras/perfil';
import {
  DUO_BONUS,
  DUO_OPCOES,
  LIVRES_MAX,
  faltaParaRecuperar,
  historicoDeSemanas,
  livresParaMissao,
  progressoDaMissao,
  quemFez,
  semanaPassada,
  textoDaMissao,
  type Missao,
} from '@/dados/regras/pontos';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { curto, somarDias } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';
import { AvatarCasa } from './AvatarCasa';
import { CapaDaSemana } from './CapaDaSemana';
import { Escudo } from './Escudo';
import { JanelaMeta } from './Janelas';

type Secao = 'semana' | 'liga' | 'loja';
type JanelaDePontos = 'sequencia' | 'dupla' | 'ligas' | 'casa' | 'premio' | 'semana' | 'meta';

const nomeDe = (c: CtxCasa, id: string) => (id === c.eu ? 'Você' : (c.membros.find(m => m.user_id === id)?.display_name ?? 'Alguém'));
const dias = (n: number) => `${n} dia${n === 1 ? '' : 's'}`;
function Nota({ children }: { children: string }) {
  return (
    <Texto estilo="detalhe" tom="suave" className="mb-6 mt-2 px-4">
      {children}
    </Texto>
  );
}
function Rotulo({ children }: { children: string }) {
  return (
    <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
      {children}
    </Texto>
  );
}

/* a página (Gus, 25/10): a capa da semana, Semana · Liga · Combinados e, no fim, o acompanhamento (as semanas que passaram).
   aba: a seção que abre ("liga" pelo sino da liga, "loja" pelo saldo) */
export function PaginaPontos() {
  const q = useLocalSearchParams<{ aba?: string }>();
  const ctx = useCtxCasa();
  const { liga, solo } = useJogo();
  const secoes: [Secao, string][] = [['semana', 'Semana'], ...(liga ? [['liga', 'Liga'] as [Secao, string]] : []), ...(!solo ? [['loja', 'Combinados'] as [Secao, string]] : [])];
  const [sec, setSec] = useState<Secao>('semana');
  useEffect(() => {
    if (q.aba === 'liga' || q.aba === 'loja' || q.aba === 'semana') setSec(q.aba);
  }, [q.aba]);
  const [janela, setJanela] = useState<JanelaDePontos | null>(null);
  const [premio, setPremio] = useState<Premio | null>(null);
  const [casa, setCasa] = useState<string | null>(null);
  const fechar = () => setJanela(null);
  if (!ctx) return null;
  const atual = secoes.some(x => x[0] === sec) ? sec : 'semana';
  return (
    <Tela titulo="Pontos e prêmios" voltar={['Casa', '/casa']} aba="casa">
      <CapaDaSemana ctx={ctx} aoTocar={() => setJanela('meta')} />
      {secoes.length > 1 ? (
        <View className="mb-5">
          <Segmentado rotulo="Pontos e prêmios" opcoes={secoes} valor={atual} aoMudar={setSec} />
        </View>
      ) : null}
      <Troca chave={atual}>
        {atual === 'semana' ? (
          <SecaoSemana ir={setJanela} aoLoja={() => setSec('loja')} />
        ) : atual === 'liga' ? (
          <PaginaLiga
            ir={() => setJanela('ligas')}
            aoAbrirCasa={id => {
              setCasa(id);
              setJanela('casa');
            }}
          />
        ) : (
          <PaginaLoja
            aoEditar={p => {
              setPremio(p);
              setJanela('premio');
            }}
          />
        )}
      </Troca>
      <Acompanhamento aoSemana={() => setJanela('semana')} />

      <JanelaMeta aberta={janela === 'meta'} aoFechar={fechar} />
      <Janela aberta={janela === 'sequencia'} titulo="Sua sequência" aoFechar={fechar}>
        {janela === 'sequencia' ? <PaginaSequencia /> : null}
      </Janela>
      <Janela aberta={janela === 'dupla'} titulo="Missão em dupla" aoFechar={fechar}>
        {janela === 'dupla' ? <PaginaDupla aoPronto={fechar} /> : null}
      </Janela>
      <Janela aberta={janela === 'ligas'} titulo="Ligas" aoFechar={fechar}>
        {janela === 'ligas' ? <PaginaLigas /> : null}
      </Janela>
      <Janela aberta={janela === 'casa'} titulo="Casa" aoFechar={fechar}>
        {janela === 'casa' ? <PaginaCasaDaLiga id={casa} /> : null}
      </Janela>
      <Janela aberta={janela === 'premio'} titulo={premio ? 'Editar combinado' : 'Novo combinado'} aoFechar={fechar}>
        {janela === 'premio' ? <PaginaPremio key={premio?.id ?? 'novo'} premio={premio} aoPronto={fechar} /> : null}
      </Janela>
      <Janela aberta={janela === 'semana'} titulo="Semana passada" aoFechar={fechar}>
        {janela === 'semana' ? <PaginaSemana /> : null}
      </Janela>
    </Tela>
  );
}

/* ---------- Semana: a sua sequência e o saldo, a missão em dupla e o que dá pontos ---------- */
function SecaoSemana({ ir, aoLoja }: { ir: (j: JanelaDePontos) => void; aoLoja: () => void }) {
  const ctx = useCtxCasa();
  const { dados } = useDados();
  const { solo } = useJogo();
  const { L, erro: semLoja } = useLoja(!solo);
  const { m, cancelar, responder } = useDupla();
  const seq = useSequencia();
  if (!ctx) return null;
  const livres = livresParaMissao(ctx, dados.missoes).length;
  return (
    <>
      <Blocos>
        <Bloco
          className="w-[48.25%]"
          rotulo="Sua sequência"
          valor={dias(seq?.n ?? 0)}
          detalhe={seq?.livres ? `${seq.livres} ${seq.livres === 1 ? 'dia livre guardado' : 'dias livres guardados'}` : 'seguidos fazendo algo'}
          aoTocar={() => ir('sequencia')}
        />
        {!solo ? <Bloco className="w-[48.25%]" quente rotulo="Saldo" valor={L ? `${L.balance} pts` : semLoja ? '—' : '…'} detalhe={L || !semLoja ? 'para trocar pelo que a casa combinou' : 'aparece com internet'} aoTocar={aoLoja} /> : null}
      </Blocos>
      {!solo && m ? (
        <CartaoDupla ctx={ctx} m={m} cancelar={cancelar} responder={responder} cs={dados.conclusoes} />
      ) : !solo && livres ? (
        <Grupo>
          <Linha icone={Users} titulo="Missão em dupla" valor="Combinar" aoTocar={() => ir('dupla')} />
        </Grupo>
      ) : null}
      <Grupo rotulo="O que dá pontos" nota="Pontos da semana somam para o desafio da semana. O nível é o que você juntou desde o começo e nunca cai; trocar o saldo por um combinado não mexe nele.">
        <Linha icone={CalendarCheck} titulo="Tarefa feita" valor="10 pts" />
        <Linha icone={Flame} titulo="Feita no prazo" valor="+5 pts" />
        {!solo ? <Linha icone={Users} titulo="Missão em dupla cumprida" valor={`+${DUO_BONUS} pts cada`} /> : null}
      </Grupo>
    </>
  );
}

/* ---------- o acompanhamento: as semanas que passaram (no Grátis, as do mês atual e a semana passada) e, no Plus, o gráfico e quem mais somou ---------- */
function Acompanhamento({ aoSemana }: { aoSemana: () => void }) {
  const ctx = useCtxCasa();
  const S = useSemanas();
  const { histDesde } = useTravas();
  const { solo } = useJogo();
  const { cores } = useTema();
  if (!ctx || !S) return null;
  const todas = historicoDeSemanas(ctx, S.map, 27).slice(1);
  const primeira = todas.findLastIndex(w => w.pts > 0);
  const passadas = primeira < 0 ? [] : todas.slice(0, primeira + 1);
  /* a semana passada é o progresso da semana (livre); as outras, só as que tocam o mês atual */
  const vistas = histDesde ? passadas.filter((w, i) => i === 0 || somarDias(w.ws, 6) >= histDesde) : passadas;
  const antigas = passadas.length - vistas.length;
  const oito = historicoDeSemanas(ctx, S.map, 8).reverse();
  const Q = quemFez(ctx, 30, true);
  const quem = Q.por.filter(x => x.p > 0).sort((a, b) => b.p - a.p);
  if (!vistas.length && !antigas) return null;
  return (
    <>
      {vistas.length ? (
        <Grupo rotulo="Semanas que passaram">
          {vistas.slice(0, 13).map((w, i) => (
            <Linha
              key={w.ws}
              icone={w.batida ? Trophy : undefined}
              titulo={i === 0 ? 'Semana passada' : `Semana de ${curto(w.ws)}`}
              valor={`${w.pts} de ${w.meta}`}
              detalhe={w.batida ? 'desafio cumprido' : `faltaram ${w.meta - w.pts} pts`}
              aoTocar={i === 0 ? aoSemana : undefined}
            />
          ))}
        </Grupo>
      ) : null}
      {antigas ? <LinhaPlus titulo={`${antigas} ${antigas === 1 ? 'semana' : 'semanas'} de antes`} motivo={FRASE_HISTORICO} /> : null}
      <PreviaPlus titulo="Pontos por semana e quem mais somou" motivo="Os gráficos dos pontos são do Homya Plus." altura={420}>
          <Grupo brilho="quente" rotulo="Pontos por semana" nota="A linha cheia é o desafio desta semana; a tracejada, a média das 8.">
            <View className="px-4 py-3">
              <Barras
                itens={oito.map(w => ({ rotulo: w.atual ? 'Esta' : curto(w.ws), v: w.pts, dica: `Semana de ${curto(w.ws)}: ${w.pts} de ${w.meta} pts${w.batida ? ' · desafio cumprido' : ''}` }))}
                media={oito.reduce((a, w) => a + w.pts, 0) / oito.length}
                alvo={oito.at(-1)?.meta}
                rotulo="Pontos da casa nas últimas 8 semanas"
              />
            </View>
          </Grupo>
          {!solo && quem.length > 1 ? (
            <Grupo rotulo="Quem mais somou · 30 dias">
              {quem.map(x => (
                <View key={x.m.user_id} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
                  <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: corDaFatia(cores, ctx.membros.indexOf(x.m)) }} />
                  <Texto className="flex-1" numberOfLines={1}>
                    {nomeDe(ctx, x.m.user_id)}
                  </Texto>
                  <Texto estilo="detalhe" tom="suave">{`${x.p} pts`}</Texto>
                </View>
              ))}
            </Grupo>
          ) : null}
      </PreviaPlus>
    </>
  );
}

/* ---------- a liga ---------- */
function PaginaLiga({ ir, aoAbrirCasa }: { ir: () => void; aoAbrirCasa: (id: string) => void }) {
  const ctx = useCtxCasa();
  const { D, recarregar } = useRanking(true);
  const { dep } = usePode();
  const publicar = usePublicarNaLiga();
  const [todas, setTodas] = useState(false);
  if (!ctx) return null;
  if (!D)
    return (
      <Vazio icone={Shield} titulo="A liga não abriu" texto="A liga entre casas precisa de internet. Confira a conexão e tente de novo." botao={{ titulo: 'Tentar de novo', aoTocar: () => void recarregar() }} />
    );
  const F = fraseDaLiga(D, ctx.info.liga ?? 0);
  const curta = listaCurta(D) && !todas;
  return (
    <>
      {/* a capa da página é a da semana: a liga vem numa caixa com a linha de degradê no alto */}
      <Grupo brilho="quente" nota={dicaDaLiga(D)}>
        <View className="flex-row items-center gap-4 px-4 py-4">
          <Escudo liga={D.league} tamanho={48} />
          <View className="flex-1">
            <Texto estilo="titulo" numberOfLines={1}>{`Liga ${F.nome}`}</Texto>
            <Texto estilo="detalhe" tom="suave" numberOfLines={2}>
              {F.termina ? `${F.texto} · termina em ${contagem(D.ends_at)}` : F.texto}
            </Texto>
          </View>
        </View>
      </Grupo>
      {/* (Gus, 02/11) um ranking só, com todas as casas e a liga de cada uma: aparece sempre, sem depender de outra casa na mesma liga */}
      {!D.public ? (
        <Grupo nota="Assim a casa aparece no ranking de todas as casas. Aparecem só o nome, a foto, a liga e os pontos.">
          {dep ? <Linha icone={Shield} titulo="Fora do ranking entre casas" /> : <Linha icone={Shield} titulo="Participar do ranking entre casas" aoTocar={() => publicar(true)} />}
        </Grupo>
      ) : D.rows.length >= 2 && ptsDoMes(D) > 0 ? (
        zonas(D, curta).map(z => (
          <Grupo key={z.k} rotulo={z.texto || undefined}>
            {z.casas.map(r => (
              <LinhaDaCasa key={r.id} r={r} aoTocar={r.me ? undefined : () => aoAbrirCasa(r.id)} />
            ))}
          </Grupo>
        ))
      ) : (
        <Nota>Por enquanto, só a sua casa pontuou neste mês. As outras aparecem aqui quando concluírem uma tarefa.</Nota>
      )}
      {curta ? (
        <Grupo>
          <Linha titulo={`Ver todas as ${D.houses || D.rows.length} casas`} aoTocar={() => setTodas(true)} />
        </Grupo>
      ) : null}
      <Grupo nota="A temporada é o mês: no dia 1, todas as casas voltam para o Bronze. Conta a média de pontos de quem pontuou na casa, então casa grande e casa pequena disputam igual.">
        <Linha icone={Shield} titulo="Todas as ligas" valor={`${D.league + 1} de 10`} aoTocar={ir} />
      </Grupo>
    </>
  );
}
/* a casa no grupo; a de fora abre o detalhe (só o que ela mostra no ranking) */
function LinhaDaCasa({ r, aoTocar }: { r: CasaNaLiga; aoTocar?: () => void }) {
  const conteudo = (
    <>
      <Texto estilo="detalhe" tom="suave" className="w-7 text-right">{`${r.pos}º`}</Texto>
      <Escudo liga={r.lg ?? 0} tamanho={22} />
      <AvatarCasa avatar={r.avatar} moldura={r.frame} tamanho={28} parado />
      <Texto className={r.me ? 'flex-1 font-semi' : 'flex-1'} tom={r.me ? 'destaque' : 'normal'} numberOfLines={1}>
        {r.me ? `${r.name} (sua casa)` : r.name}
      </Texto>
      <Texto estilo="detalhe" tom="suave">{`${r.pts} pts`}</Texto>
      {aoTocar ? <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} /> : null}
    </>
  );
  const rotulo = `${r.pos}º, ${r.name}${r.me ? ', a sua casa' : ''}, Liga ${nomeDaLiga(r.lg ?? 0)}, ${r.pts} pontos`;
  const cls = 'min-h-toque flex-row items-center gap-3 px-4 py-2';
  if (!aoTocar)
    return (
      <View className={cls} accessible accessibilityLabel={rotulo}>
        {conteudo}
      </View>
    );
  return (
    <Pressable className={`${cls} active:bg-accent`} accessibilityRole="button" accessibilityLabel={rotulo} onPress={aoTocar}>
      {conteudo}
    </Pressable>
  );
}

/* outra casa da liga, como houseSheetHtml do PWA: a casa, a estante de medalhas e os moradores (apelido, título e nível) */
function PaginaCasaDaLiga({ id }: { id: string | null }) {
  const d = useCasaDaLiga(id);
  if (d === undefined)
    return (
      <Texto tom="suave" className="mt-10 text-center">
        Carregando a casa…
      </Texto>
    );
  if (!d) return <Vazio icone={Shield} titulo="Esta casa não está mais no ranking" texto="Ela saiu das ligas ou a internet caiu. Volte para a liga e tente de novo." />;
  const h = Math.min(d.harmony || 0, ETAPAS.length - 1);
  const podio = d.last && d.last.pos <= 3 && d.last.houses >= 3;
  return (
    <>
      <View className="mb-6 items-center gap-1" accessible accessibilityLabel={`${d.name}, Liga ${nomeDaLiga(d.league)}`}>
        <AvatarCasa avatar={d.avatar} moldura={d.frame} tamanho={88} />
        <Texto estilo="titulo" className="mt-2 text-center" numberOfLines={2}>
          {d.name}
        </Texto>
        {d.title ? <Texto>{nomeDoTitulo(d.title)}</Texto> : null}
        <Texto estilo="detalhe" tom="suave" className="text-center">{`Harmonia: ${ETAPAS[h]} (nível ${h + 1}) · Liga ${nomeDaLiga(d.league)}`}</Texto>
        {podio ? (
          <Texto estilo="detalhe" tom="feito" className="font-semi">{`${d.last!.pos}º lugar no último mês, na Liga ${nomeDaLiga(d.last!.league)}`}</Texto>
        ) : null}
      </View>
      <Blocos>
        <Bloco className="w-[48.25%]" rotulo="Medalhas" valor={`${d.gold} · ${d.silver} · ${d.bronze}`} detalhe="ouro · prata · bronze" />
        <Bloco className="w-[48.25%]" quente rotulo="Desafio cumprido" valor={`${d.hits} ${d.hits === 1 ? 'semana' : 'semanas'}`} detalhe="a casa cumpriu o desafio" />
      </Blocos>
      {d.members?.length ? (
        <Grupo rotulo="Moradores" nota="Só apelido, título e nível. Ninguém vê tarefas, compras ou contas, e não dá para adicionar ninguém.">
          {d.members.map((m, i) => {
            const L = nivelDe(m.total || 0);
            return (
              <View key={i} className="min-h-toque flex-row items-center gap-3 px-4 py-2" accessible accessibilityLabel={`${m.name}, nível ${L.n}`}>
                <Avatar nome={m.name} tamanho={32} borda={bordaDeFora(m.border, L.n)} parado />
                <View className="flex-1">
                  <Texto numberOfLines={1}>{m.name}</Texto>
                  <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                    {m.title || L.nome}
                  </Texto>
                </View>
                <Texto estilo="detalhe" tom="suave">{`Nível ${L.n}`}</Texto>
              </View>
            );
          })}
        </Grupo>
      ) : null}
    </>
  );
}
function PaginaLigas() {
  const { D } = useRanking(true);
  const ctx = useCtxCasa();
  const base: Pick<Ranking, 'league' | 'best' | 'reached' | 'since' | 'marks'> = D ?? { league: ctx?.info.liga ?? 0, best: ctx?.info.liga ?? 0, reached: null };
  return (
    <>
      <Grupo nota="Passou da marca de pontos por morador no mês, a casa sobe na hora, e ninguém cai durante o mês. No dia 1, todas voltam para o Bronze; a moldura de cada liga conquistada fica.">
        {trilha(base, curto).map(l => (
          <View key={l.i} className="min-h-toque flex-row items-center gap-3 px-4 py-2" accessible accessibilityLabel={`${l.nome}: ${l.sub}`}>
            <Escudo liga={l.i} estado={l.estado} tamanho={30} />
            <View className="flex-1">
              <Texto className={l.aqui ? 'font-semi' : undefined} tom={l.estado === 'bloqueada' ? 'suave' : l.aqui ? 'destaque' : 'normal'}>
                {l.nome}
              </Texto>
              <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                {l.sub}
              </Texto>
            </View>
          </View>
        ))}
      </Grupo>
    </>
  );
}

/* ---------- a missão em dupla ---------- */
function PaginaDupla({ aoPronto }: { aoPronto: () => void }) {
  const ctx = useCtxCasa();
  const { dados } = useDados();
  const { m, propor, cancelar, responder } = useDupla();
  const aviso = useAviso();
  const [kind, setKind] = useState<'each' | 'sum'>('each');
  const [alvo, setAlvo] = useState<number>(5);
  const [quem, setQuem] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  if (!ctx) return null;
  if (m) return <CartaoDupla ctx={ctx} m={m} cancelar={cancelar} responder={responder} cs={dados.conclusoes} />;
  const livres = livresParaMissao(ctx, dados.missoes);
  const escolhido = quem ?? (livres.length === 1 ? livres[0].user_id : null);
  const enviar = () => {
    if (!escolhido) return setErro('Escolha com quem vai ser a missão.');
    const desfazer = propor({ kind, target: alvo, partner: escolhido });
    aviso(`Missão enviada para ${nomeDe(ctx, escolhido)}`, { desfazer });
    aoPronto();
  };
  return (
    <>
      <Rotulo>Missão</Rotulo>
      <Segmentado
        rotulo="Missão"
        opcoes={[
          ['each', 'Tarefas cada'],
          ['sum', 'Pontos juntos'],
        ]}
        valor={kind}
        aoMudar={k => {
          setKind(k);
          setAlvo(DUO_OPCOES[k][1]);
        }}
      />
      <View className="h-5" />
      <Rotulo>{kind === 'each' ? 'Tarefas para cada um' : 'Pontos somando os dois'}</Rotulo>
      <Fichas rotulo="Quanto" opcoes={DUO_OPCOES[kind].map(v => [v, kind === 'each' ? `${v} tarefas` : `${v} pts`] as [number, string])} valor={alvo} aoTocar={setAlvo} />
      <View className="h-5" />
      <Rotulo>Com quem</Rotulo>
      {livres.length ? (
        <Fichas
          rotulo="Com quem"
          opcoes={livres.map(x => [x.user_id, x.display_name] as [string, string])}
          valor={escolhido}
          aoTocar={v => {
            setQuem(v);
            setErro(null);
          }}
        />
      ) : (
        <Texto tom="suave">Todo mundo da casa já tem uma missão nesta semana.</Texto>
      )}
      {erro ? (
        <Texto estilo="detalhe" tom="atrasado" className="mt-2 px-2">
          {erro}
        </Texto>
      ) : null}
      <Texto estilo="detalhe" tom="suave" className="mb-6 mt-4 px-2">
        {`Vale até domingo, a partir de quando ${escolhido ? nomeDe(ctx, escolhido) : 'a outra pessoa'} topar. Cumprida, cada um ganha ${DUO_BONUS} pts.`}
      </Texto>
      <Botao titulo="Propor missão" onPress={enviar} disabled={!livres.length} />
    </>
  );
}
function CartaoDupla({
  ctx,
  m,
  cancelar,
  responder,
  cs,
}: {
  ctx: CtxCasa;
  m: Missao;
  cancelar: (m: Missao) => void;
  responder: (m: Missao, sim: boolean) => void;
  cs: Parameters<typeof progressoDaMissao>[1];
}) {
  const minha = m.created_by === ctx.eu,
    outra = minha ? m.partner : m.created_by,
    nome = nomeDe(ctx, outra);
  if (m.status === 'open')
    return (
      <>
        <Grupo nota={minha ? `Esperando ${nome} topar.` : `+${DUO_BONUS} pts para cada um quando vocês cumprirem.`}>
          <Linha icone={Users} titulo={minha ? `Missão com ${nome}: ${textoDaMissao(m)}` : `${nome} chamou você para ${textoDaMissao(m)} nesta semana`} />
        </Grupo>
        {minha ? (
          <Botao titulo="Cancelar missão" tipo="contorno" onPress={() => cancelar(m)} />
        ) : (
          <View className="gap-3">
            <Botao titulo="Topar" onPress={() => responder(m, true)} />
            <Botao titulo="Agora não" tipo="contorno" onPress={() => responder(m, false)} />
          </View>
        )}
      </>
    );
  const p = progressoDaMissao(m, cs),
    feita = m.status === 'done',
    dia = (ctx.agora.getDay() + 6) % 7;
  const dois: [string, number][] = minha
    ? [
        [m.created_by, p.a],
        [m.partner, p.b],
      ]
    : [
        [m.partner, p.b],
        [m.created_by, p.a],
      ];
  return (
    <>
      {/* na seção Semana, abaixo da capa da semana: uma caixa com a linha de degradê, não outra capa */}
      <Grupo brilho rotulo="Missão em dupla" nota={'Conta o que cada um fez desde que a missão começou, sem as tarefas "Só eu". Cumprida, o bônus entra sozinho para os dois.'}>
        <View className="px-4 py-4">
          <Texto className="font-semi">{textoDaMissao(m)}</Texto>
          <Texto estilo="detalhe" tom={feita ? 'feito' : 'suave'} className="mb-3">
            {feita ? `Cumprida · +${DUO_BONUS} pts para cada um` : dia < 6 ? 'até domingo' : 'último dia'}
          </Texto>
          {m.kind === 'each' ? (
            dois.map(([u, v], i) => (
              <View key={u} className="mb-3">
                <View className="mb-1.5 flex-row items-center gap-2">
                  <Texto estilo="detalhe" className="flex-1">
                    {nomeDe(ctx, u)}
                  </Texto>
                  <Texto estilo="detalhe" tom="suave">{`${Math.min(v, m.target)} de ${m.target}`}</Texto>
                </View>
                <Barra pct={v / m.target} rotulo={`${nomeDe(ctx, u)}: ${v} de ${m.target} tarefas`} cor={i ? 'grafico-3' : 'grafico-1'} />
              </View>
            ))
          ) : (
            <View>
              <View className="mb-1.5 flex-row items-center gap-2">
                <Texto estilo="detalhe" className="flex-1" numberOfLines={1}>
                  {dois.map(([u, v]) => `${nomeDe(ctx, u)} ${v}`).join(' · ')}
                </Texto>
                <Texto estilo="detalhe" tom="suave">{`${Math.min(p.a + p.b, m.target)} de ${m.target}`}</Texto>
              </View>
              <Barra pct={(p.a + p.b) / m.target} rotulo={`${p.a + p.b} de ${m.target} pontos juntos`} />
            </View>
          )}
        </View>
        {!feita ? <Linha titulo="Desistir da missão" perigo aoTocar={() => cancelar(m)} /> : null}
      </Grupo>
    </>
  );
}

/* ---------- a sequência ---------- */
function PaginaSequencia() {
  const ctx = useCtxCasa();
  const seq = useSequencia();
  if (!ctx || !seq) return null;
  const falta = faltaParaRecuperar(ctx, ctx.eu, seq),
    usado = seq.usados.at(-1),
    rec = seq.recuperados.at(-1);
  return (
    <>
      <Capa className="mb-6">
        <View className="flex-row items-center gap-3">
          <Icone icone={Flame} cor="capa-texto" tamanho={28} />
          <Texto estilo="tituloGrande" className="text-capa-texto">
            {String(seq.n)}
          </Texto>
        </View>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
          {`${seq.n === 1 ? 'dia seguido' : 'dias seguidos'} fazendo algo na casa`}
        </Texto>
      </Capa>
      <Grupo rotulo="Dias livres" nota={`Cada semana em que a casa cumpre o desafio vale 1 dia livre, até ${LIVRES_MAX}. Num dia sem nada feito, ele é usado sozinho e a sequência continua.`}>
        <Linha
          titulo="Guardados"
          rotuloAcessivel={`${seq.livres} de ${LIVRES_MAX} dias livres guardados`}
          direita={
            <View className="flex-row gap-1">
              {Array.from({ length: LIVRES_MAX }, (_, i) => (
                <Icone key={i} icone={Shield} tamanho={20} cor={i < seq.livres ? 'grafico-1' : 'border'} />
              ))}
            </View>
          }
        />
        {usado ? <Linha titulo="Último usado" valor={curto(usado)} /> : null}
      </Grupo>
      <Grupo rotulo="Recuperar um dia" nota="Sem dia livre guardado, o dia perdido se recupera no dia seguinte com uma tarefa a mais (duas no dia). Vale um por semana.">
        <Linha
          titulo={falta ? `Ontem ficou sem tarefa: faça ${falta === 1 ? 'mais uma' : 'duas'} hoje` : rec ? 'Último recuperado' : 'Nenhum dia para recuperar'}
          valor={!falta && rec ? curto(rec) : undefined}
        />
      </Grupo>
    </>
  );
}

/* ---------- os combinados: o que os moradores combinaram dar em troca do saldo (no banco, a loja de prêmios) ---------- */
function PaginaLoja({ aoEditar }: { aoEditar: (p: Premio | null) => void }) {
  const ctx = useCtxCasa();
  const { dep } = usePode();
  const { L, erro, recarregar, pedir, decidir } = useLoja(true);
  const aviso = useAviso();
  const [enviando, setEnviando] = useState<string | null>(null);
  if (!ctx) return null;
  if (erro || !L)
    return erro ? (
      <Vazio icone={Gift} titulo="Os combinados não abriram" texto="Confira a internet e tente de novo." botao={{ titulo: 'Tentar de novo', aoTocar: () => void recarregar() }} />
    ) : (
      <Texto tom="suave" className="mt-6 text-center">
        Abrindo os combinados…
      </Texto>
    );
  const adm = !dep,
    saldo = L.balance;
  const espera = L.claims.filter(c => c.status === 'wait'),
    meus = espera.filter(c => c.user_id === ctx.eu),
    decidir_ = adm ? espera.filter(c => c.user_id !== ctx.eu) : [],
    ultimos = L.claims.filter(c => c.status === 'ok').slice(0, 5);
  const fazer = async (id: string, f: () => Promise<{ erro: string | null }>, ok: string) => {
    setEnviando(id);
    const r = await f();
    setEnviando(null);
    aviso(r.erro ?? ok);
  };
  const pedirPremio = async (p: Premio) => {
    setEnviando(p.id);
    const r = await pedir(p);
    setEnviando(null);
    if (r.erro) return aviso(r.erro);
    const c = r.data;
    aviso(c?.status === 'ok' ? `Trocado: “${p.title}”. Aproveite!` : `Pedido enviado: um responsável aprova “${p.title}”`, {
      desfazer: c?.id ? () => void decidir(c.id, false).then(x => aviso(x.erro ?? 'Pedido desfeito: os pontos voltaram')) : undefined,
    });
  };
  return (
    <>
      <Blocos>
        <Bloco className="w-full" quente rotulo="Saldo" valor={`${saldo} pts`} detalhe="para trocar pelo que a casa combinou. Trocar não tira o seu nível." />
      </Blocos>
      {decidir_.length || meus.length ? (
        <Grupo rotulo="Pedidos">
          {decidir_.map(c => (
            <View key={c.id} className="gap-3 px-4 py-3">
              <Texto>{`${nomeDe(ctx, c.user_id)} quer “${c.title}” · ${c.cost} pts`}</Texto>
              <View className="flex-row gap-2">
                <Botao pequeno titulo="Aprovar" className="flex-1" enviando={enviando === c.id} onPress={() => fazer(c.id, () => decidir(c.id, true), 'Pedido aprovado')} />
                <Botao pequeno tipo="contorno" titulo="Recusar" className="flex-1" onPress={() => fazer(c.id, () => decidir(c.id, false), 'Pedido recusado: os pontos voltaram')} />
              </View>
            </View>
          ))}
          {meus.map(c => (
            <Linha
              key={c.id}
              icone={Gift}
              titulo={`Você pediu “${c.title}”`}
              detalhe={adm ? undefined : 'esperando um responsável'}
              direita={<Botao pequeno tipo="contorno" titulo="Cancelar" enviando={enviando === c.id} onPress={() => fazer(c.id, () => decidir(c.id, false), 'Pedido cancelado: os pontos voltaram')} />}
            />
          ))}
        </Grupo>
      ) : null}
      {L.rewards.length ? (
        <Grupo
          rotulo="Combinados da casa"
          nota={`Vocês combinam entre si o que vale pontos; nada se compra no app. ${adm ? 'O seu pedido vale na hora. O de um dependente espera o seu ok; recusado, os pontos voltam.' : 'Um responsável aprova o pedido. Recusado, os pontos voltam.'}`}>
          {L.rewards.map(p => (
            <View key={p.id} className="min-h-toque flex-row items-center gap-2 px-4 py-2">
              <View className="flex-1">
                <Texto numberOfLines={2}>{p.title}</Texto>
                <Texto estilo="detalhe" tom="suave">{`${p.cost} pts`}</Texto>
              </View>
              {adm ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${p.title}`} onPress={() => aoEditar(p)} className="min-h-toque min-w-toque items-center justify-center">
                  <Icone icone={Pencil} tamanho={18} cor="muted-foreground" />
                </Pressable>
              ) : null}
              <Botao
                pequeno
                tipo={saldo >= p.cost ? 'principal' : 'contorno'}
                titulo={saldo >= p.cost ? 'Pedir' : `Faltam ${p.cost - saldo}`}
                disabled={saldo < p.cost}
                enviando={enviando === p.id}
                accessibilityLabel={`Pedir ${p.title} por ${p.cost} pontos`}
                onPress={() => pedirPremio(p)}
              />
            </View>
          ))}
        </Grupo>
      ) : (
        <Vazio
          icone={Handshake}
          titulo="Nenhum combinado ainda"
          texto={adm ? 'Combinem algo que a casa topa dar em troca de pontos, como escolher o filme de sexta. Nada se compra no app.' : 'Um responsável anota o que a casa combinou. Enquanto isso, os seus pontos ficam guardados.'}
          botao={adm ? { titulo: 'Anotar combinado', aoTocar: () => aoEditar(null) } : undefined}
        />
      )}
      {adm && L.rewards.length && L.rewards.length < 20 ? <Botao tipo="texto" icone={Plus} titulo="Novo combinado" className="mb-6 self-start" onPress={() => aoEditar(null)} /> : null}
      {ultimos.length ? (
        <Grupo rotulo="Últimas trocas">
          {ultimos.map(c => (
            <Linha key={c.id} titulo={c.title} detalhe={`${nomeDe(ctx, c.user_id)} · ${c.cost} pts`} />
          ))}
        </Grupo>
      ) : null}
    </>
  );
}
const PRECOS: [number, string][] = [
  [30, '30 pts'],
  [60, '60 pts'],
  [120, '120 pts'],
  [300, '300 pts'],
];
function PaginaPremio({ premio, aoPronto }: { premio: Premio | null; aoPronto: () => void }) {
  const { salvar, tirar } = useLoja(true);
  const aviso = useAviso();
  const [titulo, setTitulo] = useState(premio?.title ?? '');
  const [custo, setCusto] = useState(String(premio?.cost ?? 60));
  const [erro, setErro] = useState<{ k: 't' | 'c'; m: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const n = Math.round(Number(custo.replace(/\D/g, '')));
  const ok = async () => {
    if (!titulo.trim()) return setErro({ k: 't', m: 'Escreva o combinado, como “Pizza no sábado”.' });
    if (!(n >= 10 && n <= 5000)) return setErro({ k: 'c', m: 'Escolha um preço de 10 a 5000 pontos.' });
    setEnviando(true);
    const r = await salvar({ id: premio?.id, title: titulo.trim().slice(0, 60), cost: n });
    setEnviando(false);
    if (r.erro) return aviso(r.erro);
    aviso(premio ? 'Combinado salvo' : 'Combinado anotado');
    aoPronto();
  };
  const del = async () => {
    if (!premio) return;
    const r = await tirar(premio);
    aviso(r.erro ?? 'Combinado excluído');
    if (!r.erro) aoPronto();
  };
  return (
    <>
      <Campo
        rotulo="O que a casa combinou"
        value={titulo}
        onChangeText={t => {
          setTitulo(t);
          setErro(null);
        }}
        maxLength={60}
        placeholder="Ex.: escolher o filme de sexta"
        erro={erro?.k === 't' ? erro.m : null}
      />
      <Rotulo>Preço</Rotulo>
      <Fichas
        rotulo="Preço"
        opcoes={PRECOS}
        valor={PRECOS.some(([v]) => v === n) ? n : null}
        aoTocar={v => {
          setCusto(String(v));
          setErro(null);
        }}
      />
      <View className="h-3" />
      <Campo
        rotulo="Ou outro preço, em pontos"
        value={custo}
        onChangeText={t => {
          setCusto(t.replace(/\D/g, ''));
          setErro(null);
        }}
        keyboardType="number-pad"
        maxLength={4}
        erro={erro?.k === 'c' ? erro.m : null}
      />
      <Texto estilo="detalhe" tom="suave" className="mb-6 px-2">
        Uma tarefa vale 10 pontos (15 no prazo). 60 pts ≈ 4 tarefas.
      </Texto>
      <Botao titulo="Salvar combinado" enviando={enviando} onPress={ok} />
      {premio ? <Botao tipo="perigo" titulo="Excluir combinado" className="mt-3" onPress={del} /> : null}
    </>
  );
}

/* ---------- a semana passada ---------- */
function PaginaSemana() {
  const ctx = useCtxCasa();
  const { dados } = useDados();
  useSemanas();
  if (!ctx) return null;
  const s = semanaPassada(ctx, dados.idas);
  if (!s) return <Vazio icone={CalendarCheck} titulo="Nada na semana passada" texto="Quando a casa concluir tarefas, o resumo da semana aparece aqui toda segunda." />;
  return (
    <>
      <Capa className="mb-6">
        <Texto estilo="rotulo" className="text-capa-texto opacity-80">{`Semana de ${curto(s.ls)}`}</Texto>
        <Texto estilo="tituloGrande" className="mt-1 text-capa-texto">{`${s.total} pts`}</Texto>
        <Texto estilo="detalhe" className="mb-3 text-capa-texto opacity-80">
          {s.batida ? `Desafio de ${s.meta} cumprido!` : `de ${s.meta} do desafio · ${s.n} ${s.n === 1 ? 'tarefa' : 'tarefas'}`}
        </Texto>
        <Barra pct={s.total / (s.meta || 1)} rotulo={`${s.total} de ${s.meta} pontos`} sobreCapa />
        {s.premio ? (
          <Texto estilo="detalhe" className="mt-3 font-semi text-capa-texto">
            {s.premio}
          </Texto>
        ) : null}
      </Capa>
      {s.por.length > 1 ? (
        <Grupo rotulo="Quem fez">
          {s.por.map(r => (
            <View key={r.m.user_id} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
              <Avatar nome={r.m.display_name} tamanho={28} foto={r.m.photo} emoji={r.m.avatar} borda={r.m.border} />
              <Texto className="flex-1" numberOfLines={1}>
                {r.m.user_id === ctx.eu ? 'Você' : r.m.display_name}
              </Texto>
              <Texto estilo="detalhe" tom="suave">{`${r.p} pts`}</Texto>
            </View>
          ))}
        </Grupo>
      ) : null}
      
      {s.maisFeita ? (
        <Grupo rotulo="A mais feita">
          <Linha icone={Trophy} titulo={s.maisFeita[0]} valor={`${s.maisFeita[1]}×`} />
        </Grupo>
      ) : null}
      {s.destaques.length ? (
        <Grupo rotulo="Destaques">
          {s.destaques.map(d => (
            <Linha key={d} titulo={d} />
          ))}
        </Grupo>
      ) : null}
    </>
  );
}

/* a linha "Pontos e prêmios" da Casa usa o mesmo valor dos Combinados (rewardsVal do PWA) */
export function useValorDosPontos() {
  const ctx = useCtxCasa();
  const { solo } = useJogo();
  const { dep } = usePode();
  const { L } = useLoja(!solo);
  return ctx ? valorDaLoja(L, ctx.eu, dep) : '';
}
