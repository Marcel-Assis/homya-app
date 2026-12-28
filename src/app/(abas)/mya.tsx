/* A aba Mya (Gus, 28/12/2026, DEC-M-250, prévia 4b-hoje-previa): a Mya virou o quinto botão do menu, no lugar da Você (que abre pela
   sua foto no alto). Aqui moram as conversas com ela (guardadas só neste aparelho, dados/chatH2.ts), quanto da Mya você já usou no mês
   e a Conectar a sua IA. A aparência da Mya, os prêmios e a energia saíram no enxugamento (DEC-M-249): ela é uma só. */
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { MessageCircle, Plug, Sparkles } from 'lucide-react-native';

import { CartaoSuaMya } from '@/components/eu/CartaoSuaMya';
import { useJanelaPlanos } from '@/components/eu/Plus';
import { CartaoVidro, DivisorSeda, LinhaSeda, SecaoSeda } from '@/components/ui';
import { CampoDaTela, TelaSeda } from '@/components/ui/TelaSeda';
import { lerConversas, quandoDaConversa, type ConversaSalva } from '@/dados/chatH2';
import { useDados } from '@/dados/dados';
import { pedirFocoNoChat } from '@/dados/focoDoChat';
import { useIALiberada } from '@/dados/homya2';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* as sugestões do campo: o que levaria vários passos à mão (Gus 28/12/2026: "convidativa", nunca o que a pessoa faz num toque) */
export const SUGESTOES_DA_MYA = ['Monta o orçamento da casa para janeiro', 'Reveza as tarefas da semana entre nós', 'Onde dá para cortar este mês?'];
const MOSTRAR = 8;

export default function AbaMya() {
  const router = useRouter();
  const { eu } = useDados();
  const { cores } = useSeda();
  const comIA = useIALiberada();
  const planos = useJanelaPlanos();
  const [conversas, setConversas] = useState<ConversaSalva[]>([]);
  /* relê ao voltar do chat, que guarda a conversa nova */
  useFocusEffect(
    useCallback(() => {
      if (eu) void lerConversas(eu).then(setConversas);
    }, [eu]),
  );
  const conversar = () => (comIA ? (pedirFocoNoChat(), router.push('/pedir')) : planos.abrir('No Homya Plus, a Mya monta, divide e confere as coisas da casa por você.'));
  const nova = () => (comIA ? (pedirFocoNoChat(), router.push({ pathname: '/pedir', params: { nova: String(Date.now()) } })) : conversar());

  return (
    <TelaSeda contexto="" titulo="Mya" semTitulo ia={{ sugestoes: SUGESTOES_DA_MYA, aba: 'hoje', aoTocar: conversar }}>
      <View style={s.blocos}>
        <CartaoSuaMya comIA={comIA} />
        <CampoDaTela />

        <SecaoSeda titulo="Conversas" acao={{ titulo: 'Nova', rotulo: 'Começar uma conversa nova com a Mya', aoTocar: nova }}>
          <CartaoVidro>
            {conversas.length ? (
              conversas.slice(0, MOSTRAR).map((c, i) => (
                <View key={c.id}>
                  {i ? <DivisorSeda /> : null}
                  <LinhaSeda
                    icone={MessageCircle}
                    titulo={c.titulo}
                    valor={quandoDaConversa(c.em)}
                    tomValor="texto-suave"
                    rotulo={`Abrir a conversa: ${c.titulo}`}
                    aoTocar={() => router.push({ pathname: '/pedir', params: { conversa: c.id } })}
                  />
                </View>
              ))
            ) : (
              <Text style={[s.vazio, { color: cores['texto-suave'] }]}>As suas conversas com a Mya ficam aqui, neste aparelho.</Text>
            )}
          </CartaoVidro>
        </SecaoSeda>

        <SecaoSeda titulo="Mais da Mya">
          <CartaoVidro>
            {!comIA ? (
              <>
                <LinhaSeda icone={Sparkles} titulo="Conhecer a Mya do Plus" detalhe="ela cria e divide as coisas da casa por frase" aoTocar={conversar} />
                <DivisorSeda />
              </>
            ) : null}
            <LinhaSeda icone={Plug} titulo="Conectar a sua IA" detalhe="ChatGPT, Claude e outras" aoTocar={() => router.push('/eu/homya2')} />
          </CartaoVidro>
        </SecaoSeda>
      </View>
    </TelaSeda>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[4] },
  vazio: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, paddingVertical: ESPACO_SEDA[2] },
});
