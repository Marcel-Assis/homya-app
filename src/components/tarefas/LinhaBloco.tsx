/* A tarefa com tarefas dentro no Hoje (blockRowHtml do PWA, js/dentro.js): a mãe com o horário e "1 de 3 tarefas"; logo abaixo,
   recuadas, as de dentro já feitas hoje (por você ou por alguém da casa), riscadas e com quem fez, e as que faltam, cada uma com
   o seu círculo. O círculo da mãe conclui as que faltam de uma vez; sem nenhuma faltando, fica marcado. */
import { View } from 'react-native';

import { LinhaItem, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import type { ItemHoje, Tarefa } from '@/dados/regras/hoje';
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
          <LinhaItem
            key={k.id}
            titulo={k.title}
            detalhe={k.due_time ? [hora(k.due_time.slice(0, 5))] : []}
            rotuloConcluir={`Concluir ${k.title}`}
            aoConcluir={() => aviso(feita(k), { desfazer: concluir(k) })}
            aoTocar={() => aoAbrir(k)}
            acoes={acoes(k)}
          />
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
