/* Os blocos do fim do Hoje (você primeiro, a casa depois): Amanhã (depois das 20h), o Próximo passo, a linha da casa e o
   Editar Hoje. As regras moram em src/dados/regras/amanha.ts e passo.ts; o que a pessoa liga, em src/dados/telas.ts. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { BarChart3, CalendarDays, ChevronRight, CircleDashed, Flame, Gift, House, Moon, Share2, Trophy, Wallet, X } from 'lucide-react-native';

import { useAbrirAnotar } from '@/components/Anotar';
import { Avatar } from '@/components/Avatar';
import { AvatarCasa } from '@/components/casa/AvatarCasa';
import { Escudo } from '@/components/casa/Escudo';
import { AcaoNoPe, Anel, Barra, Botao, Divisoria, FioDoAlto, Grupo, Icone, Linha, LinhaChave, LinhaItem, Segmentado, SetaQueGira, Texto, abrindo, useAviso } from '@/components/ui';
import { avisosNoAparelho, useAvisos } from '@/dados/avisos';
import { useCtxCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { useDicas } from '@/dados/dicas';
import { chamarFuncao, gravarLinha } from '@/dados/fila';
import { usePerfil } from '@/dados/perfil';
import { usePremio } from '@/dados/premios';
import { barraDaSurpresa, GIFT_BORDERS, GIFT_GOAL } from '@/dados/regras/perfil';
import { VIDEOS_DA_SURPRESA } from '@/dados/regras/premios';
import { mostraAmanha, montarAmanha } from '@/dados/regras/amanha';
import { ehMinha } from '@/dados/regras/hoje';
import { permDe } from '@/dados/regras/acesso';
import { ehHabito } from '@/dados/regras/habitos/base';
import { PASSOS_FORA, primeirosPassos, type Meta, type PrimeiroPasso } from '@/dados/regras/boasvindas';
import { chaveMetas } from '@/dados/boasvindas';
import { faltaEmTarefas, haQuanto, inicioDaSemana, jogoComecou, naCasa, nomeDaLiga, placar, tarefasQueFaltam } from '@/dados/regras/casa';
import { useLugarNaLiga } from '@/dados/liga';
import { semanaPassada } from '@/dados/regras/pontos';
import { useSequencia } from '@/dados/pontos';
import { useSino } from '@/components/SinoCtx';
import { novaEtapa, paraMarcar, PP_FECHADO, PP_FIM, progressoDaTrilha, ROTA_DO_PASSO, STEP_BORDER, trilha, type AcaoPasso } from '@/dados/regras/passo';
import { BLOCOS_HOJE, DENTRO_DO_HOJE } from '@/dados/regras/telas';
import { useTela } from '@/dados/telas';
import { gravar, ler } from '@/lib/guardado';
import { diaLocal, hojeStr, nomeMes, somarDias, somarMeses } from '@/lib/datas';

/* ---------- A surpresa do dia no Hoje (Gus, 01/11: "deixar a surpresa do dia mais visível, de fácil acesso, pro usuário saber
   que existe"): uma linha nos atalhos, com o estado à direita (quantos vídeos, os pontos, pronta ou amanhã); abre Seu perfil › Bordas.
   Some sem os pontos (a surpresa é do jogo) e quando a pessoa já tem todas as bordas da surpresa ---------- */
export function LinhaDaSurpresa() {
  const { dados } = useDados();
  const { ctx } = usePerfil();
  const premio = usePremio();
  const router = useRouter();
  const jogo = !(dados.perfil.ocultos || []).includes('game');
  const g = ctx?.presente;
  if (!jogo || !ctx || !g || g.owned.length >= GIFT_BORDERS.length) return null;
  const B = barraDaSurpresa(ctx);
  const doVideo = premio.modo === 'video';
  const pts = doVideo ? 0 : B.pts + (premio.modo === 'plus' ? Math.round((premio.videos * GIFT_GOAL) / VIDEOS_DA_SURPRESA) : 0);
  const pronta = !B.abriuHoje && (doVideo ? premio.videos >= VIDEOS_DA_SURPRESA : pts >= GIFT_GOAL);
  const valor = B.abriuHoje ? 'amanhã tem outra' : pronta ? 'pronta para abrir' : doVideo ? `${premio.videos} de ${VIDEOS_DA_SURPRESA} vídeos` : `${Math.min(pts, GIFT_GOAL)} de ${GIFT_GOAL}`;
  return <Linha icone={Gift} titulo="Surpresa do dia" valor={valor} aoTocar={() => router.navigate('/eu/perfil/bordas')} />;
}

