/* Pessoal na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022): o espaço só seu. No alto, o seu nome e o campo da IA; o cartão
   "Você hoje" (os hábitos em dia e, quando tem, Mover e Dormir, no lugar dos três anéis); os seus hábitos, um por linha com o toque
   do dia à direita; e "Também seu" (anotações, tarefas de hoje, listas, semana, mês, respirar, pausados)
   no lugar da fileira de atalhos. Planos pessoais e Ideias de hábitos saíram (Gus 04/12): a IA monta a rotina e sugere o hábito. Hábitos desligado em Ajustes some com a parte dos hábitos. O perfil, os ajustes, a ajuda e a
   conta abrem pela sua foto, no alto de toda aba (app/(abas)/voce.tsx). */
import { CartaoDoResultado, CORES_DA_PREVIA, PreviaBarras } from '@/components/eu/CartaoDoResultado';
import { pedirFocoNoChat } from '@/dados/focoDoChat';
import { constancia } from '@/dados/regras/resultadoPlus';
import { hojeStr, mesChave } from '@/lib/datas';
import { GuiaDaAba, useGuiaDaAba } from '@/components/previas/GuiasSeda';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Archive, CalendarDays, CalendarRange, Compass, ListChecks, ListTodo, NotebookPen, Plus, Smile, Sprout, Wind } from 'lucide-react-native';

/* as pílulas do Pessoal vazio: cada uma abre o hábito daquele tipo já escolhido */
const EXEMPLOS_DE_HABITO: Record<string, string> = { 'Beber água': 'water', Ler: 'read', Treinar: 'gym' };

