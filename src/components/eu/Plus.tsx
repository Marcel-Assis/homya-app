/* As travas do Homya Plus (chartsLocked, planHistOk e planFull do PWA): no Grátis, com os planos ligados no admin, o gráfico vira
   uma linha que leva aos planos, o histórico mostra só o mês atual e criar além do limite abre os planos com a frase do
   limite. Nada abre sozinho: a oferta fica no lugar do que a pessoa tocou. A análise trancada aparece de verdade, sem borrar e sem
   o diamante (Gus 05/12/2026: "não precisa borrar nada, mostrar efetivamente como mostrará"): o começo dela, mais apagado, e por
   cima da borda de baixo uma faixa com o que o Plus mostra e o mesmo botão dos cartões do Plus (varredura de UX, 06/12/2026). */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Redirect } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChartColumn, ChevronLeft, Lock } from 'lucide-react-native';

import { Grupo, Icone, Linha, Vazio } from '@/components/ui';
import { definirMyaAcesa } from '@/components/ui/mya';
import { usePerfil } from '@/dados/perfil';
import { FRASE_HISTORICO, PLAN_HIST_MESES, presenteLivre, textoDoConvite } from '@/dados/regras/planos';
import { useDados } from '@/dados/dados';
import { mesChave, somarMeses } from '@/lib/datas';
import { BotaoSeda } from '@/components/ui/Seda';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { JanelaPlanos } from './Planos';

/* criar além do limite de hábitos (que conta também os projetos e o juntar dinheiro), em qualquer porta: o Eu, o + e a Busca */
export const FRASE_HABITOS = 'Você chegou ao limite de hábitos do Grátis. O que já existe continua igual.';

/* as páginas do Plus (planos, Recompensas, Como ganhar moedas) só existem com os planos ligados no painel (no site também,
   pelo login, desde 12/12/2026), e o endereço aberto direto ou pela busca volta para o Seu perfil */
export function SoComPlanos({ children }: { children: ReactNode }) {
  const { ligados } = usePerfil();
  return ligados ? <>{children}</> : <Redirect href="/voce" />;
}

/* gratis: no Grátis com os planos ligados (mais de uma casa, bordas); graficos: os gráficos e as análises estão trancados;
   histDesde: o primeiro mês que o Grátis vê ("AAAA-MM-01"), ou null */
/* a Mya acesa (com o brilho) no Plus e apagada no Grátis (Gus 10/12/2026): montado uma vez no layout das abas */
export function BrilhoPeloPlano() {
  const { gratis } = useTravas();
  useEffect(() => definirMyaAcesa(!gratis), [gratis]);
  return null;
}

export function useTravas() {
  const { ligados, plano } = usePerfil();
  const gratis = ligados && plano === 'free';
  return {
    gratis,
    graficos: gratis,
    histDesde: gratis ? somarMeses(mesChave(), -PLAN_HIST_MESES) : null,
  };
}

/* o texto do botão de todo convite do Plus: "Começar 14 dias de presente" enquanto ninguém da casa usou; depois, "Ver o Homya Plus"
   (Gus 10/12/2026, DEC-M-064: sai o "Experimentar 7 dias grátis") */
export function useTextoDoConvite() {
  const { dados } = useDados();
  return textoDoConvite(presenteLivre(dados.perfil.planos));
}

/* a janela dos planos para abrir de um toque (criar além do limite): abrir(frase) e o elemento para pôr na tela */
export function useJanelaPlanos() {
  const [motivo, setMotivo] = useState<string | null>(null);
  return {
    abrir: (frase: string) => setMotivo(frase),
    janela: <JanelaPlanos aberta={motivo != null} motivo={motivo || undefined} aoFechar={() => setMotivo(null)} />,
  };
}

/* a seta do mês anterior (curadoria 01/11, aprovado pelo Gus): no Grátis, no primeiro mês que ele vê, a seta ganha o cadeado e
   abre os planos no toque, no lugar da linha "Meses anteriores no Homya Plus" que vinha antes do número que decide */
export function SetaMesAnterior({ trancado, pode, aoTocar, rotulo = 'Mês anterior' }: { trancado: boolean; pode: boolean; aoTocar: () => void; rotulo?: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={trancado ? 'Meses anteriores no Homya Plus' : rotulo}
        disabled={!trancado && !pode}
        onPress={() => (trancado ? setAberta(true) : aoTocar())}
        className="min-h-toque min-w-toque flex-row items-center justify-center">
        {trancado ? <Icone icone={Lock} tamanho={14} cor="muted-foreground" /> : null}
        <Icone icone={ChevronLeft} tamanho={22} cor={pode || trancado ? undefined : 'muted-foreground'} />
      </Pressable>
      {trancado ? <JanelaPlanos aberta={aberta} motivo={FRASE_HISTORICO} aoFechar={() => setAberta(false)} /> : null}
    </>
  );
}

