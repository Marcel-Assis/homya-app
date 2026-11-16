/* As travas do Homya Plus (chartsLocked, planHistOk e planFull do PWA): no Grátis, com os planos ligados no admin, o gráfico vira
   uma linha que leva aos planos, o histórico mostra só o mês atual e criar além do limite abre os planos com a frase do
   limite. Nada abre sozinho: a oferta fica no lugar do que a pessoa tocou. A análise trancada aparece borrada (PreviaPlus, Gus 25/10),
   para a pessoa ver o que ganha. */
import { useState, type ReactNode } from 'react';
import { Redirect } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { ChartColumn, ChevronLeft, Gem, Lock } from 'lucide-react-native';

import { Botao, Grupo, Icone, Linha, Texto, Vazio } from '@/components/ui';
import { useTema } from '@/tema/TemaProvider';
import { usePerfil } from '@/dados/perfil';
import { useAnuncios } from '@/dados/anuncios';
import { FRASE_HISTORICO, PLAN_HIST_MESES } from '@/dados/regras/planos';
import { mesChave, somarMeses } from '@/lib/datas';
import { JanelaPlanos } from './Planos';

/* criar além do limite de hábitos (que conta também os projetos e o juntar dinheiro), em qualquer porta: o Eu, o + e a Busca */
export const FRASE_HABITOS = 'Você chegou ao limite de hábitos do Grátis. O que já existe continua igual.';

/* as páginas do Plus (planos, Recompensas, Como ganhar moedas) só existem com os planos ligados: na web o Plus fica escondido e
   liberado para todos (planoNoAparelho), e o endereço aberto direto ou pela busca volta para o Seu perfil */
export function SoComPlanos({ children }: { children: ReactNode }) {
  const { ligados } = usePerfil();
  return ligados ? <>{children}</> : <Redirect href="/voce" />;
}

/* gratis: no Grátis com os planos ligados (mais de uma casa, bordas); graficos: os gráficos e as análises estão trancados;
   histDesde: o primeiro mês que o Grátis vê ("AAAA-MM-01"), ou null */
export function useTravas() {
  const { ligados, plano } = usePerfil();
  const gratis = ligados && plano === 'free';
  return {
    gratis,
    graficos: gratis,
    histDesde: gratis ? somarMeses(mesChave(), -PLAN_HIST_MESES) : null,
  };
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
        <Linha icone={Gem} titulo={titulo} aoTocar={() => setAberta(true)} />
      </Grupo>
      <JanelaPlanos aberta={aberta} motivo={motivo} aoFechar={() => setAberta(false)} />
    </>
  );
}

/* no lugar de uma tela inteira de análise */
export function VazioPlus({ titulo, texto, motivo }: { titulo: string; texto: string; motivo: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Vazio icone={ChartColumn} titulo={titulo} texto={texto} botao={{ titulo: 'Ver o Homya Plus', aoTocar: () => setAberta(true) }} />
      <JanelaPlanos aberta={aberta} motivo={motivo} aoFechar={() => setAberta(false)} />
    </>
  );
}

/* a análise de verdade, borrada, com o convite por cima (Gus, 25/10): no Grátis, ponha o gráfico ou a seção dentro dela em vez
   de trocá-la por uma linha. Fora do Grátis (ou com os planos desligados), mostra o conteúdo como está. O conteúdo não recebe
   toque nem é lido pelo leitor de tela; quem lê ouve só o convite. */
export function PreviaPlus({ titulo, motivo, children, altura }: { titulo: string; motivo: string; children: ReactNode; altura?: number }) {
  const { graficos } = useTravas();
  const { modo } = useTema();
  const { mostra: anuncios } = useAnuncios();
  const [aberta, setAberta] = useState(false);
  if (!graficos) return <>{children}</>;
  return (
    <View className="overflow-hidden rounded-lg" style={altura ? { maxHeight: altura } : undefined}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
        {children}
      </View>
      <BlurView intensity={28} tint={modo === 'escuro' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      <View className="absolute inset-0 items-center justify-center gap-3 px-6">
        <Icone icone={Gem} tamanho={28} cor="primary" />
        <Texto estilo="corpo" className="text-center font-forte">
          {titulo}
        </Texto>
        <Botao titulo="Ver com o Homya Plus" pequeno onPress={() => setAberta(true)} />
        {/* o vídeo em troca de 24 h (anúncio premiado do AdMob; Gus, 01/11), só com os anúncios ligados e só se a pessoa quiser */}
        {anuncios ? <Botao titulo="Ver hoje com um vídeo curto" pequeno tipo="texto" onPress={() => {}} /> : null}
      </View>
      <JanelaPlanos aberta={aberta} motivo={motivo} aoFechar={() => setAberta(false)} />
    </View>
  );
}
