/* Homya 2 › Hoje (Gus, 03/12): não é um mural de funções. Responde rápido a três perguntas: como está o meu dia (Atividades e
   Tempo livre), o que precisa da minha atenção (o Insight do dia, ao lado da forma da IA) e o que fazer agora (Seu dia, em
   Agenda ou Prioridades, com o círculo de feito). Os dados são o mesmo "Para hoje" do app (useHojeDoDia) e as gravações vão pela
   fila, como no Hoje de sempre: marcar aqui é marcar lá. */
import { useCallback, useMemo, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowUpRight, CalendarDays, Check, Sparkles } from 'lucide-react-native';

import { Orbe } from '@/components/h2/Orbe';
import { CartaoH2, TelaH2 } from '@/components/h2/Tela';
import { useHojeDoDia } from '@/components/hoje/useHojeDoDia';
import { useAgora } from '@/components/rotina/NoHoje';
import { Icone, Segmentado, Texto, useAte, useAviso, useComemorar } from '@/components/ui';
import { segundosNaTarefa, useCronometro } from '@/dados/cronometro';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import { lerAcessos } from '@/dados/homya2';
import { duracao, enderecoDaIa, insightDoDia, tempoLivre, vistasDoDia } from '@/dados/regras/h2';
import { feitas } from '@/dados/regras/habitos/dieta';
import type { ItemHoje } from '@/dados/regras/hoje';
import { feitosDoHoje } from '@/dados/regras/linhaDoTempo';
import { linhaDoDia, LIVRE, tipoDoDia } from '@/dados/regras/rotina';
import { previsaoDoDia } from '@/dados/regras/tarefas';
import { useRotina } from '@/dados/rotina';
import { brl, diaPorExtenso, hojeStr, saudacao } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';

/* o assunto de cada linha, embaixo do nome (a hora já está na coluna da esquerda) */
const ASSUNTO: Record<ItemHoje['tipo'], string> = {
  tarefa: 'Tarefa',
  bloco: 'Tarefa',
  conta: 'Conta',
  compromisso: 'Compromisso',
  carro: 'Carro',
  habito: 'Hábito',
  etapa: 'Projeto',
  refeicao: 'Dieta',
  filme: 'Para assistir',
  feito: 'Feito',
  atrasadas: 'Contas',
};

function Barra({ parte }: { parte: number }) {
  const { cores } = useTema();
  const v = useAte(parte);
  const s = useAnimatedStyle(() => ({ width: `${Math.round(v.value * 100)}%` }));
  return (
    <View className="mt-3 h-1 overflow-hidden rounded-full bg-muted">
      <Animated.View style={[{ height: 4, borderRadius: 2, backgroundColor: cores.primary }, s]} />
    </View>
  );
}

/* o círculo de feito: vazio com borda; feito, cheio de prata com o ✓ */
function Circulo({ feito, rotulo, aoTocar }: { feito: boolean; rotulo: string; aoTocar: () => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: feito }} accessibilityLabel={rotulo} onPress={aoTocar} className="min-h-toque min-w-toque items-center justify-center" hitSlop={4}>
      <View className={feito ? 'h-6 w-6 items-center justify-center rounded-full bg-primary' : 'h-6 w-6 rounded-full border-[1.5px] border-input'}>
        {feito ? <Icone icone={Check} cor="primary-foreground" tamanho={14} /> : null}
      </View>
    </Pressable>
  );
}

