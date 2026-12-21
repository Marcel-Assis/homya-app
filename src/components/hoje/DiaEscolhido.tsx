/* Outro dia escolhido na barra do alto do Hoje (Gus 21/12/2026, print 1-hoje aprovado): no lugar da lista de hoje, a lista daquele dia,
   só para ver. Num dia que passou, o que você fez (riscado) e o que ficou para depois; num dia que vem, as tarefas (com as próximas
   vezes do que se repete), os compromissos e as sessões de filme. Nada se marca aqui; tocar abre a tarefa ou o compromisso. */
import { StyleSheet, Text, View } from 'react-native';
import { Eye } from 'lucide-react-native';

import { CartaoVidro, DivisorSeda, LinhaAgenda } from '@/components/ui';
import type { Compromisso, Tarefa } from '@/dados/regras/hoje';
import { feitasNoDia, fraseDoDiaPassado, tituloDoDia } from '@/dados/regras/barraDeDias';
import { agendaDoDia } from '@/dados/regras/tarefas';
import { colunaDaHora } from '@/dados/regras/hojeSeda';
import { useDados } from '@/dados/dados';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export function DiaEscolhido({ dia, hoje, aoAbrirTarefa, aoAbrirCompromisso }: { dia: string; hoje: string; aoAbrirTarefa: (t: Tarefa) => void; aoAbrirCompromisso: (e: Compromisso) => void }) {
  const { cores } = useSeda();
  const { dados, eu } = useDados();
  if (!eu) return null;
  const passou = dia < hoje;
  const itens = agendaDoDia(dados.tarefas, dados.compromissos, dia, hoje, eu, dados.filmes);
  const feitas = passou ? feitasNoDia(dados.conclusoes, dia, eu) : [];
  const nada = !itens.length && !feitas.length;
  return (
    <CartaoVidro solido>
      <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
        {tituloDoDia(dia, hoje)}
      </Text>
      {passou ? (
        <View style={s.frase}>
          <Eye color={cores['texto-suave']} size={tam(14)} strokeWidth={2} />
          <Text style={[s.fraseTexto, { color: cores['texto-suave'] }]}>{fraseDoDiaPassado(feitas.length, itens.length)}</Text>
        </View>
      ) : null}
      {nada ? (
        <Text style={[s.vazio, { color: cores['texto-suave'] }]}>{passou ? 'Nada ficou registrado neste dia.' : 'Nada marcado para este dia.'}</Text>
      ) : null}
      {feitas.map(c => {
        const t = c.task_id ? dados.tarefas.find(x => x.id === c.task_id) : undefined;
        const col = colunaDaHora(new Date(c.completed_at).toTimeString().slice(0, 5));
        return (
          <View key={c.id}>
            <DivisorSeda />
            <LinhaAgenda semana={col.semana} dia={col.dia} categoria="cat-limpeza" nome={c.title} feito aoTocar={t ? () => aoAbrirTarefa(t) : undefined} />
          </View>
        );
      })}
      {itens.map(i => {
        const col = colunaDaHora(i.hora);
        const detalhe =
          i.tipo === 'tarefa' ? (passou ? 'ficou para depois' : i.previsto ? 'repete' : undefined) : i.tipo === 'compromisso' ? 'compromisso' : i.tipo === 'filme' ? (i.fim ? `filme até ${i.fim}` : 'filme') : undefined;
        return (
          <View key={`${i.tipo}:${i.id}`}>
            <DivisorSeda />
            <LinhaAgenda
              semana={col.semana}
              dia={col.dia}
              categoria={i.tipo === 'tarefa' ? 'cat-limpeza' : 'cat-servicos'}
              nome={i.titulo}
              detalhe={detalhe}
              feito={false}
              aoTocar={i.tipo === 'tarefa' ? () => aoAbrirTarefa(i.t) : i.tipo === 'compromisso' ? () => aoAbrirCompromisso(i.e) : undefined}
            />
          </View>
        );
      })}
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  titulo: { fontSize: tam(22), fontFamily: FONTE.media, marginBottom: ESPACO_SEDA[1] },
  frase: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], marginBottom: ESPACO_SEDA[2] },
  fraseTexto: { flex: 1, fontSize: tam(14), fontFamily: FONTE.regular },
  vazio: { fontSize: tam(15), fontFamily: FONTE.regular, paddingVertical: ESPACO_SEDA[3] },
});