/* no lugar de um gráfico ou de meses antigos: uma linha com o que o Plus mostra */
export function LinhaPlus({ titulo, motivo }: { titulo: string; motivo: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Grupo>
        <Linha icone={ChartColumn} titulo={titulo} aoTocar={() => setAberta(true)} />
      </Grupo>
      <JanelaPlanos aberta={aberta} motivo={motivo} aoFechar={() => setAberta(false)} />
    </>
  );
}

/* no lugar de uma tela inteira de análise */
export function VazioPlus({ titulo, texto, motivo }: { titulo: string; texto: string; motivo: string }) {
  const [aberta, setAberta] = useState(false);
  const convite = useTextoDoConvite(); // o presente quando ainda está livre, como todo convite (DEC-M-163)
  return (
    <>
      <Vazio icone={ChartColumn} titulo={titulo} texto={texto} botao={{ titulo: convite, aoTocar: () => setAberta(true) }} />
      <JanelaPlanos aberta={aberta} motivo={motivo} aoFechar={() => setAberta(false)} />
    </>
  );
}

/* a análise de verdade, à vista (Gus 05/12/2026): no Grátis, ponha o gráfico ou a seção dentro dela em vez de trocá-la por uma linha.
   Mostra o começo (altura, 220 por padrão), mais apagado, e embaixo a faixa do Plus com o botão do convite. Fora do Grátis
   (ou com os planos desligados), mostra o conteúdo como está. O conteúdo não recebe toque nem é lido pelo leitor de tela; quem lê
   ouve só a faixa. */
export const ALTURA_DA_PREVIA = 220;
/* dentro de uma prévia, as prévias de dentro mostram o conteúdo como está (uma faixa só, a de fora) */
const DentroDaPrevia = createContext(false);
/* perda: a frase do que já está pronto com os dados da pessoa (DEC-M-063); sem ela, a frase de sempre */
export function PreviaPlus({ titulo, motivo, children, altura = ALTURA_DA_PREVIA, perda }: { titulo: string; motivo: string; children: ReactNode; altura?: number; perda?: string }) {
  const { graficos } = useTravas();
  const { cores } = useSeda();
  const dentro = useContext(DentroDaPrevia);
  const [aberta, setAberta] = useState(false);
  const convite = useTextoDoConvite();
  if (!graficos || dentro) return <>{children}</>;
  return (
    <View style={[st.caixa, { maxHeight: altura, borderColor: cores.borda }]}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ opacity: 0.55 }}>
        <DentroDaPrevia.Provider value>{children}</DentroDaPrevia.Provider>
      </View>
      {/* a faixa nas peças da Seda, com o mesmo botão dos cartões do Plus (Codex no #382) */}
      <View style={[st.faixa, { backgroundColor: cores.superficie, borderTopColor: cores.borda }]}>
        <View style={st.textos}>
          <Text style={[st.rotulo, { color: cores.marca }]}>NO HOMYA PLUS</Text>
          <Text style={[st.titulo, { color: cores.texto }]}>{titulo}</Text>
          {/* a perda (Gus 06/12/2026): o que está aqui em cima já é dos seus dados, e no Grátis fica fechado */}
          <Text style={[st.perda, { color: cores['texto-suave'] }]}>{perda ?? 'Já está calculado com os seus dados. No Grátis, fica fechado.'}</Text>
        </View>
        <BotaoSeda titulo={convite} onPress={() => setAberta(true)} />
      </View>
      {/* a página do Plus abre por esta prévia, com os dados da pessoa (DEC-M-163) */}
      <JanelaPlanos aberta={aberta} motivo={motivo} tocou={titulo} previa={<DentroDaPrevia.Provider value>{children}</DentroDaPrevia.Provider>} aoFechar={() => setAberta(false)} />
    </View>
  );
}

const st = StyleSheet.create({
  caixa: { overflow: 'hidden', borderRadius: RAIO_SEDA.cartao, borderWidth: 1 },
  faixa: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: ESPACO_SEDA[3], padding: ESPACO_SEDA[4], borderTopWidth: 1 },
  textos: { gap: ESPACO_SEDA[1] },
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.4), fontFamily: FONTE.semi },
  titulo: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.media },
  perda: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.media },
});
