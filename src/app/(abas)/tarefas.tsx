/* Tarefas: o que tem para fazer, de hoje em diante (a aba tasks do PWA, js/tasks.js). No alto, Lista · Dia · Mês e, morando
   junto, Seu · Da casa · Tudo (abre no Seu, como Dinheiro). A lista por dia: o que venceu, hoje, amanhã, os próximos dias pelo
   nome e o resto em "Depois"; o círculo conclui com Desfazer e o nome abre a tarefa. As feitas hoje ficam recolhidas no fim. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Check, ChevronDown, ChevronRight, ListChecks, Plus, Timer } from 'lucide-react-native';

import { useAbrirAnotar } from '@/components/Anotar';
import { VistaDia, VistaMes } from '@/components/tarefas/Agenda';
import { JanelaCompromisso, type AlvoCompromisso } from '@/components/tarefas/JanelaCompromisso';
import { JanelaTarefa, type AlvoTarefa } from '@/components/tarefas/JanelaTarefa';
import { Botao, Grupo, Icone, LinhaItem, Segmentado, Tela, Texto, Vazio, useAviso } from '@/components/ui';
import { textoDoTempo, useCronometro } from '@/dados/cronometro';
import { useDados } from '@/dados/dados';
import { detalheDaTarefa, filtrar, porDia, type Filtro } from '@/dados/regras/tarefas';
import type { Compromisso, Tarefa } from '@/dados/regras/hoje';
import { diaLocal, hojeStr } from '@/lib/datas';

export default function Tarefas() {
  const { de } = useLocalSearchParams<{ de?: string }>();
  const { dados, eu, concluir } = useDados();
  const aviso = useAviso();
  const anotar = useAbrirAnotar();
  const [vista, setVista] = useState<'lista' | 'dia' | 'mes'>('lista');
  const [filtro, setFiltro] = useState<Filtro>('seu');
  const [verFeitas, setVerFeitas] = useState(false);
  const [alvo, setAlvo] = useState<AlvoTarefa>(null);
  const [comp, setComp] = useState<AlvoCompromisso>(null);
  const [dia, setDia] = useState(hojeStr());
  const crono = useCronometro(true);
  const tCrono = crono ? dados.tarefas.find(t => t.id === crono.tarefa && t.status === 'open') : null;
  const hoje = hojeStr();
  const junto = dados.membros.length > 1;
  const minhas = useMemo(() => (eu ? filtrar(dados.tarefas, junto ? filtro : 'tudo', eu, dados.membros) : []), [dados.tarefas, dados.membros, eu, filtro, junto]);
  const grupos = useMemo(() => porDia(minhas, hoje), [minhas, hoje]);
  const abrir = { tarefa: (t: Tarefa | null, d?: string) => setAlvo({ t, dia: d }), compromisso: (e: Compromisso | null, d?: string) => setComp({ e, dia: d }) };
  const feitas = dados.conclusoes.filter(c => c.user_id === eu && diaLocal(c.completed_at) === hoje);

  return (
    <Tela titulo="Tarefas" voltar={de === 'casa' ? ['Casa', '/casa'] : de === 'aba' ? undefined : ['Hoje', '/']} contexto={de === 'aba' ? 'O que tem para fazer' : undefined}>
      <View className="mb-6 gap-3">
        <Segmentado
          rotulo="Como ver"
          opcoes={[
            ['lista', 'Lista'],
            ['dia', 'Dia'],
            ['mes', 'Mês'],
          ]}
          valor={vista}
          aoMudar={setVista}
        />
        {junto ? (
          <Segmentado
            rotulo="De quem"
            opcoes={[
              ['seu', 'Seu'],
              ['casa', 'Da casa'],
              ['tudo', 'Tudo'],
            ]}
            valor={filtro}
            aoMudar={setFiltro}
          />
        ) : null}
        {vista === 'lista' ? <Botao titulo="Nova tarefa" tipo="contorno" icone={Plus} pequeno onPress={() => setAlvo({ t: null })} /> : null}
      </View>

      {tCrono && crono ? (
        <Grupo rotulo="Cronômetro">
          <LinhaItem titulo={tCrono.title} detalhe={[crono.inicio ? textoDoTempo(crono) : `pausado em ${textoDoTempo(crono)}`]} icone={Timer} aoTocar={() => setAlvo({ t: tCrono })} rotuloTocar={`Abrir ${tCrono.title}, cronômetro ligado`} />
        </Grupo>
      ) : null}

      {vista === 'dia' ? <VistaDia tarefas={minhas} dia={dia} aoDia={setDia} abrir={abrir} /> : vista === 'mes' ? <VistaMes tarefas={minhas} dia={dia} aoDia={setDia} abrir={abrir} /> : null}

      {vista !== 'lista' ? null : grupos.length ? (
        grupos.map(g => (
          <Grupo key={g.chave} rotulo={`${g.rotulo} · ${g.tarefas.length}`}>
            {g.tarefas.map(t => (
              <LinhaItem
                key={t.id}
                titulo={t.title}
                detalhe={eu ? detalheDaTarefa(t, eu, dados.membros, hoje) : []}
                estado={g.atrasado ? 'atrasado' : 'normal'}
                rotuloConcluir={`Concluir ${t.title}`}
                aoConcluir={() => aviso(`Feita: ${t.title}`, { desfazer: concluir(t) })}
                aoTocar={() => setAlvo({ t })}
              />
            ))}
          </Grupo>
        ))
      ) : (
        <Grupo>
          <Vazio icone={ListChecks} titulo="Nada para fazer" texto="Anote uma tarefa com o dia, como “lixo terça”." botao={{ titulo: 'Anotar', aoTocar: anotar }} />
        </Grupo>
      )}

      {vista === 'lista' && feitas.length ? (
        <Grupo>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: verFeitas }} onPress={() => setVerFeitas(v => !v)} className="min-h-toque flex-row items-center gap-3 px-4 py-3">
            <Icone icone={Check} tamanho={20} cor="success" />
            <Texto className="flex-1">
              {feitas.length} {feitas.length === 1 ? 'feita' : 'feitas'} hoje
            </Texto>
            <Icone icone={verFeitas ? ChevronDown : ChevronRight} tamanho={18} cor="muted-foreground" />
          </Pressable>
          {verFeitas ? feitas.map(c => <LinhaItem key={c.id} titulo={c.title} feito />) : null}
        </Grupo>
      ) : null}
      <JanelaTarefa alvo={alvo} aoFechar={() => setAlvo(null)} />
      <JanelaCompromisso alvo={comp} aoFechar={() => setComp(null)} />
    </Tela>
  );
}
