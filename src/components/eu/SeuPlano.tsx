/* Seu perfil › o cartão "Seu plano" (Gus, 06/12/2026, plano de vender o Plus, print 4): o plano em que a pessoa está, o uso da IA
   no mês, em % (Gus 10/12/2026) e, no Grátis, quanto já usou dos limites que mais pesam (com a barra cheia em alerta). Toque leva à página do Plus.
   As contas vêm de regras/planos.ts (resumoDoPlano); o uso da IA, do último número que o servidor mandou (dados/usoIA.ts) */
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useTextoDoConvite } from '@/components/eu/Plus';

import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { BarraSeda } from '@/components/ui/SedaLista';
import { useDados } from '@/dados/dados';
import { usePerfil } from '@/dados/perfil';
import { meuPlano, resumoDoPlano, usado } from '@/dados/regras/planos';
import { useUsoGuardado } from '@/dados/usoIA';
import { curto, hojeStr, mesChave } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

export function CartaoSeuPlano() {
  const router = useRouter();
  const { cores } = useSeda();
  const { dados, eu } = useDados();
  const { ligados, plano } = usePerfil();
  const uso = useUsoGuardado();
  const convite = useTextoDoConvite(); // no Grátis, o presente quando ainda está livre (DEC-M-163)
  if (!ligados || !eu) return null;
  const hoje = hojeStr();
  const meu = meuPlano(eu, dados.perfil.planos);
  const r = resumoDoPlano({
    presenteAte: meu?.source === 'presente' && meu.until ? curto(meu.until.slice(0, 10)) : undefined,
    plano,
    uso,
    mes: mesChave(),
    usos: { rotinas: usado('rotinas', eu, dados, hoje), goals: usado('goals', eu, dados, hoje), bills: usado('bills', eu, dados, hoje) },
  });
  return (
    <CartaoVidro>
      <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>SEU PLANO</Text>
      <Text style={[s.titulo, { color: cores.texto }]}>{r.titulo}</Text>
      <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{r.detalhe}</Text>
      {r.linhas.map(l => {
        const cheio = l.usados >= l.limite;
        const quanto = l.porcento ? `${l.usados}% usado` : `${l.usados} de ${l.limite}`;
        return (
          <View key={l.nome} style={s.linha}>
            <View style={s.linhaTopo}>
              <Text style={[s.nome, { color: cores.texto }]}>{l.nome}</Text>
              <Text style={[s.nome, { color: cheio ? cores.alerta : cores.texto }]}>{quanto}</Text>
            </View>
            <BarraSeda parte={l.usados / l.limite} tom={cheio ? 'alerta' : 'ok'} rotulo={`${l.nome}: ${quanto}`} />
          </View>
        );
      })}
      <View style={s.botao}>
        <BotaoSeda titulo={plano === 'plus' ? r.botao : convite} contorno={plano === 'plus'} onPress={() => router.push('/eu/plus')} />
      </View>
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  rotulo: { fontSize: tam(12), fontFamily: FONTE.media, letterSpacing: 0.8 },
  titulo: { fontSize: tam(19), fontFamily: FONTE.media, marginTop: ESPACO_SEDA[1] },
  detalhe: { fontSize: tam(14), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[1], lineHeight: tam(20) },
  linha: { marginTop: ESPACO_SEDA[3], gap: ESPACO_SEDA[1] },
  linhaTopo: { flexDirection: 'row', justifyContent: 'space-between' },
  nome: { fontSize: tam(14), fontFamily: FONTE.regular },
  botao: { marginTop: ESPACO_SEDA[4] },
});
