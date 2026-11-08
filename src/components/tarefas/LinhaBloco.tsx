/* A tarefa com tarefas dentro no Hoje (e, no fim, a tarefa com passos) (blockRowHtml do PWA, js/dentro.js): a mãe com o horário e "1 de 3 tarefas"; logo abaixo, os passos dela e,
   recuadas, as de dentro já feitas hoje (por você ou por alguém da casa), riscadas e com quem fez, e as que faltam, cada uma com
   o seu círculo. O círculo da mãe conclui as que faltam de uma vez; sem nenhuma faltando, fica marcado. */
import { View } from 'react-native';

import { LinhaItem, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { passosNoHoje, type ItemHoje, type Tarefa } from '@/dados/regras/hoje';
import { useTarefas } from '@/dados/tarefas';
import { COR_DO_ASSUNTO } from '@/tema/tokens';
import { regraDe } from '@/dados/regras/tarefas';
import { hojeStr, hora } from '@/lib/datas';
import { useAcoesDaTarefa } from './acoes';

type Bloco = Extract<ItemHoje, { tipo: 'bloco' }>;

export function LinhaBloco({ i, aoAbrir }: { i: Bloco; aoAbrir: (t: Tarefa) => void }) {
  const { dados, eu, concluir, feita, desconcluir } = useDados();
  const aviso = useAviso();
  const acoes = useAcoesDaTarefa();
  const nome = (u: string) => (u === eu ? 'você' : (dados.membros.find(m => m.user_id === u)?.display_name.split(' ')[0] ?? 'alguém'));
  const faltam = i.dentro;
  return (
    <View>
      <LinhaItem
        titulo={i.titulo}
        detalhe={i.detalhe}
        feito={!faltam.length}
        rotuloConcluir={faltam.length === 1 ? `Concluir a tarefa de ${i.titulo}` : `Concluir as ${faltam.length} tarefas de ${i.titulo}`}
        aoConcluir={faltam.length ? () => concluirBloco(i, concluir, aviso) : undefined}
        aoTocar={() => aoAbrir(i.t)}
      />
      {/* os passos da mãe, logo abaixo dela e antes das de dentro (Gus, 08/11: com tarefas dentro, os passos sumiam) */}
      <PassosDaTarefa t={i.t} />
      <View className="pl-8">
        {i.feitas.map(c => (
          <LinhaItem
            key={c.id}
            titulo={c.title}
            detalhe={[`feita por ${nome(c.user_id)}`]}
            feito
            riscado
            rotuloConcluir={`Desmarcar ${c.title}`}
            aoDesmarcar={c.user_id === eu || c.logged_by === eu ? () => (desconcluir(c), aviso(`${c.title}: volta para a lista`)) : undefined}
          />
        ))}
        {faltam.map(k => (
          <View key={k.id}>
            <LinhaItem
              titulo={k.title}
              detalhe={k.due_time ? [hora(k.due_time.slice(0, 5))] : []}
              rotuloConcluir={`Concluir ${k.title}`}
              aoConcluir={() => aviso(feita(k), { desfazer: concluir(k) })}
              aoTocar={() => aoAbrir(k)}
              acoes={acoes(k)}
            />
            <PassosDaTarefa t={k} />
          </View>
        ))}
      </View>
    </View>
  );
}

/* o círculo da mãe (e o Feito da capa): as que faltam de uma vez, com um Desfazer só; a última leva as outras em "junto",
   para a mãe se encerrar quando nada mais de dentro ficar aberto */
export function concluirBloco(i: Bloco, concluir: ReturnType<typeof useDados>['concluir'], aviso: ReturnType<typeof useAviso>) {
  const ks = i.dentro;
  const ds = ks.map((k, n) => concluir(k, n === ks.length - 1 ? { junto: ks.slice(0, -1).map(x => x.id) } : {}));
  aviso(`${i.titulo}: ${ks.length} ${ks.length === 1 ? 'tarefa feita' : 'tarefas feitas'}`, { desfazer: () => ds.forEach(d => d()) });
}

/* concluir a mãe pela janela dela: as de dentro de hoje (ou atrasadas) que faltam, com um Desfazer só; sem nenhuma, a mãe como
   uma tarefa comum (o círculo da mãe no PWA conclui as de dentro, nunca só a mãe) */
export function useConcluirTarefa() {
  const { dados, concluir } = useDados();
  return (t: Tarefa, o: Parameters<typeof concluir>[1] = {}) => {
    const hoje = hojeStr();
    const ks = regraDe(t).b ? dados.tarefas.filter(x => x.status === 'open' && regraDe(x).in === t.id && x.due_date <= hoje) : [];
    if (!ks.length) return { desfazer: concluir(t, o), n: 0 };
    const ds = ks.map((k, i) => concluir(k, { ...o, ...(i === ks.length - 1 ? { junto: ks.slice(0, -1).map(x => x.id) } : {}) }));
    return { desfazer: () => ds.forEach(d => d()), n: ks.length };
  };
}

/* Os passos da tarefa, logo abaixo dela no Hoje e em Tarefas (Gus, 02/11: "o hoje não aparece as sub tarefas do dia dentro da
   tarefa mãe, pra selecionar cada uma"; depois, "nem nas Tarefas"): recuados como as tarefas de dentro, cada um com o seu círculo.
   Marcar grava na hora, com Desfazer; o feito fica riscado e se desmarca no mesmo círculo. Só os seus e os de ninguém (passosNoHoje) */
export function PassosDaTarefa({ t: t0 }: { t: Tarefa }) {
  const { dados, eu } = useDados();
  const { marcarPasso } = useTarefas();
  const aviso = useAviso();
  /* o passo marcado agora: a tarefa como está nos dados (a linha pode ser de antes do último toque) */
  const t = dados.tarefas.find(x => x.id === t0.id) ?? t0;
  const ps = passosNoHoje(t, eu);
  if (!ps.length) return null;
  const marcar = (id: string, nome: string, feito: boolean) => {
    const desfazer = marcarPasso(t, id);
    aviso(feito ? `${nome}: volta a faltar` : `Passo feito: ${nome}`, { desfazer });
  };
  return (
    <View className="pl-8">
      {ps.map(p => (
        <LinhaItem
          key={p.id}
          titulo={p.t}
          feito={p.done}
          riscado={p.done}
          cor={COR_DO_ASSUNTO.tarefa}
          rotuloConcluir={p.done ? `Desmarcar o passo ${p.t}` : `Marcar o passo ${p.t}`}
          aoConcluir={p.done ? undefined : () => marcar(p.id, p.t, false)}
          aoDesmarcar={p.done ? () => marcar(p.id, p.t, true) : undefined}
        />
      ))}
    </View>
  );
}

/* A tarefa com passos no Hoje: a tarefa como sempre e, logo abaixo, os passos */
export function LinhaComPassos({ i, aoAbrir, aoConcluir }: { i: Extract<ItemHoje, { tipo: 'tarefa' }>; aoAbrir: (t: Tarefa) => void; aoConcluir: () => void }) {
  const { dados } = useDados();
  const acoes = useAcoesDaTarefa();
  const t = dados.tarefas.find(x => x.id === i.t.id) ?? i.t;
  return (
    <View>
      <LinhaItem
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        cor={COR_DO_ASSUNTO.tarefa}
        rotuloConcluir={`Concluir ${i.titulo}`}
        aoConcluir={aoConcluir}
        aoTocar={() => aoAbrir(t)}
        acoes={acoes(t)}
      />
      <PassosDaTarefa t={t} />
    </View>
  );
}
