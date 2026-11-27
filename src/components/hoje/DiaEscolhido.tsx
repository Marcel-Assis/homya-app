/* Outro dia no Hoje (Gus, 01/11): o dia tocado na semana do alto. A capa diz quanto foi feito (dia que passou) ou quanto espera
   você (dia que vem), com "Voltar para hoje"; abaixo, a lista do dia: o que você fez e o que ficou para fazer, ou as tarefas, os
   compromissos e as contas do dia, com Nova tarefa e Novo compromisso já naquele dia. As regras ficam em dados/regras/diaEscolhido.ts. */
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CalendarDays, Film, Plus, Repeat, Wallet } from 'lucide-react-native';

import { Capa, Grupo, Linha, LinhaItem, Texto, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { diaEscolhido, resumoDoDiaEscolhido } from '@/dados/regras/diaEscolhido';
import type { PlanoNaLinha } from '@/dados/regras/linhaDoTempo';
import { textoVenceu, type Compromisso, type Tarefa } from '@/dados/regras/hoje';
import { brl, curto, DIAS_SEMANA, hojeStr, hora } from '@/lib/datas';
import { COR_DO_ASSUNTO } from '@/tema/tokens';

/* "Ontem", "Amanhã" ou "Sexta, 30/10" */
export function nomeDoDia(dia: string, hoje = hojeStr()) {
  const dt = new Date(`${dia}T12:00:00`),
    h = new Date(`${hoje}T12:00:00`);
  const dif = Math.round((dt.getTime() - h.getTime()) / 864e5);
  if (dif === -1) return 'Ontem';
  if (dif === 1) return 'Amanhã';
  const s = DIAS_SEMANA[dt.getDay()];
  return `${s[0].toUpperCase()}${s.slice(1)}, ${curto(dia)}`;
}

type Props = {
  dia: string;
  planos?:PlanoNaLinha[];
  estadoPlanos?:'carregando'|'ok'|'erro'|null;
  aoPlano?:(p:PlanoNaLinha,registrar?:boolean)=>void;
  aoRecarregarPlanos?:()=>void;
  aoHoje: () => void;
  aoTarefa: (t: Tarefa | null, dia?: string) => void;
  aoCompromisso: (e: Compromisso | null, dia?: string) => void;
};

export function DiaEscolhido({ dia, planos=[], estadoPlanos, aoPlano, aoRecarregarPlanos, aoHoje, aoTarefa, aoCompromisso }: Props) {
  const { dados, eu, concluir, feita } = useDados();
  const aviso = useAviso();
  const router = useRouter();
  const hoje = hojeStr();
  const D = useMemo(() => diaEscolhido(dados, eu ?? '', dia, hoje), [dados, eu, dia, hoje]);
  const R = resumoDoDiaEscolhido(D);
  const nome = nomeDoDia(dia, hoje);
  const tarefas = D.itens.filter(i => i.tipo === 'tarefa'),
    outros = D.itens.filter(i => i.tipo !== 'tarefa');

  const linhaAgenda = (i: (typeof D.itens)[number]) =>
    i.tipo === 'compromisso' ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={[i.hora ? hora(i.hora) : 'o dia todo', 'compromisso']}
        icone={CalendarDays}
        cor={COR_DO_ASSUNTO.compromisso}
        aoTocar={() => aoCompromisso(i.e)}
      />
    ) : i.tipo === 'filme' ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={[i.fim ? `${hora(i.hora ?? '')}–${hora(i.fim)}` : i.hora ? hora(i.hora) : '', 'sessão']}
        icone={Film}
        cor={COR_DO_ASSUNTO.casa}
        aoTocar={() =>
          router.navigate({
            pathname: '/casa/filme/[id]',
            params: { id: i.id },
          })
        }
      />
    ) : i.previsto ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={[i.hora ? hora(i.hora) : '', 'próxima vez'].filter(Boolean)}
        icone={Repeat}
        cor={COR_DO_ASSUNTO.tarefa}
        aoTocar={() => aoTarefa(i.t)}
      />
    ) : (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={[D.passou ? textoVenceu(i.t.due_date, hoje) : i.hora ? hora(i.hora) : ''].filter(Boolean)}
        estado={D.passou ? 'atrasado' : 'normal'}
        cor={COR_DO_ASSUNTO.tarefa}
        rotuloConcluir={`Concluir ${i.titulo}`}
        aoConcluir={() => aviso(feita(i.t), { desfazer: concluir(i.t) })}
        aoTocar={() => aoTarefa(i.t)}
      />
    );

  return (
    <View>
      <Capa className="mb-6" rotulo={nome}>
        <Texto estilo="titulo" className="font-regular text-capa-texto" accessibilityLiveRegion="polite">
          {R.titulo}
        </Texto>
        {R.linha ? (
          <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
            {R.linha}
          </Texto>
        ) : null}
        <View className="mt-4 flex-row">
          <Pressable accessibilityRole="button" onPress={aoHoje} className="min-h-toque flex-row items-center gap-2 rounded-full bg-primary px-5 active:opacity-80">
            <Texto estilo="botao" className="text-primary-foreground">
              Voltar para hoje
            </Texto>
          </Pressable>
        </View>
      </Capa>

      {estadoPlanos==='erro'?<LinhaItem titulo="Não foi possível atualizar os planos" detalhe={['Toque para tentar novamente']} icone={Repeat} aoTocar={aoRecarregarPlanos}/>:estadoPlanos==='carregando'?<Texto estilo="detalhe" tom="suave">Carregando planos pessoais…</Texto>:null}
      {planos.length?<Grupo rotulo={dia>hoje?'Planos pessoais · Prévia':'Planos pessoais · Histórico'}>{planos.map(p=><LinhaItem key={p.id} titulo={p.titulo} detalhe={[p.hora||'A qualquer hora',dia>hoje?'Prevista':p.feito?'Marcada':p.valorRegistro??'Sem marcação']} feito={dia<=hoje&&p.feito} icone={CalendarDays} seta aoTocar={()=>aoPlano?.(p)}/>)}</Grupo>:null}
      {D.passou ? (
        <>
          {D.feitos.length ? (
            <Grupo rotulo={`O que você fez · ${D.feitos.length}`}>
              {D.feitos.map(f => (
                <LinhaItem
                  key={f.id}
                  titulo={f.titulo}
                  feito
                  detalhe={[f.tipo === 'conta' ? `conta paga${f.valor ? ` · ${brl(f.valor)}` : ''}` : f.tipo === 'habito' ? 'hábito' : f.hora ? hora(f.hora) : ''].filter(Boolean)}
                />
              ))}
            </Grupo>
          ) : null}
          {tarefas.length ? <Grupo rotulo={`Ficou para fazer · ${tarefas.length}`}>{tarefas.map(linhaAgenda)}</Grupo> : null}
          {outros.length ? <Grupo rotulo="Na agenda">{outros.map(linhaAgenda)}</Grupo> : null}
          {!D.feitos.length && !D.itens.length && !planos.length ? (
            <Texto tom="suave" className="mb-6 px-4">
              {`Nada seu em ${nome.toLowerCase()}. O que você marca como feito aparece aqui no dia.`}
            </Texto>
          ) : null}
        </>
      ) : (
        <Grupo rotulo={D.itens.length + D.contas.length ? `Para ${nome.toLowerCase()} · ${D.itens.length + D.contas.length}` : `Para ${nome.toLowerCase()}`}>
          {D.itens.map(linhaAgenda)}
          {D.contas.map(c => (
            <LinhaItem
              key={c.id}
              titulo={c.titulo}
              detalhe={['vence neste dia']}
              icone={Wallet}
              cor={COR_DO_ASSUNTO.conta}
              direita={c.valor != null ? brl(c.valor) : undefined}
              aoTocar={() =>
                router.push({
                  pathname: '/conta/[id]',
                  params: { id: c.c.id, de: 'hoje', mes: c.mes },
                })
              }
              rotuloTocar={`${c.titulo}, vence neste dia. Abrir a conta`}
            />
          ))}
          <Linha titulo="Nova tarefa" icone={Plus} aoTocar={() => aoTarefa(null, dia)} rotuloAcessivel={`Nova tarefa para ${nome.toLowerCase()}`} />
          <Linha titulo="Novo compromisso" icone={Plus} aoTocar={() => aoCompromisso(null, dia)} rotuloAcessivel={`Novo compromisso para ${nome.toLowerCase()}`} />
        </Grupo>
      )}
    </View>
  );
}