/* ---------- Amanhã, depois das 20h: a linha abre ali mesmo (o app novo ainda não tem Tarefas › Dia) ---------- */
export function BlocoAmanha() {
  const { dados, eu } = useDados();
  const [aberto, setAberto] = useState(false);
  const a = useMemo(() => (eu ? montarAmanha(dados, eu, hojeStr()) : null), [dados, eu]);
  if (!a || !mostraAmanha(a, new Date().getHours())) return null;
  const ICONE = { tarefa: CircleDashed, compromisso: CalendarDays, conta: Wallet } as const;
  return (
    <Grupo>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: aberto }}
        accessibilityLabel={`Amanhã: ${a.resumo}`}
        onPress={() => setAberto(v => !v)}
        className="min-h-toque flex-row items-center gap-3 px-4 py-3 active:bg-accent">
        <Icone icone={Moon} tamanho={20} cor="destaque" />
        <View className="flex-1">
          <Texto className="font-semi">Amanhã</Texto>
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {a.resumo}
          </Texto>
        </View>
        <SetaQueGira aberta={aberto} />
      </Pressable>
      {aberto ? abrindo(a.itens.map(i => <LinhaItem key={i.id} titulo={i.titulo} detalhe={[i.detalhe]} icone={ICONE[i.tipo]} />)) : null}
    </Grupo>
  );
}

/* ---------- Primeiros passos (casa nova neste aparelho): até 3, das respostas do começo, logo abaixo do resumo do dia ----------
   Somem ao completar os 3 (uma vez feitos, não voltam) ou no Dispensar, nunca por tempo. Enquanto aparecem, o Próximo passo e a
   linha da casa esperam (welcomeOn do PWA: não há o que medir ainda).
   O Dispensar e o fim ficam também na conta (a chave PASSOS_FORA, pelo useDicas): antes só no aparelho, e o bloco voltava quando o
   navegador limpava o guardado ou noutro aparelho (Gus, 02/11). Até a conta e o aparelho serem lidos, nada aparece (sem piscar) */

export function usePrimeirosPassos() {
  const { dados, eu, casaId } = useDados();
  const kM = casaId ? chaveMetas(casaId) : '',
    kV = `homya-boasvindas-${casaId}`;
  const [metas, setMetas] = useState<Meta[] | null>(null);
  const [visto, setVisto] = useState(true);
  const dicas = useDicas();
  useEffect(() => {
    if (!casaId) return;
    ler<Meta[] | null>(kM, null).then(setMetas);
    ler<boolean>(kV, false).then(setVisto);
  }, [casaId, kM, kV]);
  const xs = useMemo<PrimeiroPasso[]>(() => {
    if (!metas || !eu) return [];
    const m = dados.membros.find(x => x.user_id === eu);
    const ocultos = dados.perfil.ocultos || [];
    return primeirosPassos(metas, {
      sozinho: dados.casa.sozinho || dados.membros.length < 2,
      dinheiro: permDe(m, 'bills') && !ocultos.includes('bills'),
      compras: permDe(m, 'shop'),
      habitos: !ocultos.includes('goals'),
      tem: {
        tarefas: dados.tarefas.length > 0 || dados.conclusoes.length > 0,
        compras: dados.compras.length + dados.idas.length > 0,
        contas: dados.contas.length > 0,
        gastos: dados.gastos.length > 0,
        agenda: dados.compromissos.length > 0,
        habito: dados.habitos.some(g => g.created_by === eu && g.kind !== 'meta'),
        juntar: dados.objetivos.some(g => g.created_by === eu && g.kind === 'save'),
        meta: dados.habitos.some(g => g.created_by === eu && g.kind === 'meta'),
      },
    });
  }, [metas, eu, dados]);
  const todos = xs.length > 0 && xs.every(x => x.feito);
  /* feito uma vez, não volta: apagar a tarefa depois não reabre os passos */
  const naConta = !dicas.mostra(PASSOS_FORA);
  const { marcar } = dicas;
  useEffect(() => {
    if (todos && !visto) (setVisto(true), gravar(kV, true), marcar(PASSOS_FORA));
  }, [todos, visto, kV, marcar]);
  const dispensar = () => (setVisto(true), gravar(kV, true), marcar(PASSOS_FORA));
  return visto || naConta || !xs.length || todos ? null : { xs, dispensar };
}