export default function HojeH2() {
  const router = useRouter();
  const aviso = useAviso();
  const comemorar = useComemorar();
  const { dados, concluir, desconcluir, pagar, feita } = useDados();
  const { registrar, definirDia } = useHabitos();
  const { h, R, ctxH, habitosFeitos } = useHojeDoDia();
  const { cfg: rotina } = useRotina();
  const agora = useAgora();
  useCronometro(); // redesenha quando o cronômetro muda a previsão
  const [vista, setVista] = useState<'agenda' | 'prioridades'>('agenda');
  /* a IA conectada mais recente (os acessos do login OAuth): o botão do fim abre a conversa nela */
  const [ia, setIa] = useState<{ nome: string; url: string } | null>(null);
  useFocusEffect(
    useCallback(() => {
      let vivo = true;
      void lerAcessos().then(l => {
        const a = l?.find(x => enderecoDaIa(x.nome));
        if (vivo) setIa(a ? { nome: a.nome, url: enderecoDaIa(a.nome)! } : null);
      });
      return () => {
        vivo = false;
      };
    }, []),
  );

  const itens = useMemo(() => h?.itens ?? [], [h?.itens]);
  const feitos = useMemo(() => feitosDoHoje(h?.feitas ?? [], dados.tarefas, habitosFeitos), [h?.feitas, dados.tarefas, habitosFeitos]);
  const { agenda, prioridades } = useMemo(() => vistasDoDia(itens, feitos), [itens, feitos]);

  /* o tempo livre: até a hora de dormir da Rotina (sem Rotina, 23h), sem o turno e sem a previsão das tarefas que faltam */
  const tipo = rotina ? tipoDoDia(rotina, hojeStr()) : null;
  const linha = tipo && tipo.id !== LIVRE ? linhaDoDia(tipo, rotina?.atrasos?.[hojeStr()]) : null;
  const prev = previsaoDoDia(
    itens.flatMap(i => (i.tipo === 'tarefa' ? [i.t] : i.tipo === 'bloco' ? i.dentro : [])),
    dados.conclusoes,
    id => segundosNaTarefa(id) ?? 0,
  );
  const livre = tempoLivre(agora, linha, prev?.min ?? null);
  const insight = insightDoDia(R, livre);
  const fimH = `${String(Math.floor((livre.ate % 1440) / 60)).padStart(2, '0')}:${String(livre.ate % 60).padStart(2, '0')}`;

  /* o círculo: conclui, paga ou marca, com Desfazer no aviso; o que pede escolha abre a página de sempre */
  const resolver = (i: ItemHoje) => {
    if (i.tipo === 'tarefa') {
      const desfazer = concluir(i.t);
      aviso(feita(i.t), { desfazer });
      if (R && R.feitas + 1 >= R.total) comemorar();
    } else if (i.tipo === 'conta') {
      if (!i.simples || i.valor == null) return router.navigate({ pathname: '/conta/[id]', params: { id: i.c.id, mes: i.mes } });
      aviso(`${i.titulo}: paga, ${brl(i.valor)}`, { desfazer: pagar(i) });
    } else if (i.tipo === 'etapa') {
      aviso(`Etapa feita: ${i.titulo}`, { desfazer: registrar(i.g, 1, { note: i.x.id }).desfazer });
    } else if (i.tipo === 'refeicao' && ctxH) {
      const L = [...feitas(i.g, ctxH), i.m];
      aviso(`Refeição marcada: ${i.titulo}`, { desfazer: definirDia(i.g, L.length, ctxH.hoje, null, { m: L }) });
    } else if (i.tipo === 'feito' && i.c) {
      desconcluir(i.c);
      aviso(`${i.titulo}: volta para a lista`);
    }
  };
  /* o que não se marca de uma vez abre onde se resolve */
  const abrir = (i: ItemHoje) => {
    if (i.tipo === 'habito' || i.tipo === 'refeicao' || (i.tipo === 'feito' && i.g)) return router.navigate({ pathname: '/habito/[id]', params: { id: (i.tipo === 'feito' ? i.g! : i.g).id } });
    if (i.tipo === 'etapa') return router.navigate({ pathname: '/projeto/[id]', params: { id: i.g.id } });
    if (i.tipo === 'carro') return router.navigate('/carro');
    if (i.tipo === 'atrasadas') return router.navigate('/dinheiro');
    if (i.tipo === 'filme') return router.navigate({ pathname: '/casa/filme/[id]', params: { id: i.ref } });
    if (i.tipo === 'bloco') return router.navigate('/tarefas');
  };
  const marcavel = (i: ItemHoje) => i.tipo === 'tarefa' || i.tipo === 'conta' || i.tipo === 'etapa' || i.tipo === 'refeicao' || (i.tipo === 'feito' && !!i.c);
  const abrivel = (i: ItemHoje) => ['habito', 'refeicao', 'etapa', 'carro', 'atrasadas', 'filme', 'bloco'].includes(i.tipo) || (i.tipo === 'feito' && !!i.g);

  const lista = vista === 'agenda' ? agenda : prioridades;
  const parte = R && R.total ? R.feitas / R.total : 0;

  return (
    <TelaH2>
      <Texto estilo="rotulo" tom="suave">{diaPorExtenso()}</Texto>
      <Texto estilo="tituloGrande" className="mt-2 font-media" accessibilityRole="header">{saudacao()}.</Texto>
      <Texto tom="suave" className="mt-1">Veja o que importa para você hoje.</Texto>

      {/* o que precisa da sua atenção: uma frase, ao lado da forma da IA */}
      <CartaoH2 className="mt-6 flex-row items-center gap-3 p-3 pr-4">
        <Orbe tamanho={72} />
        <View className="flex-1 gap-1">
          <View className="flex-row items-center gap-1.5">
            <Icone icone={Sparkles} cor="destaque" tamanho={14} fino />
            <Texto estilo="detalhe" className="font-semi">Insight do dia</Texto>
          </View>
          <Texto>{insight.texto}</Texto>
          <Texto estilo="detalhe" tom="suave">{insight.base}</Texto>
        </View>
      </CartaoH2>

      {/* como está o seu dia */}
      <View className="mt-3 flex-row gap-3">
        <CartaoH2 className="flex-1">
          <Texto estilo="detalhe" tom="suave">Atividades</Texto>
          <Texto estilo="numero" className="mt-1" accessibilityLabel={R ? `${R.feitas} de ${R.total} feitas` : 'Nada para hoje'}>
            {R?.feitas ?? 0}
            <Texto estilo="numero" tom="suave"> / {R?.total ?? 0}</Texto>
          </Texto>
          <Barra parte={parte} />
        </CartaoH2>
        <CartaoH2 className="flex-1">
          <Texto estilo="detalhe" tom="suave">Tempo livre</Texto>
          <Texto estilo="numero" className="mt-1">{duracao(livre.min)}</Texto>
          <Texto estilo="detalhe" tom="suave" className="mt-2">
            {livre.rotina ? `Até dormir, ${fimH}` : `Até ${fimH}`}
          </Texto>
        </CartaoH2>
      </View>

      {/* o que fazer agora */}
      <View className="mb-3 mt-8 flex-row items-center justify-between">
        <Texto estilo="titulo" accessibilityRole="header">Seu dia</Texto>
        <Pressable accessibilityRole="button" accessibilityLabel="Abrir a Rotina" onPress={() => router.navigate('/rotina')} className="min-h-toque min-w-toque items-center justify-center">
          <Icone icone={CalendarDays} cor="muted-foreground" tamanho={20} fino />
        </Pressable>
      </View>
      <Segmentado
        rotulo="Ver o dia por"
        opcoes={[
          ['agenda', 'Agenda'],
          ['prioridades', 'Prioridades'],
        ]}
        valor={vista}
        aoMudar={setVista}
      />
      <View className="mt-2">
        {!lista.length ? (
          <Texto tom="suave" className="py-6 text-center">
            {vista === 'agenda' ? 'Nada com hora marcada hoje.' : 'Nada pendente. O resto do dia é seu.'}
          </Texto>
        ) : (
          lista.map(i => {
            const feito = i.tipo === 'feito';
            const atrasado = i.estado === 'atrasado';
            const conteudo = (
              <>
                <Texto className={feito ? 'text-muted-foreground line-through' : ''} numberOfLines={2}>
                  {i.titulo}
                </Texto>
                <Texto estilo="detalhe" tom={atrasado ? 'atrasado' : 'suave'} numberOfLines={1}>
                  {atrasado ? i.detalhe[0] ?? 'Venceu' : feito ? i.detalhe[0] ?? 'Feito' : i.tipo === 'conta' && i.valor != null ? `Conta · ${brl(i.valor)}` : ASSUNTO[i.tipo]}
                </Texto>
              </>
            );
            return (
              <View key={`${i.tipo}-${i.id}`} className="min-h-[60px] flex-row items-center">
                {vista === 'agenda' ? (
                  <Texto estilo="detalhe" tom="suave" className="w-14" style={{ fontVariant: ['tabular-nums'] }}>
                    {i.hora ?? 'Dia todo'}
                  </Texto>
                ) : null}
                <View className={vista === 'agenda' ? 'w-px self-stretch bg-border' : 'hidden'} />
                {abrivel(i) ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Abrir ${i.titulo}`} onPress={() => abrir(i)} className={vista === 'agenda' ? 'min-h-toque flex-1 justify-center py-2 pl-3 pr-2' : 'min-h-toque flex-1 justify-center py-2 pr-2'}>
                    {conteudo}
                  </Pressable>
                ) : (
                  <View className={vista === 'agenda' ? 'flex-1 py-2 pl-3 pr-2' : 'flex-1 py-2 pr-2'}>{conteudo}</View>
                )}
                {marcavel(i) ? (
                  <Circulo feito={feito} rotulo={feito ? `Desmarcar ${i.titulo}` : i.tipo === 'conta' ? `Pagar ${i.titulo}` : `Concluir ${i.titulo}`} aoTocar={() => resolver(i)} />
                ) : abrivel(i) ? (
                  <View className="min-w-toque items-center">
                    <Icone icone={ArrowUpRight} cor="muted-foreground" tamanho={18} fino />
                  </View>
                ) : (
                  <View className="min-w-toque" />
                )}
              </View>
            );
          })
        )}
      </View>

      {/* a conversa com a IA do Homya, aqui dentro (a IA que a pessoa já usa continua no Perfil, pelo conector) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Converse com o Homya"
        onPress={() => router.navigate('/h2/conversa')}
        className="mt-6 min-h-[52px] flex-row items-center gap-3 rounded-full border border-border bg-card px-4">
        <Icone icone={Sparkles} cor="muted-foreground" tamanho={18} fino />
        <Texto tom="suave" className="flex-1">Converse com o Homya</Texto>
        <Icone icone={ArrowUpRight} cor="muted-foreground" tamanho={18} fino />
      </Pressable>

      {/* a conversa é na IA da pessoa (o conector): conectada, o botão abre a conversa nela; sem conexão, leva ao Perfil */}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={ia ? `Conversar com ${ia.nome}: conectada` : 'Converse com a sua IA: conectar'}
        onPress={() => (ia?.url ? void Linking.openURL(ia.url) : router.navigate('/h2/perfil'))}
        className="mt-3 min-h-[52px] flex-row items-center gap-3 rounded-full border border-border bg-card px-4">
        <Icone icone={Sparkles} cor="muted-foreground" tamanho={18} fino />
        <View className="flex-1">
          <Texto tom={ia ? 'normal' : 'suave'}>{ia ? `Conversar com ${ia.nome}` : 'Converse com a sua IA'}</Texto>
          {ia ? (
            <View className="flex-row items-center gap-1.5">
              <View className="h-1.5 w-1.5 rounded-full bg-success" />
              <Texto estilo="detalhe" tom="suave">Conectada</Texto>
            </View>
          ) : null}
        </View>
        <Icone icone={ArrowUpRight} cor="muted-foreground" tamanho={18} fino />
      </Pressable>
    </TelaH2>
  );
}
