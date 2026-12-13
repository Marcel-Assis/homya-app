/* O fim do presente de 14 dias (print 8 do plano do Plus, ok do Gus 06/12/2026 21:35Z; DEC-M-052): uma vez, no Hoje, para quem ficou
   no Grátis. O que a casa fez no período (só números reais, os zerados somem), o que muda no Grátis sem culpa, e o caminho para o Plus.
   A regra (quando aparece) está em regras/planos.ts: presenteQueAcabou.
   Pico e fim (pente fino comercial, Gus 13/12/2026, DEC-M-163, print plus-vieses/v1 5): a janela fecha em alta com o que o PLUS fez
   pela casa (FeitoDoPlus.tsx, regras/presentePlus.ts) e, quando a loja tem a oferta de entrada do 1º ano (C-04), o preço dela ao lado do
   preço de sempre. Sem prazo inventado: a oferta é da loja para quem nunca assinou, então o texto não diz "só até tal dia". */
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { ListaDoFeito, useFeitoDoPlus } from '@/components/eu/FeitoDoPlus';
import { tentarPresentePendente } from '@/dados/boasvindas';
import { lojaDisponivel, lojaPacotes, type Pacote } from '@/dados/loja';
import { pacoteDe, precoDeEntrada } from '@/dados/regras/loja';
import { FRASE_NO_GRATIS } from '@/dados/regras/presentePlus';
import { brl } from '@/lib/datas';
import { useDados } from '@/dados/dados';
import { usePerfil } from '@/dados/perfil';
import { PLAN_MONEY, presenteQueAcabou } from '@/dados/regras/planos';
import { gravar, ler } from '@/lib/guardado';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

export function FimDoPresente() {
  const router = useRouter();
  const { cores } = useSeda();
  const { dados, eu, recarregar } = useDados();
  /* o presente que não abriu nas boas-vindas por falta de internet: tenta de novo uma vez ao abrir o Hoje */
  useEffect(() => {
    void tentarPresentePendente(Platform.OS === 'web').then(ok => ok && recarregar());
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { ligados } = usePerfil();
  const fim = ligados && eu ? presenteQueAcabou(eu, dados.perfil.planos) : null;
  const chave = fim && eu ? `homya-fim-presente-${eu}-${fim.ate}` : '';
  const [aberta, setAberta] = useState(false);
  const [pacotes, setPacotes] = useState<Pacote[] | null>(null);
  useEffect(() => {
    if (chave) void ler<boolean>(chave, false).then(visto => setAberta(!visto));
  }, [chave]);
  /* a oferta de entrada do Plus Casa no anual, se a loja tiver (só no app instalado) */
  useEffect(() => {
    if (aberta && lojaDisponivel()) void lojaPacotes().then(setPacotes);
  }, [aberta]);
  const feito = useFeitoDoPlus(fim?.de ?? '', fim?.ate ?? '');
  if (!fim || !aberta) return null;
  const fechar = () => (setAberta(false), void gravar(chave, true));
  const entrada = precoDeEntrada(pacoteDe(pacotes, 'ano', 'plus'));
  return (
    <JanelaSeda aberta titulo="O presente acabou" aoFechar={fechar}>
      <Text style={[s.chamada, { color: cores.texto }]}>{feito.length ? 'Em 14 dias, o Plus fez isto pela casa' : 'Seus 14 dias de Homya Plus acabaram'}</Text>
      {feito.length ? (
        <CartaoVidro>
          <ListaDoFeito linhas={feito} max={5} />
        </CartaoVidro>
      ) : null}
      {entrada ? (
        <CartaoVidro>
          <Text style={[s.rotulo, { color: cores.marca }]}>PARA QUEM ASSINA PELA PRIMEIRA VEZ</Text>
          <Text style={[s.oferta, { color: cores.texto }]}>{`${entrada} no 1º ano do Plus Casa`}</Text>
          <Text style={[s.texto, { color: cores['texto-suave'] }]}>{`Depois, ${brl(PLAN_MONEY.plus.ano)} por ano. Cancele na loja quando quiser.`}</Text>
        </CartaoVidro>
      ) : null}
      <CartaoVidro>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>A PARTIR DE AGORA</Text>
        <Text style={[s.texto, { color: cores.texto }]}>{FRASE_NO_GRATIS}</Text>
      </CartaoVidro>
      <View style={s.botoes}>
        <BotaoSeda titulo={entrada ? `Ficar com o Plus por ${entrada}` : 'Continuar com o Plus'} onPress={() => (fechar(), router.push('/eu/plus'))} />
        <BotaoSeda titulo="Agora não, sigo no Grátis" contorno onPress={fechar} />
      </View>
    </JanelaSeda>
  );
}

const s = StyleSheet.create({
  chamada: { fontSize: tam(24), lineHeight: tam(30), fontFamily: FONTE.media, marginBottom: ESPACO_SEDA[4] },
  oferta: { fontSize: tam(20), lineHeight: tam(26), fontFamily: FONTE.media, marginBottom: ESPACO_SEDA[1] },
  texto: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  rotulo: { fontSize: tam(12), letterSpacing: 0.8, fontFamily: FONTE.media, marginBottom: ESPACO_SEDA[2] },
  botoes: { gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[5] },
});