export function PrimeirosPassos({ p }: { p: { xs: PrimeiroPasso[]; dispensar: () => void } }) {
  const anotar = useAbrirAnotar();
  const router = useRouter();
  const feitos = p.xs.filter(x => x.feito).length;
  return (
    <View className="mb-6">
      <Divisoria titulo={`Primeiros passos · ${feitos} de ${p.xs.length}`} />
      <Grupo className="mb-0">
        {p.xs.map(x => (
          <LinhaItem
            key={x.k}
            titulo={x.titulo}
            feito={x.feito}
            detalhe={[x.feito ? 'feito' : x.ex ? `ex.: ${x.ex}` : '']}
            seta={!x.feito}
            rotuloConcluir={x.titulo}
            /* o passo com exemplo abre o Anotar com o exemplo, pronto para trocar; sem exemplo, o lugar certo */
            aoTocar={x.feito ? undefined : () => (x.ex ? anotar(x.ex) : router.navigate(x.k === 'juntar' ? '/plano' : x.k === 'grande' ? '/metas?nova=1' : '/eu'))}
            rotuloTocar={x.ex ? `${x.titulo}: abrir o Anotar com "${x.ex}"` : x.titulo}
          />
        ))}
      </Grupo>
      <AcaoNoPe titulo="Dispensar os primeiros passos" aoTocar={p.dispensar} />
    </View>
  );
}