import { useAbrirCriar } from '@/components/CriarJanela';
import { AlvoPasseio, CartaoVidro, DivisorSeda, JanelaSeda, LinhaRecolhida, LinhaSeda, SecaoSeda, VazioSeda } from '@/components/ui';
import { CartaoSugestaoIA } from '@/components/seda/CartaoSugestaoIA';
import { TelaSeda } from '@/components/ui/TelaSeda';
import { JanelaPlanos } from '@/components/eu/Planos';
import { JanelaHabito, type AlvoHabito } from '@/components/eu/JanelaHabito';
import { CartaoHabitosHoje, JanelaComida, JanelaHumor, JanelaLeitura, LinhaDoEspaco } from '@/components/eu/EspacoSeda';
import { FraseDaEvolucao, SuaEvolucao, useEvolucao } from '@/components/eu/SuaEvolucao';
import { ConvitesDaDupla } from '@/components/eu/Dupla';
import { iconeDo } from '@/components/eu/IconeHabito';
import { Luta } from '@/components/eu/Luta';
import { Respirar } from '@/components/eu/Respirar';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import { useIALiberada } from '@/dados/homya2';
import type { Habito } from '@/dados/regras/habitos';
import { aba, noAlvo } from '@/dados/regras/habitos/progresso';
import { inicio } from '@/dados/regras/habitos';
import { NOTAS_SEMANA, notaDa, resumoDoMes } from '@/dados/regras/habitos/mes';
import { ehMinha, tarefasDeHoje } from '@/dados/regras/hoje';
import { notasDoHoje, tituloDa } from '@/dados/regras/notas';
import { naListaDoEspaco, sugestoesDoPessoal } from '@/dados/regras/pessoalSeda';
import { secaoDaAba } from '@/dados/regras/busca';
import { useSessao } from '@/dados/sessao';
import { usePerfil } from '@/dados/perfil';
import { PLAN_NAME } from '@/dados/regras/planos';
import { minhasListas } from '@/dados/regras/compras';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export default function Eu() {
  const router = useRouter();
  const { casa } = useSessao();
  const { dados, eu } = useDados();
  const { ctx } = useHabitos();
  const { cores } = useSeda();
  const abrirCriar = useAbrirCriar();
  const comIA = useIALiberada();
  const { plano, cheio, ocultos } = usePerfil();
  const [janela, setJanela] = useState<'' | 'respirar' | 'explorar' | 'editar'>('');
  const [comida, setComida] = useState<Habito | null>(null);
  const [leitura, setLeitura] = useState<Habito | null>(null);
  const [humor, setHumor] = useState<Habito | null>(null);
  const [verFeitos, setVerFeitos] = useState(false);
  const [planos, setPlanos] = useState<string | null>(null);
  const [habito, setHabito] = useState<AlvoHabito>(null);
  /* o endereço antigo do pedido "Como foi sua semana?" (/eu?semana=…) leva para a página da Sua semana */
  const q = useLocalSearchParams<{ semana?: string; abrir?: string }>();
  /* as listas de compras só suas (Minhas listas): quantos itens faltam comprar nelas */
  const faltaListas = minhasListas(dados.outros, eu, dados.listasProntas).reduce((s, l) => s + l.falta, 0);
  useEffect(() => {
    if (q.semana) router.navigate('/eu/semana');
  }, [q.semana, router]);
  useEffect(() => {
    if (q.abrir === 'respirar') setJanela('respirar'); // da busca do Anotar
  }, [q.abrir]);
  const [calma, setCalma] = useState<Habito | null>(null);
  const [luta, setLuta] = useState<Habito | null>(null);
  const [passado, setPassado] = useState(false);
  const guia = useGuiaDaAba('eu'); // o ? do alto abre o guia da aba de novo
  /* a sua evolução: você contra você mesmo (DEC-M-126); uma frase no cartão e a lista abaixo dele */
  const evo = useEvolucao();
  if (!casa) return null;

  const A = ctx && !ocultos.includes('goals') ? aba(ctx) : null;
  /* no limite do plano, criar abre o Homya Plus */
  const novo = (x: Exclude<AlvoHabito, null | { id: string }> = { novo: true }) =>
    cheio('goals') ? setPlanos(`Você chegou ao limite de hábitos do ${PLAN_NAME[plano]}. O que já existe continua igual.`) : setHabito(x);
  /* o hábito abre na página dele (Gus, 25/10); o novo também, logo depois de criado */
  const abrir = (id: string) => router.navigate({ pathname: '/habito/[id]', params: { id, de: 'eu' } });
  const respirar = (g: Habito | null) => (setCalma(g), setJanela('respirar'));
  const w = ctx ? inicio('week', ctx.hoje) : '';
  const nota = ctx ? notaDa(dados.notasSemana, ctx.eu, w) : null;
  const mes = ctx ? resumoDoMes(ctx) : null;
  const passados = A ? A.pausados.length + A.conquistados.length : 0;
  /* as frases do campo da IA seguem o que a pessoa já tem: com água ou treino, viram perguntas sobre eles */
  const meusHabitos = dados.habitos.filter(g => g.status === 'active' && g.created_by === eu);
  const sugestoesIA = sugestoesDoPessoal({ habito: A?.aneis[0]?.title ?? null, agua: meusHabitos.some(g => g.kind === 'water'), treino: meusHabitos.some(g => g.kind === 'gym' || g.kind === 'run') });

  /* as suas anotações (só suas) e as suas tarefas de hoje: o que os dois cartões do alto mostravam */
  const minhasNotas = dados.notas.filter(n => n.private && n.created_by === eu && !n.archived);
  const notaPrimeira = notasDoHoje(minhasNotas, eu ?? '', undefined, undefined, 1).notas[0];
  const T = tarefasDeHoje(dados.tarefas, dados.conclusoes, eu ?? '', t => !!eu && ehMinha(t, eu, dados.membros));
  const tarefasDetalhe = T.atrasadas ? `${T.atrasadas} ${T.atrasadas === 1 ? 'atrasada' : 'atrasadas'}` : T.proxima ? `Próxima: ${T.proxima}` : T.total ? 'Tudo feito hoje' : 'Nada para hoje';
  const temCalma = !!ctx?.habitos.some(g => g.kind === 'calm' && g.status === 'active');
  const mais: { k: string; icone: typeof NotebookPen; titulo: string; detalhe?: string; valor?: string; tom?: 'erro'; aoTocar: () => void }[] = [
    { k: 'notas', icone: NotebookPen, titulo: 'Anotações', detalhe: notaPrimeira ? tituloDa(notaPrimeira) : 'Ideias, senhas, presentes', valor: minhasNotas.length ? String(minhasNotas.length) : undefined, aoTocar: () => router.push({ pathname: '/notas', params: { v: 'mine', de: 'eu' } }) },
    { k: 'tarefas', icone: ListChecks, titulo: 'Tarefas só suas', detalhe: tarefasDetalhe, valor: T.total ? `${T.feitas} de ${T.total}` : undefined, aoTocar: () => router.push({ pathname: '/tarefas', params: { de: 'eu', ver: String(Date.now()) } }) },
    { k: 'listas', icone: ListTodo, titulo: 'Minhas listas', valor: faltaListas ? `${faltaListas} para comprar` : undefined, aoTocar: () => router.navigate('/eu/listas') },
    ...(A
      ? [
          { k: 'semana', icone: CalendarDays, titulo: 'Sua semana', valor: nota ? NOTAS_SEMANA[nota.rating]?.[1] : undefined, aoTocar: () => router.navigate('/eu/semana') },
          { k: 'mes', icone: CalendarRange, titulo: 'Seu mês', valor: mes ? mes.split(' · ')[0] : undefined, aoTocar: () => router.navigate({ pathname: '/eu/semana', params: { periodo: 'mes' } }) },
        ]
      : []),
    ...(temCalma || A ? [{ k: 'respirar', icone: Wind, titulo: 'Respirar', detalhe: 'um minuto para acalmar', aoTocar: () => respirar(null) }] : []),
    ...(passados ? [{ k: 'passados', icone: Archive, titulo: 'Pausados e conquistados', valor: String(passados), aoTocar: () => setPassado(!passado) }] : []),
  ];

  /* a linha do humor ("Como você está hoje?") abre as carinhas; sem o humor, cria o hábito do humor */
  const humorAtivo = A?.aneis.find(g => g.kind === 'mood') ?? null;
  const lista = A ? naListaDoEspaco(A.aneis) : [];
  /* recolhe só o que bateu a meta; o que está no ritmo mas não acabou segue à vista, com o registro rápido (DEC-M-120) */
  const emDiaHoje = ctx ? lista.filter(g => noAlvo(g, ctx)) : [];
  const faltam = ctx ? lista.filter(g => !noAlvo(g, ctx)) : lista;
  const linhaDoEspaco = (g: Habito, i: number) => (
    <View key={g.id}>
      {i ? <DivisorSeda /> : null}
      <LinhaDoEspaco g={g} c={ctx!} aoAbrir={() => abrir(g.id)} aoComida={() => setComida(g)} aoLeitura={() => setLeitura(g)} aoRespirar={() => respirar(g)} aoLutar={() => setLuta(g)} />
    </View>
  );
  const linhas = (L: typeof mais) => (
    <CartaoVidro>
      {L.map((l, i) => (
        <View key={l.k}>
          {i ? <DivisorSeda /> : null}
          <LinhaSeda icone={l.icone} titulo={l.titulo} detalhe={l.detalhe} valor={l.valor} tomValor="texto-suave" aoTocar={() => (setJanela(''), l.aoTocar())} />
        </View>
      ))}
    </CartaoVidro>
  );

  return (
    <TelaSeda
      contexto="Pessoal"
      titulo="Seu espaço"
      ia={{ sugestoes: sugestoesIA, dica: 'Peça ou anote algo…', aoTocar: () => (comIA ? (pedirFocoNoChat(), router.push({ pathname: '/pedir', params: { de: 'eu' } })) : abrirCriar(secaoDaAba('eu'))) }}>
      <GuiaDaAba aba="eu" controle={guia} />

      {/* o redesenho aprovado pelo Gus em 10/12/2026 (print 5-pessoal-v2): o cartão dos hábitos de hoje, a ideia da IA numa linha,
          "O que você acompanha" com o registro rápido na própria linha e, embaixo, as linhas que abrem o resto */}
      <View style={s.blocos}>
        {/* o cadeado "Você escolhe quem vê" saiu do alto (DEC-M-120): a escolha fica em cada hábito, como ao criar; o 1º ponto do
            passeio ("Aqui nasce só seu") aponta para o cartão principal */}
        <AlvoPasseio nome="eu.sovoce">
        {A && ctx && A.aneis.length ? (
          <CartaoHabitosHoje ativos={A.aneis} c={ctx} frase={evo[0] ? <FraseDaEvolucao frase={evo[0].frase} /> : undefined} />
        ) : A ? (
          /* nada acompanhado: o primeiro passo com um botão só (prints ambientar-abas); some ao criar o primeiro hábito */
          <CartaoVidro>
            <VazioSeda
              icone={Sprout}
              titulo="Comece com um hábito"
              texto="Escolha um fácil. Depois, é só tocar no + do lado dele para anotar o dia."
              exemplos={Object.keys(EXEMPLOS_DE_HABITO)}
              aoExemplo={e => novo({ novo: true, kind: EXEMPLOS_DE_HABITO[e] })}
              botao={{ titulo: 'Criar um hábito', aoTocar: () => novo() }}
              pedido="beber 2 litros de água por dia"
              pedidoDe="eu"
              alvo="eu.criar"
            />
          </CartaoVidro>
        ) : null}
        </AlvoPasseio>
        <SuaEvolucao itens={evo} />

        {/* o convite para fazer um hábito junto (DEC-M-121), numa linha só, logo abaixo do cartão dos hábitos */}
        {ctx ? <ConvitesDaDupla c={ctx} /> : null}

        {comIA ? <CartaoSugestaoIA tela="pessoal" jeito="pergunta" /> : null}

        {/* só o que falta hoje à vista; o que já bateu a meta (do dia, da semana ou do mês) recolhe numa linha
            embaixo (DEC-M-120, Gus 12/12/2026) */}
        {A && ctx && lista.length ? (
          <AlvoPasseio nome="eu.outra">
          <SecaoSeda titulo="O que você acompanha" acao={{ titulo: 'Editar', aoTocar: () => setJanela('editar'), rotulo: 'Editar o que você acompanha' }}>
            <CartaoVidro>{(faltam.length ? faltam : lista).map(linhaDoEspaco)}</CartaoVidro>
            {faltam.length && emDiaHoje.length ? (
              <>
                <LinhaRecolhida
                  titulo={`${emDiaHoje.length === 1 ? '1 feito' : `${emDiaHoje.length} feitos`}: ${emDiaHoje.map(g => g.title).join(', ')}`}
                  aberta={verFeitos}
                  aoTocar={() => setVerFeitos(v => !v)}
                  rotulo={`${emDiaHoje.length} em dia hoje. ${verFeitos ? 'Esconder' : 'Mostrar'}`}
                />
                {verFeitos ? <CartaoVidro>{emDiaHoje.map(linhaDoEspaco)}</CartaoVidro> : null}
              </>
            ) : null}
          </SecaoSeda>
          </AlvoPasseio>
        ) : null}
        {/* a Mya logo abaixo do que você acompanha (DEC-M-140) */}
        {comIA && A && ctx && lista.length ? <CartaoSugestaoIA tela="pessoal" jeito="pergunta" bloco="pessoal-habitos" /> : null}
        {A && ctx && passado && A.pausados.length ? (
          <SecaoSeda titulo={`Pausados · ${A.pausados.length}`}>
            <CartaoVidro>{A.pausados.map(linhaDoEspaco)}</CartaoVidro>
          </SecaoSeda>
        ) : null}
        {A && ctx && passado && A.conquistados.length ? (
          <SecaoSeda titulo={`Conquistados · ${A.conquistados.length}`}>
            <CartaoVidro>{A.conquistados.map(linhaDoEspaco)}</CartaoVidro>
          </SecaoSeda>
        ) : null}

        <View>
          {/* "Acompanhar outra coisa" saiu daqui (DEC-M-120): o + e o Editar já criam (a linha segue dentro do Editar) */}
          {A ? (
            <LinhaSeda
              icone={Smile}
              titulo="Como você está hoje?"
              aoTocar={() => (humorAtivo ? setHumor(humorAtivo) : novo({ novo: true, kind: 'mood' }))}
            />
          ) : null}
          {A ? <DivisorSeda /> : null}
          {A ? <LinhaSeda icone={CalendarDays} titulo="Sua semana e seu mês" valor={nota ? NOTAS_SEMANA[nota.rating]?.[1] : undefined} tomValor="texto-suave" aoTocar={() => router.navigate('/eu/semana')} /> : null}
          {A ? <DivisorSeda /> : null}
          <LinhaSeda icone={Compass} titulo="Explorar ferramentas" aoTocar={() => setJanela('explorar')} />
        </View>

        {/* no Grátis, o cartão do resultado dos hábitos (estratégia do Plus, Gus 05/12/2026) */}
        {A && A.aneis.length && eu ? (
          <CartaoDoResultado aba="pessoal" mes={mesChave()} moradores={dados.membros.length}>
            <PreviaBarras
              rotulo="Constância nos últimos 30 dias"
              linhas={constancia(A.aneis, dados.entradas, eu, hojeStr()).map((h, i) => ({ nome: h.nome, valor: `${h.dias} de 30 dias`, parte: h.parte, cor: CORES_DA_PREVIA[i % CORES_DA_PREVIA.length] }))}
            />
          </CartaoDoResultado>
        ) : null}
      </View>

      {/* Explorar ferramentas: o que era "Também seu" (DEC-M-022), a um toque */}
      <JanelaSeda aberta={janela === 'explorar'} titulo="Explorar ferramentas" aoFechar={() => setJanela('')}>
        {linhas(mais)}
      </JanelaSeda>
      {/* Editar: cada coisa abre a página dela (lá ficam Editar, Pausar e Apagar); embaixo, acompanhar outra e os pausados */}
      <JanelaSeda aberta={janela === 'editar'} titulo="O que você acompanha" aoFechar={() => setJanela('')}>
        <Text style={[s.detalhe, s.notaJanela, { color: cores['texto-suave'] }]}>Toque numa coisa para mudar, pausar ou excluir.</Text>
        {linhas([
          ...(A?.aneis ?? []).map(g => ({ k: g.id, icone: iconeDo(g.kind), titulo: g.title, aoTocar: () => abrir(g.id) })),
          { k: 'novo', icone: Plus, titulo: 'Acompanhar outra coisa', aoTocar: () => novo() },
          ...(passados ? [{ k: 'passados', icone: Archive, titulo: 'Pausados e conquistados', valor: String(passados), aoTocar: () => setPassado(!passado) }] : []),
        ])}
      </JanelaSeda>

      {ctx ? <JanelaComida g={comida} c={ctx} aoFechar={() => setComida(null)} aoAbrirPagina={() => comida && abrir(comida.id)} /> : null}
      {ctx ? <JanelaLeitura g={leitura} c={ctx} aoFechar={() => setLeitura(null)} /> : null}
      {ctx ? <JanelaHumor g={humor} c={ctx} aoFechar={() => setHumor(null)} /> : null}
      <JanelaHabito alvo={habito} aoFechar={() => setHabito(null)} aoCriado={abrir} aoRespirar={g => (setHabito(null), respirar(g))} aoLutar={g => (setHabito(null), setLuta(g))} />
      <Respirar aberta={janela === 'respirar'} g={calma} aoFechar={() => (setJanela(''), setCalma(null))} />
      <Luta g={luta} aoFechar={() => setLuta(null)} />
      <JanelaPlanos aberta={planos != null} motivo={planos || undefined} aoFechar={() => setPlanos(null)} />
    </TelaSeda>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[6] },
  nota: { fontSize: tam(13), lineHeight: tam(19), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
  notaJanela: { marginTop: 0, marginBottom: ESPACO_SEDA[4] },
  detalhe: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
});
