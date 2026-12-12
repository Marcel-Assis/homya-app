/* Objetivos (Finanças completa, lote 1, Gus 12/12/2026): a reserva e o que a pessoa está juntando (viagem, carro…), com quanto já
   tem e quanto falta. Saiu do meio de Finanças ("Guardar e quitar") para a porta "Objetivos"; as dívidas têm a página delas.
   Cada objetivo abre a página dele (Guardei, Tirei, mudar o nome, o alvo e o prazo, excluir). A reserva sugerida é de 3 meses das
   contas (o "Seu caminho"). */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BarraSeda, BotaoSeda, CartaoVidro, DivisorSeda, SecaoSeda } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { JanelaObjetivo, useGuardar } from '@/components/dinheiro/Guardar';
import { useDados } from '@/dados/dados';
import { ehReserva } from '@/dados/regras/caminho';
import { brl } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export default function PaginaObjetivos() {
  const { dados, eu } = useDados();
  const { lista, prog } = useGuardar('tudo');
  const router = useRouter();
  const { cores } = useSeda();
  const [novo, setNovo] = useState<{ novo: true; titulo?: string } | null>(null);
  const dep = dados.membros.find(m => m.user_id === eu)?.role === 'dependent';
  const varios = dados.membros.length > 1;
  const juntar = lista.filter(g => g.kind === 'save');
  const temReserva = juntar.some(g => ehReserva(g.title));

  return (
    <Tela titulo="Objetivos" voltar={['Finanças', '/financas']} aba="financas">
      <View style={s.blocos}>
        {juntar.length ? (
          <CartaoVidro>
            {juntar.map((g, i) => {
              const P = prog(g);
              return (
                <View key={g.id}>
                  {i ? <DivisorSeda /> : null}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${g.title}: ${brl(P.tem)} de ${brl(P.alvo)}, ${P.falta}`}
                    onPress={() => router.push({ pathname: '/financas/objetivo/[id]', params: { id: g.id } })}
                    style={({ pressed }) => [s.linha, pressed && { opacity: 0.6 }]}>
                    <View style={s.topo}>
                      <Text style={[s.nome, { color: cores.texto }]}>{g.title}</Text>
                      <Text style={[s.valor, { color: cores.texto }]}>{P.alvo ? `${Math.floor(Math.min(1, P.pct) * 100)}%` : brl(P.tem)}</Text>
                    </View>
                    <BarraSeda parte={P.alvo ? P.tem / P.alvo : 0} />
                    <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{`${brl(P.tem)}${P.alvo ? ` de ${brl(P.alvo)}` : ''} · ${P.falta}${varios && g.private ? ' · só eu' : ''}`}</Text>
                  </Pressable>
                </View>
              );
            })}
          </CartaoVidro>
        ) : (
          <Text style={[s.vazio, { color: cores['texto-suave'] }]}>Viagem, reserva, um carro: crie um objetivo e anote quanto guardou a cada vez.</Text>
        )}
        {!dep ? (
          <View style={s.botoes}>
            {!temReserva ? <BotaoSeda titulo="Criar a reserva" onPress={() => setNovo({ novo: true, titulo: 'Reserva' })} /> : null}
            <BotaoSeda titulo="Novo objetivo" contorno={!temReserva} onPress={() => setNovo({ novo: true })} />
          </View>
        ) : null}
        {!temReserva ? (
          <SecaoSeda titulo="Por que uma reserva">
            <Text style={[s.vazio, { color: cores['texto-suave'] }]}>
              Com 3 meses das contas guardados, um imprevisto (o carro, o dentista, um mês sem trabalho) não vira dívida.
            </Text>
          </SecaoSeda>
        ) : null}
      </View>
      <JanelaObjetivo alvo={novo} vista="tudo" aoFechar={() => setNovo(null)} />
    </Tela>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[6] },
  linha: { gap: ESPACO_SEDA[2], paddingVertical: ESPACO_SEDA[3] },
  topo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  nome: { flex: 1, fontSize: tam(17), fontFamily: FONTE.media },
  valor: { fontSize: tam(17), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  detalhe: { fontSize: tam(14), fontFamily: FONTE.regular },
  vazio: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  botoes: { gap: ESPACO_SEDA[2] },
});
