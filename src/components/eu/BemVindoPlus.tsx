/* "Pronto, a casa é Plus!" (Gus 12/12/2026, prints k1 e k2 em project-files/p0-avaliacao/plus-compra, ok "ok" às 11:49Z): depois de
   assinar, abrir o presente ou restaurar, esta janela abre por cima de tudo. Primeiro "Confirmando com a Apple…" (a Mya apagada,
   pagamento aceito e o Plus ligando), relendo o plano do servidor até ele chegar; aí a Mya acende, com o plano, a data, o que abriu
   e quem da casa também ganhou. Passou de 1 minuto: diz que o Plus liga sozinho e que nada é cobrado de novo. */
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Loader } from 'lucide-react-native';

import { Mya } from '@/components/ui/mya';
import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { chegouOPlus, ESPERA_DO_PLUS_MS, RELER_O_PLUS_MS, useBemVindoPlus, type OrigemDoPlus } from '@/dados/bemVindoPlus';
import { useDados } from '@/dados/dados';
import { fraseDoPlano, resumoDoPlus } from '@/dados/regras/planos';
import { curto } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

const ABRIU: [string, string][] = [
  ['Finanças completa', 'Limite em cada gasto e para onde foi'],
  ['A Mya', 'Peça por frase, ela monta'],
  ['Contas e tarefas sem limite', 'No Grátis, só 3 que se repetem'],
];

export function JanelaBemVindoPlus() {
  const { origem, fechar } = useBemVindoPlus();
  return origem ? <BemVindo origem={origem} fechar={fechar} /> : null;
}

function BemVindo({ origem, fechar }: { origem: OrigemDoPlus; fechar: () => void }) {
  const { cores } = useSeda();
  const router = useRouter();
  const { dados, eu, recarregar } = useDados();
  const membros = dados.membros.map(m => m.user_id);
  const r = resumoDoPlus(eu ?? '', dados.perfil.planos, membros);
  const chegou = !!r && chegouOPlus(origem, r.fonte);
  const [demorou, setDemorou] = useState(false);
  /* relê o plano até ele chegar do servidor; depois de 1 minuto, para e explica */
  useEffect(() => {
    if (chegou) return;
    recarregar(['perfil']);
    const t = setInterval(() => recarregar(['perfil']), RELER_O_PLUS_MS);
    const fim = setTimeout(() => {
      clearInterval(t);
      setDemorou(true);
    }, ESPERA_DO_PLUS_MS);
    return () => {
      clearInterval(t);
      clearTimeout(fim);
    };
  }, [chegou]); // eslint-disable-line react-hooks/exhaustive-deps
  const loja = Platform.OS === 'android' ? 'Google Play' : 'Apple';
  const nomeDe = (u: string) => dados.membros.find(m => m.user_id === u)?.display_name.trim().split(/\s+/)[0] || 'Alguém';
  const outros = r?.comigo.map(nomeDe) ?? [];
  const casa = r?.tipo === 'plus' && outros.length > 0;
  const ir = (rota: '/financas' | '/') => {
    fechar();
    router.push(rota);
  };

  if (!chegou)
    return (
      <JanelaSeda aberta titulo="Homya Plus" aoFechar={fechar}>
        <View style={s.meio}>
          <Mya tamanho={tam(132)} acesa={false} />
          <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header" accessibilityLiveRegion="polite">
            {origem === 'presente' ? 'Abrindo o presente…' : `Confirmando com a ${loja}…`}
          </Text>
          <Text style={[s.sub, { color: cores['texto-suave'] }]}>
            {demorou ? 'Está demorando mais que o normal. O Plus liga sozinho assim que chegar, e nada é cobrado de novo.' : 'Leva só alguns segundos.'}
          </Text>
        </View>
        <CartaoVidro>
          <Passo feito texto={origem === 'presente' ? 'Presente aberto' : origem === 'restaurar' ? 'Assinatura achada na loja' : `Pagamento aceito pela ${loja}`} />
          <Passo feito={false} texto="Ligando o Plus na sua casa" />
        </CartaoVidro>
        {demorou ? <BotaoSeda titulo="Fechar" contorno onPress={fechar} /> : null}
      </JanelaSeda>
    );

  return (
    <JanelaSeda
      aberta
      titulo="Homya Plus"
      aoFechar={fechar}
      fixo={
        <View style={s.botoes}>
          <BotaoSeda titulo="Abrir Finanças" onPress={() => ir('/financas')} />
          <BotaoSeda titulo="Ir para o Hoje" contorno onPress={() => ir('/')} />
        </View>
      }>
      <View style={s.meio}>
        {/* a Mya acende na hora (apagada → acesa, com o pulinho do Pronto) */}
        <Mya tamanho={tam(132)} acesa />
        <Text style={[s.rotulo, { color: cores.marca }]}>HOMYA PLUS</Text>
        <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header" accessibilityLiveRegion="polite">
          {r?.tipo === 'eu' || !casa ? 'Pronto, você é Plus!' : 'Pronto, a casa é Plus!'}
        </Text>
        {r ? <Text style={[s.sub, { color: cores['texto-suave'] }]}>{fraseDoPlano(r, curto)}</Text> : null}
      </View>
      <CartaoVidro>
        <Text style={[s.bloco, { color: cores['texto-suave'] }]}>AGORA ESTÁ ABERTO</Text>
        {ABRIU.map(([t, d]) => (
          <Passo key={t} feito texto={t} detalhe={d} />
        ))}
      </CartaoVidro>
      {casa ? (
        <CartaoVidro>
          <Text style={[s.linha, { color: cores.texto }]}>{`${juntar(outros)} também ${outros.length > 1 ? 'ganharam' : 'ganhou'} o Plus`}</Text>
          <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>Vale para a casa toda</Text>
        </CartaoVidro>
      ) : null}
    </JanelaSeda>
  );
}

const juntar = (l: string[]) => (l.length <= 1 ? (l[0] ?? '') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);

function Passo({ feito, texto, detalhe }: { feito: boolean; texto: string; detalhe?: string }) {
  const { cores } = useSeda();
  return (
    <View style={s.passo}>
      <View style={[s.marca, feito ? { backgroundColor: cores.acao } : { borderWidth: 2, borderColor: cores.borda }]}>
        {feito ? <Check color={cores['acao-texto']} size={tam(14)} strokeWidth={3} /> : <Loader color={cores['texto-suave']} size={tam(12)} strokeWidth={2} />}
      </View>
      <View style={s.flex}>
        <Text style={[s.linha, { color: cores.texto }]}>{texto}</Text>
        {detalhe ? <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{detalhe}</Text> : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  meio: { alignItems: 'center', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[4] },
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.4), fontFamily: FONTE.semi, marginTop: ESPACO_SEDA[2] },
  titulo: { fontSize: tam(28), lineHeight: tam(34), letterSpacing: -tam(0.6), fontFamily: FONTE.media, textAlign: 'center' },
  sub: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, textAlign: 'center' },
  bloco: { fontSize: tam(11), letterSpacing: tam(1.2), fontFamily: FONTE.semi, marginBottom: ESPACO_SEDA[2] },
  passo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[2] },
  marca: { width: tam(24), height: tam(24), borderRadius: tam(12), alignItems: 'center', justifyContent: 'center' },
  linha: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.media },
  detalhe: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular },
  botoes: { gap: ESPACO_SEDA[2] },
  flex: { flex: 1 },
});
