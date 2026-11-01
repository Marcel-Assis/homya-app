/* Tarefas: as de hoje ou atrasadas com quem não abre o app há 2 dias, acima da lista (zona 5), como o paradoTasksHtml do PWA:
   "Passar para mim" (com Desfazer) ou "Deixar" (some até aparecer outra). */
import { View } from 'react-native';
import { Users } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { Botao, Grupo, Icone, Texto, useAviso } from '@/components/ui';
import { useCtxCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { gravarLinha } from '@/dados/fila';
import { useDeixadas } from '@/dados/parado';
import { nomesDosParados, PARADO_DIAS, tarefasDoParado } from '@/dados/regras/casa';

export function TarefasDoParado() {
  const { dados, eu, mudar, casaId } = useDados();
  const ctx = useCtxCasa();
  const aviso = useAviso();
  const { deixadas, deixar } = useDeixadas();
  if (!ctx || !eu) return null;
  const xs = tarefasDoParado(ctx, dados.perfil.parados ?? [], deixadas);
  if (!xs.length) return null;
  const ps = [...new Set(xs.map(t => t.assigned_to as string))].map(u => dados.membros.find(m => m.user_id === u)).filter(m => !!m);
  const n = xs.length,
    um = ps.length === 1;
  const passar = (dono: Record<string, string | null>) => {
    mudar(d => ({ ...d, tarefas: d.tarefas.map(t => (t.id in dono ? { ...t, assigned_to: dono[t.id] } : t)) }));
    Object.entries(dono).forEach(([id, u]) => gravarLinha('tasks', { id }, { patch: { assigned_to: u } }, casaId));
  };
  return (
    <Grupo rotulo="Para você">
      <View className="flex-row gap-3 px-4 py-3">
        {um ? (
          <Avatar nome={ps[0].display_name} tamanho={32} foto={ps[0].photo} emoji={ps[0].avatar} />
        ) : (
          <View className="w-8 items-center">
            <Icone icone={Users} tamanho={20} cor="destaque" />
          </View>
        )}
        <View className="flex-1">
          <Texto>{`${n} tarefa${n === 1 ? '' : 's'} de hoje ${n === 1 ? 'está' : 'estão'} com ${nomesDosParados(ps)}`}</Texto>
          <Texto estilo="detalhe" tom="suave" numberOfLines={2}>
            {`${um ? 'Não abre' : 'Não abrem'} o Homya há ${PARADO_DIAS} dias: ${xs.slice(0, 3).map(t => t.title).join(', ')}${n > 3 ? '…' : ''}.`}
          </Texto>
          <View className="mt-2 flex-row gap-2">
            <Botao
              pequeno
              titulo="Passar para mim"
              onPress={() => {
                const antes = Object.fromEntries(xs.map(t => [t.id, t.assigned_to ?? null]));
                passar(Object.fromEntries(xs.map(t => [t.id, eu])));
                aviso(n === 1 ? 'A tarefa ficou com você' : `As ${n} tarefas ficaram com você`, { desfazer: () => passar(antes) });
              }}
            />
            <Botao pequeno tipo="contorno" titulo="Deixar" onPress={() => deixar(xs.map(t => t.id))} />
          </View>
        </View>
      </View>
    </Grupo>
  );
}
