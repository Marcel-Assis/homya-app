/* Seu perfil › o cartão do Plus, no alto, para quem já tem (Gus 12/12/2026, print k3 em project-files/p0-avaliacao/plus-compra): o plano,
   de onde veio e até quando (renova pela loja, presente até, ou até a data do admin), quem da casa tem por ele, e "Gerenciar
   assinatura" (a página da loja) quando é da loja; senão, "Ver o Plus". O Grátis segue com o cartão Seu plano (SeuPlano.tsx).
   No presente (Gus 13/12/2026, DEC-M-163, print plus-vieses/v1 3): quantos dias faltam e "O que o Plus já fez por vocês", com os
   números de verdade da casa (FeitoDoPlus.tsx); sem nada feito ainda, a lista não aparece. */
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ListaDoFeito, useFeitoDoPlus } from '@/components/eu/FeitoDoPlus';
import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { useDados } from '@/dados/dados';
import { lojaGerenciar } from '@/dados/loja';
import { usePerfil } from '@/dados/perfil';
import { fraseDoPlano, NOME_DO_TIPO, PRESENTE_DIAS, resumoDoPlus } from '@/dados/regras/planos';
import { curto, hojeStr, somarDias } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

export function CartaoDoPlus() {
  const router = useRouter();
  const { cores } = useSeda();
  const { dados, eu } = useDados();
  const { ligados } = usePerfil(); // sem os planos ligados no painel, sem cartão (como o Seu plano)
  const r = resumoDoPlus(eu ?? '', dados.perfil.planos, dados.membros.map(m => m.user_id));
  const noPresente = r?.fonte === 'presente' && !!r.ate;
  const ate = r?.ate ?? hojeStr();
  const feito = useFeitoDoPlus(somarDias(ate, -PRESENTE_DIAS), ate);
  if (!ligados || !r || !eu) return null;
  const faltam = Math.max(0, Math.round((Date.parse(ate) - Date.parse(hojeStr())) / 86_400_000));
  const nome = (u: string) => (u === eu ? 'Você' : dados.membros.find(m => m.user_id === u)?.display_name.trim().split(/\s+/)[0] || 'Alguém');
  const quem = [eu, ...r.comigo].map(nome);
  const lista = quem.length > 1 ? `${quem.slice(0, -1).join(', ')} e ${quem[quem.length - 1]}` : quem[0];
  return (
    <CartaoVidro>
      <Text style={[s.rotulo, { color: cores.marca }]}>HOMYA PLUS</Text>
      <Text style={[s.titulo, { color: cores.texto }]}>{r.fonte === 'presente' ? 'Presente do Plus' : `Plus ${NOME_DO_TIPO[r.tipo]}`}</Text>
      <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>
        {noPresente && faltam > 0 ? `${fraseDoPlano(r, curto)} · ${faltam === 1 ? 'falta 1 dia' : `faltam ${faltam} dias`}` : fraseDoPlano(r, curto)}
      </Text>
      {noPresente && feito.length ? (
        <View style={s.feito}>
          <Text style={[s.secao, { color: cores.texto }]}>O que o Plus já fez por vocês</Text>
          <ListaDoFeito linhas={feito} max={4} />
        </View>
      ) : null}
      <View style={s.linha}>
        <Text style={[s.nome, { color: cores['texto-suave'] }]}>Quem tem</Text>
        <Text style={[s.nome, s.flex, { color: cores.texto }]} numberOfLines={2}>
          {lista}
        </Text>
      </View>
      <View style={s.botao}>
        {r.renova && r.dono === eu ? (
          <BotaoSeda titulo="Gerenciar assinatura" contorno onPress={() => void lojaGerenciar()} />
        ) : (
          <BotaoSeda titulo="Ver o Plus" contorno onPress={() => router.push('/eu/plus')} />
        )}
      </View>
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  rotulo: { fontSize: tam(12), fontFamily: FONTE.semi, letterSpacing: tam(1.2) },
  titulo: { fontSize: tam(19), fontFamily: FONTE.media, marginTop: ESPACO_SEDA[1] },
  detalhe: { fontSize: tam(14), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[1], lineHeight: tam(20) },
  linha: { flexDirection: 'row', gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[3] },
  nome: { fontSize: tam(14), fontFamily: FONTE.regular, lineHeight: tam(20) },
  flex: { flex: 1, textAlign: 'right' },
  botao: { marginTop: ESPACO_SEDA[4] },
  feito: { marginTop: ESPACO_SEDA[4] },
  secao: { fontSize: tam(16), fontFamily: FONTE.media },
});
