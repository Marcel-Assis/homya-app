/* O cartão "Sua Mya" do alto do Seu perfil (Gus, 10/12/2026, redesenho etapa 2, print 17-perfil): a Mya, como ela está hoje (a
   energia, DEC-M-172: "Animada" e a barra), quanto da IA você já usou no mês (em %, nunca "12 de 300"; só com a Mya liberada) e
   Abrir, que leva à área dela (ver como ela está e personalizar). Aparece no Grátis também: a energia é de todo mundo. */
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { CartaoVidro } from '@/components/ui/Seda';
import { BotaoPilula } from '@/components/ui/SedaLista';
import { Mya } from '@/components/ui/mya';
import { BarraDaEnergia } from '@/components/eu/EnergiaDaMya';
import { useEnergiaDaMya } from '@/dados/energiaMya';
import { NOME_DO_HUMOR } from '@/dados/regras/energiaMya';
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
  const { hoje } = useEnergiaDaMya();
  const router = useRouter();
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
          <Text style={[s.titulo, { color: cores.texto }]}>{hoje ? `Sua Mya · ${NOME_DO_HUMOR[hoje.humor]}` : 'Sua Mya'}</Text>
          {hoje ? (
            <View style={s.barra}>
              <BarraDaEnergia feitas={hoje.feitas} meta={hoje.meta} />
            </View>
          ) : null}
          {comIA ? <Text style={[s.detalhe, { color: cores[uso_.tom === 'suave' ? 'texto-suave' : uso_.tom === 'alerta' ? 'alerta' : 'erro'] }]}>{texto}</Text> : null}
        </View>
        <BotaoPilula titulo="Abrir" rotulo="Abrir a sua Mya: ver como ela está e personalizar" aoTocar={() => router.push('/eu/mya')} />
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
  barra: { marginTop: ESPACO_SEDA[1] },
  mais: { alignItems: 'flex-start', marginTop: ESPACO_SEDA[3] },
  titulo: { fontFamily: FONTE.media, fontSize: tam(17) },
  detalhe: { fontFamily: FONTE.regular, fontSize: tam(14), marginTop: 2 },
});
