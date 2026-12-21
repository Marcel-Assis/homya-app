/* Os passos da tarefa embaixo dela no Hoje, na Seda (Gus 21/12/2026: "aparecer no hoje as subtarefas"; já tinha pedido em 02/11, e os
   passos sumiram quando o Hoje passou para a Seda). Como ele descreveu: círculo na tarefa, quadrado nos passos, recuados até o nome,
   com uma linha à esquerda e a caixinha à direita, na coluna do círculo (Marcel 21/12/2026); o feito fica riscado; o contador "1 de 3" abre e fecha. A tarefa em foco (a primeira aberta com passos)
   já abre com eles. Marcar e desmarcar gravam na hora, com Desfazer, e o passo não conta como outra tarefa (marcarPasso).
   Só os seus e os de ninguém (passosNoHoje). Cores só por token da Seda. */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronDown, ChevronRight, Square, SquareCheck } from 'lucide-react-native';

import { useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { passosNoHoje, type Tarefa } from '@/dados/regras/hoje';
import { useTarefas } from '@/dados/tarefas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* o recuo até o nome da linha da agenda: a coluna da data (48), o vão, a faixa (3) e o vão */
const RECUO = 48 + ESPACO_SEDA[3] + 3 + ESPACO_SEDA[3];

export function PassosSeda({ t: t0, aberto: abertoDeInicio }: { t: Tarefa; aberto: boolean }) {
  const { cores } = useSeda();
  const { dados, eu } = useDados();
  const { marcarPasso } = useTarefas();
  const aviso = useAviso();
  const [aberto, setAberto] = useState(abertoDeInicio);
  /* o passo marcado agora: a tarefa como está nos dados (a linha pode ser de antes do último toque) */
  const t = dados.tarefas.find(x => x.id === t0.id) ?? t0;
  const ps = passosNoHoje(t, eu);
  if (!ps.length) return null;
  const feitos = ps.filter(p => p.done).length;
  const contador = `${feitos} de ${ps.length}`;
  const Seta = aberto ? ChevronDown : ChevronRight;
  return (
    <View style={s.bloco}>
      <Pressable
        onPress={() => setAberto(a => !a)}
        accessibilityRole="button"
        accessibilityState={{ expanded: aberto }}
        accessibilityLabel={`${t.title}: ${contador} passos. ${aberto ? 'Fechar' : 'Ver'} os passos`}
        style={({ pressed }) => [s.contadorToque, pressed && { opacity: 0.6 }]}>
        <View style={[s.contador, { borderColor: cores.borda }]}>
          <Text style={[s.contadorTexto, { color: cores['texto-suave'] }]}>{contador}</Text>
          <Seta color={cores['texto-suave']} size={tam(14)} strokeWidth={2} />
        </View>
      </Pressable>
      {aberto ? (
        <View style={[s.passos, { borderLeftColor: cores.borda }]}>
          {ps.map(p => {
            const Ic = p.done ? SquareCheck : Square;
            return (
              <Pressable
                key={p.id}
                onPress={() => {
                  const desfazer = marcarPasso(t, p.id);
                  aviso(p.done ? `${p.t}: volta a faltar` : `Passo feito: ${p.t}`, { desfazer });
                }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: !!p.done }}
                accessibilityLabel={p.done ? `Desmarcar o passo ${p.t}` : `Marcar o passo ${p.t}`}
                style={({ pressed }) => [s.passo, pressed && { opacity: 0.6 }]}>
                <Text style={[s.passoTexto, { color: p.done ? cores['texto-suave'] : cores.texto }, p.done && s.riscado]}>{p.t}</Text>
                {/* a caixinha à direita, na coluna do círculo da tarefa (Marcel 21/12/2026), onde o polegar alcança */}
                <View style={s.caixa}>
                  <Ic color={p.done ? cores.ok : cores['texto-suave']} size={tam(24)} strokeWidth={1.75} />
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  bloco: { marginLeft: RECUO, marginTop: -tam(6), marginBottom: ESPACO_SEDA[1] },
  contadorToque: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center', alignSelf: 'flex-start', marginTop: -tam(8), marginBottom: -tam(6) },
  contador: { flexDirection: 'row', alignItems: 'center', gap: tam(2), borderWidth: 1, borderRadius: 999, paddingHorizontal: tam(8), paddingVertical: tam(1) },
  contadorTexto: { fontSize: tam(13), fontFamily: FONTE.regular },
  passos: { borderLeftWidth: 2, paddingLeft: ESPACO_SEDA[3] },
  passo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque },
  /* a mesma caixa de toque do check da LinhaAgenda (44 px, 10 px para fora), para os dois ficarem na mesma coluna */
  caixa: { width: ESPACO_SEDA.toque, height: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center', marginRight: -tam(10) },
  passoTexto: { flex: 1, fontSize: tam(16), fontFamily: FONTE.regular },
  riscado: { textDecorationLine: 'line-through' },
});
