/* Ajustes › o cartão do Plus, no alto, para quem já tem (Gus 12/12/2026, print k3 em project-files/p0-avaliacao/plus-compra): o plano,
   de onde veio e até quando (renova pela loja, presente até, ou até a data do admin), quem da casa tem por ele, e "Gerenciar
   assinatura" (a página da loja) quando é da loja; senão, "Ver o Plus". O Grátis segue com o cartão Seu plano (SeuPlano.tsx).
   No presente (Gus 13/12/2026, DEC-M-163, print plus-vieses/v1 3): quantos dias faltam e "O que o Plus já fez por vocês", com os
   números de verdade da casa (FeitoDoPlus.tsx); sem nada feito ainda, a lista não aparece. */
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ListaDoFeito, useFeitoDoPlus } from '@/components/eu/FeitoDoPlus';
import { Crown } from 'lucide-react-native';

import { CartaoVidro } from '@/components/ui/Seda';
import { BotaoPilula } from '@/components/ui/SedaLista';
import { useDados } from '@/dados/dados';
import { lojaGerenciar } from '@/dados/loja';
import { usePerfil } from '@/dados/perfil';
import { NOME_DO_TIPO, PRESENTE_DIAS, resumoDoPlus } from '@/dados/regras/planos';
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
  /* compacto (Gus 13/12/2026, "deixe o perfil mais compacto"): uma linha só, no mesmo molde do cartão Sua Mya logo abaixo
     (ícone, nome, uma linha de detalhe e a pílula à direita); o nome do plano não se repete (o selo do alto saiu) */
  const quando = r.fonte === 'presente'
    ? (r.ate ? `até ${curto(r.ate)}${faltam > 0 ? ` · ${faltam === 1 ? 'falta 1 dia' : `faltam ${faltam} dias`}` : ''}` : `${PRESENTE_DIAS} dias de presente`)
    : r.renova
      ? `renova em ${r.ate ? curto(r.ate) : 'breve'} pela ${r.fonte === 'apple' ? 'Apple' : 'Google Play'}`
      : r.ate ? `até ${curto(r.ate)}` : '';
  const para = `para ${lista.replace(/^Você/, 'você')}`;
  const detalhe = quando ? `${quando[0].toUpperCase()}${quando.slice(1)} · ${para}` : `${para[0].toUpperCase()}${para.slice(1)}`;
  const gerenciar = r.renova && r.dono === eu;
  return (
    <CartaoVidro>
      <View style={s.linha}>
        <View style={[s.icone, { backgroundColor: cores['ok-fundo'] }]}>
          <Crown color={cores.ok} size={tam(22)} strokeWidth={2} />
        </View>
        <View style={s.flex}>
          <Text style={[s.titulo, { color: cores.texto }]}>{r.fonte === 'presente' ? 'Presente do Plus' : `Plus ${NOME_DO_TIPO[r.tipo]}`}</Text>
          <Text style={[s.detalhe, { color: cores['texto-suave'] }]} numberOfLines={2}>
            {detalhe}
          </Text>
        </View>
        {gerenciar ? (
          <BotaoPilula titulo="Gerenciar" rotulo="Gerenciar a assinatura na loja" aoTocar={() => void lojaGerenciar()} />
        ) : (
          <BotaoPilula titulo="Ver" rotulo="Ver o Plus" aoTocar={() => router.push('/eu/plus')} />
        )}
      </View>
      {noPresente && feito.length ? (
        <View style={s.feito}>
          <Text style={[s.secao, { color: cores.texto }]}>O que o Plus já fez por vocês</Text>
          <ListaDoFeito linhas={feito} max={4} />
        </View>
      ) : null}
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  icone: { width: tam(48), height: tam(48), borderRadius: tam(24), alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  titulo: { fontSize: tam(17), fontFamily: FONTE.media },
  detalhe: { fontSize: tam(14), fontFamily: FONTE.regular, marginTop: 2, lineHeight: tam(20) },
  feito: { marginTop: ESPACO_SEDA[4] },
  secao: { fontSize: tam(16), fontFamily: FONTE.media },
});