/* ---------- a linha da casa: a porta da Casa, com o prêmio (ou a meta) e a barra da semana ---------- */
export function LinhaDaCasa() {
  const { dados } = useDados();
  const ctx = useCtxCasa();
  const router = useRouter();
  const lugar = useLugarNaLiga();
  if (!ctx) return null;
  const jogo = !(dados.perfil.ocultos || []).includes('game');
  // o placar só depois da primeira tarefa feita na casa; antes, a linha diz o que a Casa é (avaliação de iniciantes, 30/10)
  const P = jogo && jogoComecou(ctx) ? placar(ctx) : null;
  const nome = dados.casa.nome || 'Casa';
  const premio = ctx.info.premio;
  const faltam = P ? faltaEmTarefas(tarefasQueFaltam(ctx, P.falta)) : '';
  // o que a linha diz (houseLineTxt do PWA): o prêmio e quanto falta, em tarefas; sem prêmio, a meta da semana; sem pontos, o que a Casa tem
  const meta = !P
    ? null
    : !premio
      ? `Desafio da semana: ${P.total} de ${P.meta} pts${P.falta ? ` · ${faltam}` : ''}`
      : ctx.info.modoPremio === 'winner'
        ? `Prêmio: ${premio} · para quem fizer mais pts`
        : P.falta
          ? `Prêmio: ${premio} · ${faltam}`
          : `Prêmio liberado: ${premio}`;
  const sobre = meta ? null : ctx.membros.length > 1 ? 'Tarefas, compras e cômodos de todos' : 'Lista de compras, cômodos e convidar quem mora com você';
  return (
    <Grupo rotulo="Casa">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Abrir a Casa: ${nome}${meta ? `. ${meta}` : ''}`}
        onPress={() => router.navigate('/casa')}
        className="min-h-toque flex-row items-center gap-3 px-4 py-3 active:bg-accent">
        <AvatarCasa avatar={ctx.info.avatar} moldura={ctx.info.moldura} tamanho={36} />
        <View className="flex-1 gap-1">
          <Texto className="font-semi" numberOfLines={1}>
            {nome}
          </Texto>
          {meta ? (
            <>
              <Texto estilo="detalhe" tom="suave" numberOfLines={2}>
                {meta}
              </Texto>
              <Barra pct={P!.total / (P!.meta || 1)} rotulo={`${P!.total} de ${P!.meta} pontos`} cor="grafico-2" />
              {/* (Gus, 01/11) a liga na linha da casa, com o escudo pequeno */}
              {lugar && ctx.info.liga != null ? (
                <View className="mt-1 flex-row items-center gap-1.5">
                  <Escudo liga={ctx.info.liga} tamanho={14} />
                  <Texto estilo="detalhe" tom="suave" numberOfLines={1}>{`${lugar}º na Liga ${nomeDaLiga(ctx.info.liga)}`}</Texto>
                </View>
              ) : null}
            </>
          ) : sobre ? (
            <Texto estilo="detalhe" tom="suave" numberOfLines={2}>
              {sobre}
            </Texto>
          ) : null}
        </View>
        <Icone icone={ChevronRight} tamanho={18} cor="muted-foreground" />
      </Pressable>
    </Grupo>
  );
}

/* ---------- Sua semana: no lugar da linha da casa, para quem mora sozinho(a) ou escolheu "O que é meu" (hojeSemanaHtml do PWA) ----------
   A sequência (com 2 dias ou mais) ou as tarefas feitas na semana; abre Sua semana */
export function SuaSemana() {
  const { dados, eu } = useDados();
  const seq = useSequencia();
  const router = useRouter();
  const ws = inicioDaSemana(hojeStr());
  const n = dados.conclusoes.filter(c => c.user_id === eu && diaLocal(c.completed_at) >= ws).length;
  const sq = seq?.n ?? 0;
  const feitas = `${n} ${n === 1 ? 'tarefa feita' : 'tarefas feitas'}`;
  return (
    <>
      <Grupo rotulo="Sua semana">
        <LinhaItem
          icone={sq > 1 ? Flame : BarChart3}
          titulo={sq > 1 ? `Sequência de ${sq} dias` : feitas}
          detalhe={[sq > 1 ? `${feitas} nesta semana` : 'nesta semana']}
          seta
          aoTocar={() => router.navigate('/eu/semana')}
          rotuloTocar={`Abrir Sua semana: ${sq > 1 ? `sequência de ${sq} dias, ` : ''}${feitas}`}
        />
      </Grupo>
    </>
  );
}

/* ---------- Na casa: com "O que é meu", embaixo da Sua semana, a casa a par (naCasaHtml do PWA) ----------
   O que alguém fez por último (abre o sino) e a Casa; sem meta, prêmio nem Liga aqui: ficam na Casa */
export function NaCasa() {
  const { dados } = useDados();
  const ctx = useCtxCasa();
  const sino = useSino();
  const router = useRouter();
  const lugar = useLugarNaLiga();
  if (!ctx) return null;
  const jogo = !(dados.perfil.ocultos || []).includes('game');
  const e = naCasa(ctx, { compras: dados.compras, pagamentos: dados.pagamentos, contas: dados.contas, recados: dados.recados }, jogo).find(x => x.tipo !== 'voto');
  return (
    <Grupo rotulo="Na casa">
      {e ? <Linha titulo={e.texto} valor={haQuanto(e.quando, new Date())} aoTocar={sino.abrir} /> : null}
      {/* (Gus, 01/11) a posição na liga como valor da linha da casa, a um toque */}
      <Linha icone={House} titulo={dados.casa.nome || 'Casa'} valor={lugar && ctx.info.liga != null ? `${lugar}º na Liga ${nomeDaLiga(ctx.info.liga)}` : undefined} aoTocar={() => router.navigate('/casa')} />
    </Grupo>
  );
}

/* ---------- resumos de uma vez, no fim do Hoje (summaryLine e mesHomeLine do PWA): somem no X ----------
   o da semana passada na segunda, para quem mora junto e vê a casa toda; o do mês nos dias 1 a 5 */
export function ResumosDeUmaVez({ casaToda }: { casaToda: boolean }) {
  const { dados, eu, casaId } = useDados();
  const ctx = useCtxCasa();
  const router = useRouter();
  const hoje = hojeStr();
  const mes = somarMeses(hoje.slice(0, 8) + '01', -1);
  const kS = `homya-resumo-${casaId}-${ctx ? somarDias(inicioDaSemana(hoje), -7) : ''}`,
    kM = `homya-mes-${eu}-${mes}`;
  const [vistos, setVistos] = useState<Record<string, boolean>>({});
  useEffect(() => {
    Promise.all([ler<boolean>(kS, false), ler<boolean>(kM, false)]).then(([a, b]) => setVistos({ [kS]: a, [kM]: b }));
  }, [kS, kM]);
  const dispensar = (k: string) => (setVistos(v => ({ ...v, [k]: true })), gravar(k, true));
  const jogo = !(dados.perfil.ocultos || []).includes('game');
  const sp = casaToda && jogo && ctx && new Date().getDay() === 1 && vistos[kS] === false ? semanaPassada(ctx, dados.idas) : null;
  const nMes = +hoje.slice(8, 10) <= 5 && vistos[kM] === false ? dados.conclusoes.filter(c => c.user_id === eu && diaLocal(c.completed_at).slice(0, 8) === mes.slice(0, 8)).length : 0;
  if (!sp && !nMes) return null;
  const linha = (icone: typeof Trophy, titulo: string, detalhe: string, abrir: () => void, k: string) => (
    <View className="min-h-toque flex-row items-center">
      <View className="flex-1">
        <LinhaItem icone={icone} titulo={titulo} detalhe={[detalhe]} aoTocar={abrir} />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Dispensar ${titulo}`} onPress={() => dispensar(k)} hitSlop={8} className="min-h-toque min-w-toque items-center justify-center pr-2">
        <Icone icone={X} tamanho={16} cor="muted-foreground" />
      </Pressable>
    </View>
  );
  const nome = nomeMes(mes);
  return (
    <>
      <Grupo>
        {sp ? linha(Trophy, 'Resumo da semana passada', `${sp.batida ? 'Desafio cumprido' : 'Desafio não cumprido'}: ${sp.total} de ${sp.meta} pts`, () => router.navigate('/casa'), kS) : null}
        {nMes ? linha(BarChart3, `Seu ${nome}`, `${nMes} ${nMes === 1 ? 'tarefa' : 'tarefas'} e o que mais mudou`, () => router.navigate({ pathname: '/eu/semana', params: { periodo: 'mes' } }), kM) : null}
      </Grupo>
    </>
  );
}

