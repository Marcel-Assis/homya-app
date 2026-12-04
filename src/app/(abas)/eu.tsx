/* Pessoal na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022): o espaço só seu. No alto, o seu nome e o campo da IA; o cartão
   "Você hoje" (os hábitos em dia e, quando tem, Mover e Dormir, no lugar dos três anéis); os seus hábitos, um por linha com o toque
   do dia à direita; e "Também seu" (anotações, tarefas de hoje, listas, semana, mês, ideias, respirar, pausados, planos pessoais)
   no lugar da fileira de atalhos. Hábitos desligado em Ajustes some com a parte dos hábitos. O perfil, os ajustes, a ajuda e a
   conta abrem pela sua foto, no alto de toda aba (app/(abas)/voce.tsx). */
import { PreviaDaSecao, useComoFunciona } from '@/components/previas/Previas';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Archive, CalendarDays, CalendarRange, Lightbulb, ListChecks, ListTodo, NotebookPen, Plus, Sparkles, Wind } from 'lucide-react-native';

import { useAbrirCriar } from '@/components/CriarJanela';
import { BotaoSeda, CampoIA, CartaoVidro, DivisorSeda, LinhaSeda, SecaoSeda } from '@/components/ui';
import { TelaSeda } from '@/components/ui/TelaSeda';
import { JanelaPlanos } from '@/components/eu/Planos';
import { JanelaPlanoPessoal } from '@/components/rotina/JanelaPlanoPessoal';
import { JanelaHabito, type AlvoHabito } from '@/components/eu/JanelaHabito';
import { JanelaIdeias, formDe as formDaIdeia } from '@/components/eu/JanelaIdeias';
import { CartaoVoceHoje, LinhaHabitoSeda } from '@/components/eu/HabitosSeda';
import { Luta } from '@/components/eu/Luta';
import { Respirar } from '@/components/eu/Respirar';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import { useHomya2Liberado } from '@/dados/homya2';
import type { Habito } from '@/dados/regras/habitos';
import { aba } from '@/dados/regras/habitos/progresso';
import { inicio } from '@/dados/regras/habitos';
import { ideias, type Ideia } from '@/dados/regras/habitos/ideias';
import { NOTAS_SEMANA, notaDa, resumoDoMes } from '@/dados/regras/habitos/mes';
import { ehMinha, tarefasDeHoje } from '@/dados/regras/hoje';
import { notasDoHoje, tituloDa } from '@/dados/regras/notas';
import { sugestoesDoPessoal } from '@/dados/regras/pessoalSeda';
import { secaoDaAba } from '@/dados/regras/busca';
import { useSessao } from '@/dados/sessao';
import { usePerfil } from '@/dados/perfil';
import { PLAN_NAME } from '@/dados/regras/planos';
import { minhasListas } from '@/dados/regras/compras';
import { PersonalizarTela } from '@/components/comum/Personalizar';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export default function Eu() {
  const router = useRouter();
  const { casa } = useSessao();
  const { dados, eu } = useDados();
  const { ctx } = useHabitos();
  const { cores } = useSeda();
  const abrirCriar = useAbrirCriar();
  const comIA = useHomya2Liberado();
  const { plano, cheio, ocultos } = usePerfil();
  const [janela, setJanela] = useState<'' | 'ideias' | 'respirar'>('');
  const [planos, setPlanos] = useState<string | null>(null);
  const [previaPlano, setPreviaPlano] = useState(false);
  const [habito, setHabito] = useState<AlvoHabito>(null);
  /* o endereço antigo do pedido "Como foi sua semana?" (/eu?semana=…) leva para a página da Sua semana */
  const q = useLocalSearchParams<{ semana?: string; abrir?: string }>();
  /* as listas de compras só suas (Minhas listas): quantos itens faltam comprar nelas */
  const faltaListas = minhasListas(dados.outros, eu).reduce((s, l) => s + l.falta, 0);
  useEffect(() => {
    if (q.semana) router.navigate('/eu/semana');
  }, [q.semana, router]);
  useEffect(() => {
    if (q.abrir === 'respirar') setJanela('respirar'); // da busca do Anotar
  }, [q.abrir]);
  const [calma, setCalma] = useState<Habito | null>(null);
  const [luta, setLuta] = useState<Habito | null>(null);
  const [passado, setPassado] = useState(false);
  const comoFunciona = useComoFunciona('eu'); // o ? do alto reabre o Como funciona
  if (!casa) return null;

  const A = ctx && !ocultos.includes('goals') ? aba(ctx) : null;
  /* no limite do plano, criar abre o Homya Plus */
  const novo = (x: Exclude<AlvoHabito, null | { id: string }> = { novo: true }) =>
    cheio('goals') ? setPlanos(`Você chegou ao limite de hábitos do ${PLAN_NAME[plano]}. O que já existe continua igual.`) : setHabito(x);
  /* o hábito abre na página dele (Gus, 25/10); o novo também, logo depois de criado */
  const abrir = (id: string) => router.navigate({ pathname: '/habito/[id]', params: { id, de: 'eu' } });
  const respirar = (g: Habito | null) => (setCalma(g), setJanela('respirar'));
  const ideia = (x: Ideia) => {
    const { kind, inicial } = formDaIdeia(x);
    setJanela('');
    novo({ novo: true, kind, inicial });
  };
  const ativos = A ? A.hoje.length + A.resto.length : 0;
  const sugestoes = ctx
    ? ideias(
        '',
        ctx.habitos.filter(g => g.status === 'active'),
        dados.membros.length <= 1,
        false,
      ).xs.slice(0, 4)
    : [];
  const w = ctx ? inicio('week', ctx.hoje) : '';
  const nota = ctx ? notaDa(dados.notasSemana, ctx.eu, w) : null;
  const mes = ctx ? resumoDoMes(ctx) : null;
  const passados = A ? A.pausados.length + A.conquistados.length : 0;
  const sugestoesIA = sugestoesDoPessoal({ habito: A?.aneis[0]?.title ?? null });

  /* as suas anotações (só suas) e as suas tarefas de hoje: o que os dois cartões do alto mostravam */
  const minhasNotas = dados.notas.filter(n => n.private && n.created_by === eu && !n.archived);
  const notaPrimeira = notasDoHoje(minhasNotas, eu ?? '', undefined, undefined, 1).notas[0];
  const T = tarefasDeHoje(dados.tarefas, dados.conclusoes, eu ?? '', t => !!eu && ehMinha(t, eu, dados.membros));
  const tarefasDetalhe = T.atrasadas ? `${T.atrasadas} ${T.atrasadas === 1 ? 'atrasada' : 'atrasadas'}` : T.proxima ? `Próxima: ${T.proxima}` : T.total ? 'Tudo feito hoje' : 'Nada para hoje';
  const temCalma = !!ctx?.habitos.some(g => g.kind === 'calm' && g.status === 'active');
  const linhaHabito = (g: Habito, i: number) => (
    <View key={g.id}>
      {i ? <DivisorSeda /> : null}
      <LinhaHabitoSeda g={g} c={ctx!} aoAbrir={() => abrir(g.id)} aoRespirar={() => respirar(g)} aoLutar={() => setLuta(g)} />
    </View>
  );
  const mais: { k: string; icone: typeof NotebookPen; titulo: string; detalhe?: string; valor?: string; tom?: 'erro'; aoTocar: () => void }[] = [
    { k: 'notas', icone: NotebookPen, titulo: 'Anotações', detalhe: notaPrimeira ? tituloDa(notaPrimeira) : 'Ideias, senhas, presentes', valor: minhasNotas.length ? String(minhasNotas.length) : undefined, aoTocar: () => router.push({ pathname: '/notas', params: { v: 'mine', de: 'eu' } }) },
    { k: 'tarefas', icone: ListChecks, titulo: 'Tarefas de hoje', detalhe: tarefasDetalhe, valor: T.total ? `${T.feitas} de ${T.total}` : undefined, aoTocar: () => router.push({ pathname: '/tarefas', params: { de: 'eu', ver: String(Date.now()) } }) },
    { k: 'listas', icone: ListTodo, titulo: 'Minhas listas', valor: faltaListas ? `${faltaListas} para comprar` : undefined, aoTocar: () => router.navigate('/eu/listas') },
    ...(A
      ? [
          { k: 'semana', icone: CalendarDays, titulo: 'Sua semana', valor: nota ? NOTAS_SEMANA[nota.rating]?.[1] : undefined, aoTocar: () => router.navigate('/eu/semana') },
          { k: 'mes', icone: CalendarRange, titulo: 'Seu mês', valor: mes ? mes.split(' · ')[0] : undefined, aoTocar: () => router.navigate({ pathname: '/eu/semana', params: { periodo: 'mes' } }) },
          { k: 'ideias', icone: Lightbulb, titulo: 'Ideias de hábitos', aoTocar: () => setJanela('ideias') },
        ]
      : []),
    ...(temCalma || A ? [{ k: 'respirar', icone: Wind, titulo: 'Respirar', detalhe: 'um minuto para acalmar', aoTocar: () => respirar(null) }] : []),
    ...(passados ? [{ k: 'passados', icone: Archive, titulo: 'Pausados e conquistados', valor: String(passados), aoTocar: () => setPassado(!passado) }] : []),
    { k: 'planos', icone: Sparkles, titulo: 'Planos pessoais', detalhe: 'rotinas prontas para começar', aoTocar: () => setPreviaPlano(true) },
  ];

  return (
    <TelaSeda contexto="Pessoal" titulo={(casa.display_name || 'Você').split(/\s+/)[0]!}>
      <PreviaDaSecao secao="eu" controle={comoFunciona} acao={() => novo()} />
      <CampoIA sugestoes={sugestoesIA} aoTocar={() => (comIA ? router.push('/pedir') : abrirCriar(secaoDaAba('eu')))} />

      <View style={s.blocos}>
        {/* 1. Você hoje: os hábitos em dia e as linhas de Mover e Dormir (eram os três anéis) */}
        {A && ctx && A.aneis.length ? (
          <CartaoVoceHoje ativos={A.aneis} c={ctx} aoAbrir={abrir} />
        ) : A ? (
          <CartaoVidro>
            <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>SEUS HÁBITOS</Text>
            <Text style={[s.numeroMenor, { color: cores.texto }]}>Nenhum hábito ainda</Text>
            <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>Água, leitura, sono, treino: o Homya registra e mostra o seu desempenho.</Text>
            <View style={s.botoes}>
              <BotaoSeda titulo="Criar um hábito" onPress={() => novo()} />
            </View>
          </CartaoVidro>
        ) : null}

        {/* sem hábito: as ideias de um toque, numa linha só */}
        {A && !ativos && sugestoes.length ? (
          <SecaoSeda titulo="Para começar">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.fichas} contentContainerStyle={s.fichasDentro}>
              {sugestoes.map(x => (
                <Pressable key={x.t} accessibilityRole="button" accessibilityLabel={`Criar: ${x.t}`} onPress={() => ideia(x)} style={({ pressed }) => [s.ficha, { borderColor: cores.borda }, pressed && { opacity: 0.6 }]}>
                  <Plus color={cores['texto-suave']} size={tam(16)} strokeWidth={2} />
                  <Text style={[s.fichaTexto, { color: cores.texto }]}>{x.t}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </SecaoSeda>
        ) : null}

        {/* 2. Os seus hábitos: um por linha, o toque do dia à direita */}
        {A && ctx && A.aneis.length ? (
          <SecaoSeda titulo="Seus hábitos" acao={{ titulo: 'Novo', aoTocar: () => novo(), rotulo: 'Adicionar hábito' }}>
            <CartaoVidro>{A.aneis.map(linhaHabito)}</CartaoVidro>
          </SecaoSeda>
        ) : null}
        {A && ctx && passado && A.pausados.length ? (
          <SecaoSeda titulo={`Pausados · ${A.pausados.length}`}>
            <CartaoVidro>{A.pausados.map(linhaHabito)}</CartaoVidro>
          </SecaoSeda>
        ) : null}
        {A && ctx && passado && A.conquistados.length ? (
          <SecaoSeda titulo={`Conquistados · ${A.conquistados.length}`}>
            <CartaoVidro>{A.conquistados.map(linhaHabito)}</CartaoVidro>
          </SecaoSeda>
        ) : null}

        {/* 3. Também seu: o que era a fileira de atalhos e os dois cartões de anotações e tarefas (DEC-M-022) */}
        <SecaoSeda titulo="Também seu">
          <CartaoVidro>
            {mais.map((l, i) => (
              <View key={l.k}>
                {i ? <DivisorSeda /> : null}
                <LinhaSeda icone={l.icone} titulo={l.titulo} detalhe={l.detalhe} valor={l.valor} tomValor="texto-suave" aoTocar={l.aoTocar} />
              </View>
            ))}
          </CartaoVidro>
        </SecaoSeda>
      </View>

      <JanelaPlanoPessoal key={eu ?? 'sem-conta'} aberta={previaPlano && !!eu} aoFechar={() => setPreviaPlano(false)} />
      <PersonalizarTela secao="eu" />
      <JanelaHabito alvo={habito} aoFechar={() => setHabito(null)} aoCriado={abrir} aoRespirar={g => (setHabito(null), respirar(g))} aoLutar={g => (setHabito(null), setLuta(g))} />
      <JanelaIdeias aberta={janela === 'ideias'} aoFechar={() => setJanela('')} aoEscolher={ideia} />
      <Respirar aberta={janela === 'respirar'} g={calma} aoFechar={() => (setJanela(''), setCalma(null))} />
      <Luta g={luta} aoFechar={() => setLuta(null)} />
      <JanelaPlanos aberta={planos != null} motivo={planos || undefined} aoFechar={() => setPlanos(null)} />
    </TelaSeda>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[6] },
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.8), fontFamily: FONTE.regular },
  numeroMenor: { fontSize: tam(26), lineHeight: tam(32), letterSpacing: -tam(0.5), fontFamily: FONTE.leve, marginTop: ESPACO_SEDA[2] },
  detalhe: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
  botoes: { flexDirection: 'row', marginTop: ESPACO_SEDA[4] },
  fichas: { flexGrow: 0, marginHorizontal: -ESPACO_SEDA[6] },
  fichasDentro: { gap: ESPACO_SEDA[2], paddingHorizontal: ESPACO_SEDA[6] },
  ficha: { flexDirection: 'row', alignItems: 'center', gap: tam(6), minHeight: ESPACO_SEDA.toque, borderWidth: 1, borderRadius: RAIO_SEDA.pilula, paddingLeft: tam(12), paddingRight: tam(16) },
  fichaTexto: { fontSize: tam(15), fontFamily: FONTE.regular },
});
