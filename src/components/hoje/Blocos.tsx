/* Os blocos do fim do Hoje (você primeiro, a casa depois): Amanhã (depois das 20h), o Próximo passo, a linha da casa e o
   Editar Hoje. As regras moram em src/dados/regras/amanha.ts e passo.ts; o que a pessoa liga, em src/dados/telas.ts. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CalendarDays, ChevronDown, ChevronRight, CircleDashed, Moon, Wallet, X } from 'lucide-react-native';

import { useAbrirAnotar } from '@/components/Anotar';
import { Avatar } from '@/components/Avatar';
import { AvatarCasa } from '@/components/casa/AvatarCasa';
import { JanelaAparencia } from '@/components/eu/Ajustes';
import { Anel, Barra, Botao, FioDoAlto, Grupo, Icone, Janela, LinhaChave, LinhaItem, Texto, useAviso } from '@/components/ui';
import { avisosNoAparelho, useAvisos } from '@/dados/avisos';
import { useCtxCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { chamarFuncao, gravarLinha } from '@/dados/fila';
import { usePerfil } from '@/dados/perfil';
import { mostraAmanha, montarAmanha } from '@/dados/regras/amanha';
import { placar } from '@/dados/regras/casa';
import { novaEtapa, paraMarcar, STEP_BORDER, trilha, type AcaoPasso } from '@/dados/regras/passo';
import { BLOCOS_HOJE } from '@/dados/regras/telas';
import { useTela } from '@/dados/telas';
import { gravar, ler } from '@/lib/guardado';
import { hojeStr } from '@/lib/datas';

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
        <Icone icone={Moon} tamanho={20} />
        <View className="flex-1">
          <Texto className="font-semi">Amanhã</Texto>
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {a.resumo}
          </Texto>
        </View>
        <Icone icone={aberto ? ChevronDown : ChevronRight} tamanho={18} cor="muted-foreground" />
      </Pressable>
      {aberto ? a.itens.map(i => <LinhaItem key={i.id} titulo={i.titulo} detalhe={[i.detalhe]} icone={ICONE[i.tipo]} />) : null}
    </Grupo>
  );
}

/* ---------- a linha da casa: a porta da Casa, com o prêmio (ou a meta) e a barra da semana ---------- */
export function LinhaDaCasa() {
  const { dados } = useDados();
  const ctx = useCtxCasa();
  const router = useRouter();
  if (!ctx) return null;
  const jogo = !(dados.perfil.ocultos || []).includes('game');
  const P = jogo ? placar(ctx) : null;
  const nome = dados.casa.nome || 'Casa';
  const premio = ctx.info.premio;
  // o que a linha diz (houseLineTxt do PWA): o prêmio e quanto falta; sem prêmio, a meta da semana; sem pontos, só o nome
  const meta = !P
    ? null
    : !premio
      ? `${ctx.membros.length > 1 ? 'Meta da casa' : 'Meta da semana'}: ${P.total} de ${P.meta} pts`
      : ctx.info.modoPremio === 'winner'
        ? `Prêmio: ${premio} · para quem fizer mais pts`
        : P.falta
          ? `Prêmio: ${premio} · falta${P.falta === 1 ? '' : 'm'} ${P.falta} pts`
          : `Prêmio liberado: ${premio}`;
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
            </>
          ) : null}
        </View>
        <Icone icone={ChevronRight} tamanho={18} cor="muted-foreground" />
      </Pressable>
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
  const [aparencia, setAparencia] = useState(false);
  /* esconder (o X) e a comemoração vista ficam no aparelho, como no PWA */
  const kEsc = `homya-pp-${casaId}`,
    kCel = `homya-pp-cel2-${casaId}`;
  const [escondido, setEscondido] = useState<boolean | null>(null);
  const [celVista, setCelVista] = useState(false);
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
        compras: dados.compras.length + dados.idas.length,
        membros: dados.membros.length,
        sozinho: dados.casa.sozinho,
        contasDaCasa: eus?.role === 'dependent' || ocultos.includes('bills') ? null : dados.contas.length > 0,
        habitos: ocultos.includes('goals') ? null : dados.habitos.filter(g => g.created_by === eu && g.kind !== 'steps').length,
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
    aviso('Próximos passos concluídos! Borda Estreia liberada.');
  }, [etapa, eu, casaId, mudar, aviso]);

  if (escondido !== false || !eus) return null;
  const marcar = (id: string) => {
    if (guias.includes(id) || !casaId) return;
    mudar(d => ({ ...d, perfil: { ...d.perfil, guias: [...(d.perfil.guias || []), id] } }));
    chamarFuncao('mark_guide_done', { p_id: id }, casaId);
  };
  const esconder = (k: string, set: (v: boolean) => void) => {
    set(true);
    gravar(k, true);
  };
  const cabeca = (titulo: string, aoFechar: () => void, rotuloFechar: string) => (
    <View className="mb-2 flex-row items-center px-4">
      <Texto estilo="rotulo" tom="suave" className="flex-1" accessibilityRole="header">
        {titulo}
      </Texto>
      <Pressable accessibilityRole="button" accessibilityLabel={rotuloFechar} onPress={aoFechar} hitSlop={12} className="min-h-toque min-w-toque items-end justify-center">
        <Icone icone={X} tamanho={16} cor="muted-foreground" />
      </Pressable>
    </View>
  );

  if ((eus.steps_stage || 0) >= 2) {
    if (celVista) return null;
    const usando = eus.border === STEP_BORDER;
    return (
      <View className="mb-6">
        {cabeca('Próximo passo', () => esconder(kCel, setCelVista), 'Fechar')}
        <View className="flex-row items-center gap-3 overflow-hidden rounded-lg border border-border bg-card px-4 py-3">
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
      </View>
    );
  }

  const feitos = xs.filter(x => x.feito).length,
    prox = xs.find(x => !x.feito);
  if (!prox) return null;
  const mostrar = (a: AcaoPasso) => {
    if (a === 'anotar') return abrirAnotar();
    if (a === 'compras') return router.navigate('/compras');
    if (a === 'convidar') return router.navigate('/casa');
    if (a === 'dinheiro') return router.navigate('/dinheiro');
    if (a === 'habito') return router.navigate('/eu');
    if (a === 'avisos') return avisos.mudar(true);
    setAparencia(true);
  };
  return (
    <View className="mb-6">
      {cabeca('Próximo passo', () => esconder(kEsc, setEscondido), 'Esconder o próximo passo')}
      <View className="overflow-hidden rounded-lg border border-border bg-card px-4 py-3">
        <FioDoAlto />
        <View className="flex-row items-center gap-3">
          <Anel pct={feitos / xs.length} rotulo={`${feitos} de ${xs.length} passos`} tamanho={44} />
          <View className="flex-1">
            <Texto className="font-semi" numberOfLines={2}>
              {prox.titulo}
            </Texto>
            <Texto estilo="detalhe" tom="suave" numberOfLines={2}>
              {`${feitos} de ${xs.length} · ao terminar os ${xs.length}: borda Estreia`}
            </Texto>
          </View>
        </View>
        <View className="mt-3 flex-row">
          <Botao titulo="Me mostre" pequeno tipo="contorno" onPress={() => mostrar(prox.acao)} />
        </View>
      </View>
      {/* o passo vale ao fechar a Aparência: marcado ao abrir, o último passo fechava a trilha e a janela sumia junto */}
      <JanelaAparencia aberta={aparencia} aoFechar={() => (setAparencia(false), marcar('pplook'))} />
    </View>
  );
}