/* ---------- convite na hora em que faz sentido (passInviteHtml do PWA): sozinho na casa, sem ter dito que mora sozinho(a),
   depois da primeira tarefa da casa. Uma vez por casa: tocar ou fechar some ---------- */
export function PassarParaAlguem() {
  const { dados, eu, casaId } = useDados();
  const [visto, setVisto] = useState(true);
  const k = `homya-passar-${casaId}`;
  useEffect(() => void ler<boolean>(k, false).then(setVisto), [k]);
  const convite = dados.casa.convite;
  const t = dados.tarefas.find(x => !x.private && x.created_by === eu && x.status === 'open');
  if (visto || !t || !convite || dados.membros.length > 1 || dados.casa.sozinho) return null;
  const fechar = () => (setVisto(true), gravar(k, true));
  const passar = () => {
    fechar();
    const url = `https://homya.app/?convite=${encodeURIComponent(convite)}`;
    Share.share({ message: `Te passei “${t.title}” no Homya. Entra na nossa casa: ${url}`, url, title: 'Convite para o Homya' }).catch(() => {});
  };
  return (
    <Grupo>
      <View className="min-h-toque flex-row items-center">
        <View className="flex-1">
          <LinhaItem icone={Share2} titulo={`Passar “${t.title}” para alguém?`} detalhe={['Convide quem mora com você']} aoTocar={passar} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Agora não" onPress={fechar} hitSlop={8} className="min-h-toque min-w-toque items-center justify-center pr-2">
          <Icone icone={X} tamanho={16} cor="muted-foreground" />
        </Pressable>
      </View>
    </Grupo>
  );
}

