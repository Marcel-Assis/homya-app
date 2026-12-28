/* O cartão "Sua Mya" do alto da aba Mya (Gus, 10/12/2026, redesenho etapa 2; na aba Mya desde 28/12/2026, DEC-M-250): a Mya e quanto
   dela você já usou no mês (em %, nunca "12 de 300"; só com a Mya liberada). A energia e o Abrir (a aparência) saíram no enxugamento (DEC-M-249). */
import { StyleSheet, Text, View } from 'react-native';

import { CartaoVidro } from '@/components/ui/Seda';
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

export function CartaoSuaMya({ comIA = true }: { comIA?: boolean }) {
  const { cores } = useSeda();
  const uso = useUsoGuardado();
  const doMes = uso && uso.mes === mesChave() && uso.limite > 0 ? uso : null;
  const uso_ = usoEmPorcento(doMes ?? { usados: 0, limite: 1 });
  const texto = uso_.texto;
  return (
    <CartaoVidro>
      <View style={s.linha}>
        <Mya tamanho={tam(48)} />
        <View style={s.texto}>
          <Text style={[s.titulo, { color: cores.texto }]}>Sua Mya</Text>
          <Text style={[s.detalhe, { color: cores[!comIA || uso_.tom === 'suave' ? 'texto-suave' : uso_.tom === 'alerta' ? 'alerta' : 'erro'] }]}>
            {comIA ? texto : 'A Mya é do Homya Plus'}
          </Text>
        </View>
      </View>
      {/* +50 pedidos (Gus 10/12/2026): no Plus pago, a partir de 80% do mês */}
      {comIA && mostraMaisPedidos(doMes, mesChave()) ? (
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