/* ---------- Editar Hoje: "Editar" discreto no fim, como o Editar Resumo do Saúde ---------- */
export function EditarHoje() {
  const [aberta, setAberta] = useState(false);
  const { ligado, trocar } = useTela('hoje');
  return (
    <View className="mb-6 items-center">
      <Botao titulo="Editar" tipo="texto" pequeno onPress={() => setAberta(true)} accessibilityLabel="Editar Hoje" />
      <Janela aberta={aberta} titulo="Editar Hoje" aoFechar={() => setAberta(false)}>
        <Texto tom="suave" className="mb-4 px-1">
          Escolha o que aparece no seu Hoje.
        </Texto>
        <Grupo rotulo="Blocos" nota="Só muda para você, em todos os seus aparelhos. Nada é apagado.">
          {BLOCOS_HOJE.map(([k, nome, padrao]) => (
            <LinhaChave key={k} titulo={nome} ligado={ligado(k, padrao)} aoMudar={v => trocar(k, v, padrao)} />
          ))}
        </Grupo>
        <Botao titulo="Pronto" onPress={() => setAberta(false)} />
      </Janela>
    </View>
  );
}

/* o bloco aparece? (padrão ligado; a escolha da pessoa vale nos dois apps) */
export function useBlocosDoHoje() {
  const { ligado } = useTela('hoje');
  return (k: string) => ligado(k, BLOCOS_HOJE.find(b => b[0] === k)?.[2] ?? true);
}