/* ---------- o Próximo passo: um passo por vez, com "Me mostre"; ao terminar, a borda Estreia ---------- */
export function ProximoPasso() {
  const { dados, eu, casaId, doBanco, mudar } = useDados();
  const { usarBorda } = usePerfil();
  const avisos = useAvisos();
  const abrirAnotar = useAbrirAnotar();
  const router = useRouter();
  const aviso = useAviso();
  /* esconder fica no aparelho e na conta (PP_FECHADO); o fim da trilha também vai para a conta (PP_FIM): o "Próximos passos
     concluídos" aparece uma vez só, na hora em que o último passo é feito, e nunca mais (Gus, 02/11: voltava de vez em quando,
     porque o visto morava só no aparelho e piscava enquanto era lido) */
  const kEsc = `homya-pp-${casaId}`,
    kCel = `homya-pp-cel2-${casaId}`;
  const [escondido, setEscondido] = useState<boolean | null>(null);
  const [celVista, setCelVista] = useState(false);
  const [acabouAgora, setAcabouAgora] = useState(false);
  const dicas = useDicas();
  const fechadoNaConta = !dicas.mostra(PP_FECHADO),
    fimNaConta = !dicas.mostra(PP_FIM),
    marcarVisto = dicas.marcar;
  useEffect(() => {
    ler<boolean>(kEsc, false).then(setEscondido);
    ler<boolean>(kCel, false).then(setCelVista);
  }, [kEsc, kCel]);

  const eus = dados.membros.find(m => m.user_id === eu);
  const ocultos = dados.perfil.ocultos || [];
  const guias = dados.perfil.guias || [];
  const xs = useMemo(
    () =>
      trilha({
        conclusoes: dados.conclusoes.filter(c => c.user_id === eu).length,
        tarefas: dados.tarefas.filter(t => t.created_by === eu).length,
        compras: dados.compras.length + dados.idas.length,
        membros: dados.membros.length,
        sozinho: dados.casa.sozinho,
        contasDaCasa: eus?.role === 'dependent' || ocultos.includes('bills') ? null : dados.contas.length > 0,
        habitos: ocultos.includes('goals') ? null : dados.habitos.filter(g => g.created_by === eu && ehHabito(g)).length,
        avisos: !avisosNoAparelho || avisos.estado === 'indisponivel' || avisos.estado === 'carregando' ? null : avisos.estado === 'ligado',
        guias,
        aparencia: false,
      }),
    [dados, eu, eus?.role, ocultos, guias, avisos.estado],
  );

  /* o passo feito agora vai para a conta (vale no PWA também) e, com todos feitos, a etapa sobe: a borda Estreia */
  const novos = paraMarcar(xs, guias).join(',');
  const etapa = doBanco && eus ? novaEtapa(xs, eus.steps_stage) : null;
  useEffect(() => {
    if (!doBanco || !novos || !casaId) return;
    const ids = novos.split(',');
    mudar(d => ({ ...d, perfil: { ...d.perfil, guias: [...new Set([...(d.perfil.guias || []), ...ids])] } }));
    ids.forEach(id => chamarFuncao('mark_guide_done', { p_id: id }, casaId));
  }, [novos, doBanco, casaId, mudar]);
  useEffect(() => {
    if (!etapa || !eu || !casaId) return;
    mudar(d => ({ ...d, membros: d.membros.map(m => (m.user_id === eu ? { ...m, steps_stage: etapa } : m)) }));
    gravarLinha('members', { user_id: eu, household_id: casaId }, { patch: { steps_stage: etapa } }, casaId);
    if (fimNaConta) return;
    marcarVisto(PP_FIM);
    setAcabouAgora(true);
    aviso('Próximos passos concluídos! Borda Estreia liberada.');
  }, [etapa, eu, casaId, mudar, aviso, fimNaConta, marcarVisto]);
  /* quem já terminou antes desta versão: o fim vai para a conta sem comemorar de novo */
  const terminou = (eus?.steps_stage || 0) >= 2;
  useEffect(() => {
    if (terminou && doBanco && !fimNaConta && !acabouAgora) marcarVisto(PP_FIM);
  }, [terminou, doBanco, fimNaConta, acabouAgora, marcarVisto]);

  if (escondido !== false || fechadoNaConta || !eus) return null;
  const marcar = (id: string) => {
    if (guias.includes(id) || !casaId) return;
    mudar(d => ({ ...d, perfil: { ...d.perfil, guias: [...(d.perfil.guias || []), id] } }));
    chamarFuncao('mark_guide_done', { p_id: id }, casaId);
  };
  const esconder = (k: string, set: (v: boolean) => void, chave: string) => {
    set(true);
    gravar(k, true);
    marcarVisto(chave);
  };
  const cabeca = (titulo: string) => (
    <Divisoria titulo={titulo} />
  );

  if (terminou) {
    if (celVista || !acabouAgora) return null;
    const usando = eus.border === STEP_BORDER;
    return (
      <View className="mb-6">
        {cabeca('Próximo passo')}
        <View className="flex-row items-center gap-3 overflow-hidden rounded-[20px] bg-card px-4 py-3">
          <FioDoAlto />
          <Avatar nome={eus.display_name} foto={eus.photo} emoji={eus.avatar} borda={STEP_BORDER} tamanho={40} />
          <View className="flex-1">
            <Texto className="font-semi">Próximos passos concluídos!</Texto>
            <Texto estilo="detalhe" tom="suave">
              A borda Estreia é sua.
            </Texto>
          </View>
          {usando ? null : <Botao titulo="Usar borda" pequeno tipo="contorno" onPress={() => (usarBorda(STEP_BORDER), aviso('Borda Estreia no seu avatar'))} />}
        </View>
        <AcaoNoPe titulo="Fechar" aoTocar={() => esconder(kCel, setCelVista, PP_FIM)} />
      </View>
    );
  }

  const { feitos, total } = progressoDaTrilha(xs),
    prox = xs.find(x => !x.feito);
  if (!prox) return null;
  const mostrar = (a: AcaoPasso) => {
    if (a === 'anotar') return abrirAnotar();
    const rota = ROTA_DO_PASSO[a];
    if (rota) return router.navigate(rota as Href);
    if (a === 'avisos') return avisos.mudar(true);
    /* o tema conta como visto ao abrir a página Aparência */
    marcar('pplook');
    router.navigate('/eu/aparencia');
  };
  return (
    <View className="mb-6">
      {cabeca('Próximo passo')}
      <View className="overflow-hidden rounded-[20px] bg-card px-4 py-3">
        <FioDoAlto />
        <View className="flex-row items-center gap-3">
          <Anel pct={feitos / total} rotulo={`${feitos} de ${total} passos`} tamanho={44} />
          <View className="flex-1">
            <Texto className="font-semi" numberOfLines={2}>
              {prox.titulo}
            </Texto>
            <Texto estilo="detalhe" tom="suave" numberOfLines={2}>
              {`${feitos} de ${total} · no fim, uma borda para a sua foto`}
            </Texto>
          </View>
        </View>
        <View className="mt-3 flex-row">
          <Botao titulo="Me mostre" pequeno tipo="contorno" onPress={() => mostrar(prox.acao)} />
        </View>
      </View>
      <AcaoNoPe titulo="Esconder o próximo passo" aoTocar={() => esconder(kEsc, setEscondido, PP_FECHADO)} />
      {/* o passo vale ao fechar a Aparência: marcado ao abrir, o último passo fechava a trilha e a janela sumia junto */}
    </View>
  );
}

