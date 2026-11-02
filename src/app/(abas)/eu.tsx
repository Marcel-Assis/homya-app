/* Eu: como eu estou? (viewGoals do PWA). No alto, o painel (components/eu/PainelEu): os três anéis (Hábitos, Mover, Dormir),
   um cartão por hábito com o toque do dia e a Constância. No fim, o raro: Sua semana, Seu mês, Minhas listas, os pausados e
   conquistados, as ideias e Respirar. As suas anotações são o primeiro cartão, logo depois da capa; as suas listas, em Minhas listas. Hábitos desligado em Ajustes some com a parte dos hábitos.
   O perfil, os ajustes, a ajuda e a conta não moram aqui: abrem pela sua foto, no alto de toda aba (app/(abas)/voce.tsx, Gus 30/10). */
import { PreviaDaSecao, useComoFunciona } from '@/components/previas/Previas';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Calendar, ChartColumn, Lightbulb, Plus, ShoppingBag, Trophy, Wind } from 'lucide-react-native';

import { Capa, DicaUmaVez, Fichas, Grupo, Linha, Texto, Divisoria } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { JanelaPlanos } from '@/components/eu/Planos';
import { JanelaHabito, type AlvoHabito } from '@/components/eu/JanelaHabito';
import { JanelaIdeias, formDe as formDaIdeia } from '@/components/eu/JanelaIdeias';
import { LinhaHabito } from '@/components/eu/LinhaHabito';
import { CartaoNotas } from '@/components/eu/CartaoNotas';
import { CartaoTarefas } from '@/components/eu/CartaoTarefas';
import { Cartoes } from '@/components/ui';
import { PainelEu } from '@/components/eu/PainelEu';
import { Luta } from '@/components/eu/Luta';
import { Respirar } from '@/components/eu/Respirar';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import type { Habito } from '@/dados/regras/habitos';
import { aba } from '@/dados/regras/habitos/progresso';
import { inicio } from '@/dados/regras/habitos';
import { ideias, type Ideia } from '@/dados/regras/habitos/ideias';
import { NOTAS_SEMANA, notaDa, resumoDoMes } from '@/dados/regras/habitos/mes';
import { useSessao } from '@/dados/sessao';
import { usePerfil } from '@/dados/perfil';
import { PLAN_NAME } from '@/dados/regras/planos';
import { minhasListas } from '@/dados/regras/compras';

export default function Eu() {
  const router = useRouter();
  const { casa } = useSessao();
  const { dados, eu } = useDados();
  const { ctx } = useHabitos();
  const { plano, cheio, ocultos } = usePerfil();
  const [janela, setJanela] = useState<'' | 'ideias' | 'respirar'>('');
  const [planos, setPlanos] = useState<string | null>(null);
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

  return (
    <Tela titulo="Pessoal" contexto={casa.display_name} ajuda={comoFunciona.abrir}>
      <DicaUmaVez chave="dicahabitos" so="veterano" texto="Seus hábitos agora ficam aqui, em Pessoal. Perfil e ajustes estão na sua foto, no alto." />
      {/* 1. o painel: os três anéis, um cartão por hábito (com o toque do dia) e a constância */}
      {A && ctx && A.aneis.length ? (
        <PainelEu ativos={A.aneis} c={ctx} aoAbrir={abrir} aoRespirar={respirar} aoLutar={setLuta} />
      ) : A ? (
        <Capa className="mb-6">
          <Texto estilo="rotulo" className="text-capa-texto opacity-75">
            Seus hábitos
          </Texto>
          <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto">
            Nenhum hábito ainda
          </Texto>
          <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
            Água, leitura, sono, treino: o Homya registra e mostra o seu desempenho.
          </Texto>
        </Capa>
      ) : null}
      {/* sem o painel (sem hábito, ou Hábitos desligado), as suas anotações e as suas tarefas de hoje lado a lado */}
      {!(A && ctx && A.aneis.length) ? (
        <Cartoes>
          <CartaoNotas cor="grafico-1" />
          <CartaoTarefas cor="grafico-2" />
        </Cartoes>
      ) : null}
      {A && !ativos ? (
        <Grupo>
          <Linha titulo="Novo hábito" icone={Plus} aoTocar={() => novo()} />
        </Grupo>
      ) : null}

      {/* sem hábito: as ideias de um toque */}
      {A && !ativos && sugestoes.length ? (
        <View className="mb-6">
          <Divisoria titulo="Para começar" />
          <Fichas rotulo="Ideias para começar" opcoes={sugestoes.map((x, i) => [i, x.t] as [number, string])} valor={null} aoTocar={i => ideia(sugestoes[i])} />
        </View>
      ) : null}

      {/* 3. o raro, no fim: acompanhamento, as suas anotações, pausados, ideias e Respirar (em crise, a um toque) */}
      <Grupo rotulo="Acompanhar" junto>
        {A ? <Linha titulo="Sua semana" icone={Calendar} valor={nota ? NOTAS_SEMANA[nota.rating]?.[1] : 'Como foi?'} aoTocar={() => router.navigate('/eu/semana')} /> : null}
        {A ? <Linha titulo="Seu mês" icone={ChartColumn} valor={mes ? mes.split(' · ')[0] : undefined} aoTocar={() => router.navigate({ pathname: '/eu/semana', params: { periodo: 'mes' } })} /> : null}
        <Linha titulo="Minhas listas" icone={ShoppingBag} valor={faltaListas ? `${faltaListas} para comprar` : undefined} aoTocar={() => router.navigate('/eu/listas')} />
        {A && passados ? <Linha titulo="Pausados e conquistados" icone={Trophy} valor={String(passados)} aoTocar={() => setPassado(!passado)} /> : null}
        {A && ativos ? <Linha titulo="Ideias para você" icone={Lightbulb} aoTocar={() => setJanela('ideias')} /> : null}
        {A && !ctx?.habitos.some(g => g.kind === 'calm' && g.status === 'active') ? <Linha titulo="Respirar" icone={Wind} aoTocar={() => respirar(null)} /> : null}
      </Grupo>
      {A && ctx && passado && A.pausados.length ? (
        <Grupo rotulo={`Pausados · ${A.pausados.length}`}>
          {A.pausados.map(g => (
            <LinhaHabito key={g.id} g={g} c={ctx} aoAbrir={() => abrir(g.id)} />
          ))}
        </Grupo>
      ) : null}
      {A && ctx && passado && A.conquistados.length ? (
        <Grupo rotulo={`Conquistados · ${A.conquistados.length}`}>
          {A.conquistados.map(g => (
            <LinhaHabito key={g.id} g={g} c={ctx} aoAbrir={() => abrir(g.id)} />
          ))}
        </Grupo>
      ) : null}

      <PreviaDaSecao secao="eu" controle={comoFunciona} acao={() => novo()} />
      <JanelaHabito alvo={habito} aoFechar={() => setHabito(null)} aoCriado={abrir} aoRespirar={g => (setHabito(null), respirar(g))} aoLutar={g => (setHabito(null), setLuta(g))} />
      <JanelaIdeias aberta={janela === 'ideias'} aoFechar={() => setJanela('')} aoEscolher={ideia} />
      <Respirar aberta={janela === 'respirar'} g={calma} aoFechar={() => (setJanela(''), setCalma(null))} />
      <Luta g={luta} aoFechar={() => setLuta(null)} />
      <JanelaPlanos aberta={planos != null} motivo={planos || undefined} aoFechar={() => setPlanos(null)} />
    </Tela>
  );
}
