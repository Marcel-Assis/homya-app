/* O cartão de sugestão da IA no fim de cada tela (Gus 10/12/2026, EST-31; prints em project-files/estrategia/prints-gpt-seda/ia-*.png).
   As regras e os textos ficam em src/dados/regras/cartaoDaIA.ts: aparecer não gasta pedido; o toque abre o chat com o pedido já
   enviado. "Agora não" esconde aquele caso por 30 dias, só neste aparelho. No Grátis, a pílula diz quantos pedidos grátis restam; sem
   nenhum, o cartão vira o convite do Plus mostrando o que se perde. Cada toque é medido (ia_cartao), para saber quais casos convertem. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Sparkles } from 'lucide-react-native';

import { BotaoSeda, CartaoVidro, useAviso } from '@/components/ui';
import { JanelaPlanos } from '@/components/eu/Planos';
import { useTravas } from '@/components/eu/Plus';
import { useGuardar } from '@/components/dinheiro/Guardar';
import { useDados } from '@/dados/dados';
import { useUsoGuardado } from '@/dados/usoIA';
import { medir } from '@/dados/uso';
import { PLAN_IA } from '@/dados/regras/planos';
import { ritmo } from '@/dados/regras/guardar';
import { cartaoDaTela, casosDaTela, esconder, textoDoGratis, type TelaDoCartao } from '@/dados/regras/cartaoDaIA';
import { gravar, ler } from '@/lib/guardado';
import { hojeStr } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const tipoDoCaso = (id: string) => id.split('-').slice(0, 2).join('-');

export function CartaoSugestaoIA({ tela }: { tela: TelaDoCartao }) {
  const router = useRouter();
  const aviso = useAviso();
  const { cores } = useSeda();
  const { dados, eu, carregando } = useDados();
  const { gratis } = useTravas();
  const uso = useUsoGuardado();
  const guardar = useGuardar('tudo');
  const [escondidos, setEscondidos] = useState<Record<string, string> | null>(null);
  const [planos, setPlanos] = useState(false);
  const chave = `homya-ia-cartao-fora-${eu ?? ''}`;
  useEffect(() => {
    if (eu) ler<Record<string, string>>(chave, {}).then(setEscondidos);
  }, [eu, chave]);

  const hoje = hojeStr();
  const casos = useMemo(() => {
    if (!eu || carregando) return [];
    const dividas = guardar.lista.filter(g => g.kind === 'debt').map(g => ({ titulo: g.title, resta: guardar.prog(g).resta })).filter(x => x.resta > 0);
    const guardarAtrasado = guardar.lista
      .filter(g => g.kind === 'save' && g.created_by === eu)
      .filter(g => ritmo(g, guardar.prog(g), hoje)?.estado === 'atencao')
      .map(g => ({ titulo: g.title }));
    return casosDaTela(tela, { ...dados, dividas, guardarAtrasado }, eu, hoje, dados.casa.sozinho, new Date().getHours());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- guardar muda a cada render; os dados de que ele depende já estão aqui
  }, [tela, dados, eu, carregando, hoje]);
  const c = escondidos ? cartaoDaTela(casos, escondidos, hoje) : null;
  if (!c) return null;

  /* no Grátis: os pedidos de boas-vindas que restam (sem uso guardado, a pessoa ainda não pediu nada) */
  const semPlus = gratis || (!!uso && !uso.plus);
  const limite = uso && !uso.plus ? uso.limite : PLAN_IA.gratis;
  const restam = uso && !uso.plus ? Math.max(0, uso.limite - uso.usados) : PLAN_IA.gratis;
  const G = semPlus ? textoDoGratis(c, restam, limite) : null;
  const frase = G?.frase ?? `${c.fato} ${c.oferta}`;
  const tocar = () => {
    medir('ia_cartao', { tela, caso: tipoDoCaso(c.id), acao: G?.plus ? 'plus' : 'pedir' });
    if (G?.plus) return setPlanos(true);
    router.push({ pathname: '/pedir', params: { pedido: c.pedido, vez: String(Date.now()), ...(tela === 'pessoal' ? { de: 'eu' } : {}) } });
  };
  const agoraNao = () => {
    medir('ia_cartao', { tela, caso: tipoDoCaso(c.id), acao: 'agora_nao' });
    const antes = escondidos ?? {};
    const novo = esconder(antes, c.id, hoje);
    setEscondidos(novo);
    gravar(chave, novo);
    aviso('Esta sugestão volta daqui a 30 dias', {
      desfazer: () => {
        setEscondidos(antes);
        gravar(chave, antes);
      },
    });
  };
  return (
    <>
      <CartaoVidro>
        <View style={s.topo}>
          <Sparkles color={cores.texto} size={tam(20)} strokeWidth={2} />
          <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header" numberOfLines={2}>
            {c.titulo}
          </Text>
          {G ? (
            <View style={[s.pilula, { backgroundColor: cores.superficie }]}>
              <Text style={[s.pilulaTexto, { color: cores['texto-suave'] }]}>{G.pilula}</Text>
            </View>
          ) : null}
        </View>
        <Text style={[s.frase, { color: cores.texto }]}>{frase}</Text>
        <View style={s.botoes}>
          <BotaoSeda titulo={G?.botao ?? c.botao} contorno onPress={tocar} rotulo={G?.plus ? 'Ver o que o Plus faz' : `${c.botao} com a IA`} />
          <Pressable accessibilityRole="button" accessibilityLabel="Agora não. Esconder esta sugestão por 30 dias" onPress={agoraNao} style={s.agoraNao}>
            <Text style={[s.agoraNaoTexto, { color: cores['texto-suave'] }]}>Agora não</Text>
          </Pressable>
        </View>
      </CartaoVidro>
      {planos ? <JanelaPlanos aberta motivo={frase} aoFechar={() => setPlanos(false)} /> : null}
    </>
  );
}

const s = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  titulo: { flex: 1, fontSize: tam(18), fontFamily: FONTE.media },
  pilula: { borderRadius: RAIO_SEDA.pilula, paddingHorizontal: ESPACO_SEDA[3], paddingVertical: tam(4) },
  pilulaTexto: { fontSize: tam(13), fontFamily: FONTE.media },
  frase: { marginTop: ESPACO_SEDA[3], fontSize: tam(16), lineHeight: tam(23), fontFamily: FONTE.regular },
  botoes: { marginTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[1] },
  agoraNao: { minHeight: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  agoraNaoTexto: { fontSize: tam(15), fontFamily: FONTE.media },
});