/* ---------- Editar Hoje: "Editar" discreto no fim, como o Editar Resumo do Saúde; abre a página Editar Hoje ---------- */
export function EditarHoje() {
  const router = useRouter();
  return (
    <View className="mb-6 items-center">
      <Botao titulo="Editar" tipo="texto" pequeno onPress={() => router.push('/hoje/editar')} accessibilityLabel="Editar Hoje" />
    </View>
  );
}

/* a página Editar Hoje (rota /hoje/editar): o que aparece no seu Hoje, como nos Ajustes do iPhone; cada chave grava na hora */
export function ConteudoEditarHoje() {
  const { dados, eu } = useDados();
  const { ligado, trocar } = useTela('hoje');
  const m = dados.membros.find(x => x.user_id === eu);
  const varios = dados.membros.length > 1;
  const foco = ligado('foco', false);
  /* as contas só para quem vê Dinheiro; os hábitos, com a aba ligada */
  const dentro = DENTRO_DO_HOJE.filter(([k]) => (k === 'contas' ? permDe(m, 'bills') && !(dados.perfil.ocultos || []).includes('bills') : !(dados.perfil.ocultos || []).includes('goals')));
  return (
    <>
      <Grupo rotulo="Blocos">
        {BLOCOS_HOJE.map(([k, nome, padrao]) => (
          <LinhaChave key={k} titulo={nome} ligado={ligado(k, padrao)} aoMudar={v => trocar(k, v, padrao)} />
        ))}
      </Grupo>
      {dentro.length ? (
        <Grupo rotulo="Dentro de “Para hoje”" nota="Só muda para você, em todos os seus aparelhos. Nada é apagado.">
          {dentro.map(([k, nome, padrao]) => (
            <LinhaChave key={k} titulo={nome} ligado={ligado(k, padrao)} aoMudar={v => trocar(k, v, padrao)} />
          ))}
        </Grupo>
      ) : null}
      {/* focoEu do PWA (Ajustes › O Homya mostra primeiro): muda como o Hoje termina; morando sozinho(a), não se aplica */}
      {varios ? (
        <Grupo
          rotulo="O Homya mostra primeiro"
          nota={
            foco
              ? 'O Hoje termina na Sua semana, com o que acontece na casa numa linha embaixo. A Liga, o prêmio e a Casa inteira continuam a um toque.'
              : 'O Hoje termina na linha da casa, com o desafio e o prêmio da semana.'
          }>
          <View className="p-2">
            <Segmentado
              rotulo="O Homya mostra primeiro"
              opcoes={[
                ['eu', 'O que é meu'],
                ['casa', 'A casa toda'],
              ]}
              valor={foco ? 'eu' : 'casa'}
              aoMudar={v => trocar('foco', v === 'eu', false)}
            />
          </View>
        </Grupo>
      ) : null}
    </>
  );
}

/* ---------- Próximos dias (desligado por padrão: o lugar deles é Tarefas): quantas tarefas suas nos próximos 7 dias ---------- */
export function ProximosDias() {
  const { dados, eu } = useDados();
  const router = useRouter();
  const hoje = hojeStr(),
    ate = somarDias(hoje, 7);
  const n = eu ? dados.tarefas.filter(t => t.status === 'open' && t.due_date > hoje && t.due_date <= ate && ehMinha(t, eu, dados.membros)).length : 0;
  if (!n) return null;
  return (
    <Grupo>
      <LinhaItem icone={CalendarDays} titulo="Próximos dias" detalhe={[`${n} ${n === 1 ? 'tarefa' : 'tarefas'}`]} seta aoTocar={() => router.navigate('/tarefas')} />
    </Grupo>
  );
}

/* o bloco aparece? (padrão ligado; a escolha da pessoa vale nos dois apps) */
export function useBlocosDoHoje() {
  const { ligado } = useTela('hoje');
  return (k: string) => ligado(k, [...BLOCOS_HOJE, ...DENTRO_DO_HOJE].find(b => b[0] === k)?.[2] ?? true);
}
