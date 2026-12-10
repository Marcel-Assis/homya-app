/* O cartão "Sua Mya" do alto do Seu perfil (Gus, 10/12/2026, redesenho etapa 2, print 17-perfil): a Mya, quanto da IA você já usou
   no mês (em %, nunca "12 de 300") e Personalizar, que abre o jeito da Mya. A figura e a porcentagem vêm das peças da Mya. */
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { CartaoVidro } from '@/components/ui/Seda';
import { BotaoPilula } from '@/components/ui/SedaLista';
import { Mya } from '@/components/ui/mya';
import { BotaoMaisPedidos } from '@/components/eu/BotaoMaisPedidos';
import { mostraMaisPedidos } from '@/dados/regras/loja';
import { mesChave } from '@/lib/datas';
import { usoEmPorcento } from '@/dados/regras/usoIA';
import { guardarUso, useUsoGuardado } from '@/dados/usoIA';
import { buscarUso } from '@/dados/chatH2';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

export function CartaoSuaMya() {
  const router = useRouter();
  const { cores } = useSeda();
  const uso = useUsoGuardado();
  const doMes = uso && uso.mes === mesChave() && uso.limite > 0 ? uso : null;
  const uso_ = usoEmPorcento(doMes ?? { usados: 0, limite: 1 });
  const texto = uso_.texto;
  return (
    <CartaoVidro>
      <View style={s.linha}>
        <Mya tamanho={tam(58)} />
        <View style={s.texto}>
          <Text style={[s.titulo, { color: cores.texto }]}>Sua Mya</Text>
          <Text style={[s.detalhe, { color: cores[uso_.tom === 'suave' ? 'texto-suave' : uso_.tom === 'alerta' ? 'alerta' : 'erro'] }]}>{texto}</Text>
        </View>
        <BotaoPilula titulo="Personalizar" rotulo="Personalizar a Mya" aoTocar={() => router.push('/eu/mya')} />
      </View>
      {/* +50 pedidos (Gus 10/12/2026): no Plus pago, a partir de 80% do mês */}
      {mostraMaisPedidos(doMes, mesChave()) ? (
        <View style={s.mais}>
          <BotaoMaisPedidos aoComprar={() => [4000, 12000].forEach(ms => setTimeout(() => buscarUso().then(u => u && guardarUso(u)), ms))} />
        </View>
      ) : null}
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  texto: { flex: 1 },
  mais: { alignItems: 'flex-start', marginTop: ESPACO_SEDA[3] },
  titulo: { fontFamily: FONTE.media, fontSize: tam(17) },
  detalhe: { fontFamily: FONTE.regular, fontSize: tam(14), marginTop: 2 },
});
