/* O menu de baixo (MenuBrilho): Hoje (a página inicial), Pessoal, Casa, Compras e Finanças (Gus 16/11), o seu perfil na foto do alto, e o + flutuante à direita. A Rotina abre pelo Hoje.
   As outras rotas são páginas dedicadas: o menu guarda o histórico, e o voltar delas recua pelo caminho que a pessoa fez.
   Trocar de aba é um fade curto (sem nada, com "reduzir movimento" ligado).
   Os dados da casa aberta, o Criar (o +), a janela do sino, os avisos tocados e os widgets da tela inicial valem para todas as abas. */
import { Tabs } from 'expo-router';

import { CriarProvider } from '@/components/CriarJanela';
import { JanelaConvidarAgora } from '@/components/casa/ConvidarAgora';
import { JanelaPedirAvisos } from '@/components/hoje/PedirAvisos';
import { JanelaAceiteSaude } from '@/components/eu/AceiteSaude';
import { JanelaBemVindoPlus } from '@/components/eu/BemVindoPlus';
import { MenuBrilho } from '@/components/MenuBrilho';
import { useMenosMovimento } from '@/components/ui';
import { SinoProvider } from '@/components/Sino';
import { useOuvirAvisos } from '@/dados/avisos';
import { marcar } from '@/dados/abertura';
import { DadosProvider } from '@/dados/dados';
import { useSessao } from '@/dados/sessao';
import { useTema } from '@/tema/TemaProvider';
import { useComputador } from '@/tema/largura';
import { Widgets } from '@/widgets/Widgets';
import { ErroDaTela } from '@/components/comum/ErroDaTela';
import { BrilhoPeloPlano } from '@/components/eu/Plus';
import { EnergiaDaMya } from '@/components/eu/EnergiaDaMya';
import { DestinoDepois } from '@/components/eu/DestinoDepois';
import { BlocoDoDinheiro, LivreDasDividas } from '@/components/eu/blocoDoDinheiro';
import { BlocoDoDinheiroNoPlus, useLivreDasDividas } from '@/components/dinheiro/ResumoDoPlus';

/* uma tela que quebra (ou o pedaço de uma versão que já saiu do site) mostra a saída no lugar do branco sem menu */
export const ErrorBoundary = ErroDaTela;

export default function Abas() {
  const { cores } = useTema();
  const { escolherCasa } = useSessao();
  const menos = useMenosMovimento();
  /* no computador o menu mora na lateral esquerda (src/tema/largura.ts, MenuLateral) */
  const computador = useComputador();
  marcar('abas');
  useOuvirAvisos(escolherCasa); // avisos no celular: renova o código e abre a aba do aviso tocado
  return (
    <DadosProvider>
      <BrilhoPeloPlano />
      <EnergiaDaMya />
      <DestinoDepois />
      {/* o bloco do dinheiro da página do Plus (DEC-M-117), entregue por contexto para não fechar um ciclo de imports */}
      <BlocoDoDinheiro.Provider value={BlocoDoDinheiroNoPlus}>
      <LivreDasDividas.Provider value={useLivreDasDividas}>
      <CriarProvider>
        <SinoProvider>
          <Tabs backBehavior="history" tabBar={p => <MenuBrilho {...p} />} screenOptions={{ headerShown: false, tabBarPosition: computador ? 'left' : 'bottom', animation: menos ? 'none' : 'fade', sceneStyle: { backgroundColor: cores.background } }}>
            <Tabs.Screen name="index" options={{ title: 'Hoje' }} />
            <Tabs.Screen name="eu" options={{ title: 'Pessoal' }} />
            <Tabs.Screen name="rotina" options={{ title: 'Rotina' }} />
            <Tabs.Screen name="metas" options={{ title: 'Rotina' }} />
            <Tabs.Screen name="rotina" options={{ title: 'Rotina' }} />
            <Tabs.Screen name="metas" options={{ title: 'Rotina' }} />
            <Tabs.Screen name="casa" options={{ title: 'Casa' }} />
            <Tabs.Screen name="financas" options={{ title: 'Finanças' }} />
            {/* os endereços antigos de quando a aba se chamava Dinheiro (06/12/2026) */}
            <Tabs.Screen name="dinheiro" options={{ title: 'Finanças' }} />
            <Tabs.Screen name="dinheiro/[...resto]" options={{ title: 'Finanças' }} />
            <Tabs.Screen name="compras" options={{ title: 'Compras' }} />
            <Tabs.Screen name="tarefas" options={{ title: 'Tarefas' }} />
            <Tabs.Screen name="mercado" options={{ title: 'Mercado' }} />
            <Tabs.Screen name="historico" options={{ title: 'Histórico' }} />
            <Tabs.Screen name="analises" options={{ title: 'Análises' }} />
            <Tabs.Screen name="plano" options={{ title: 'Plano do mês' }} />
            <Tabs.Screen name="carro" options={{ title: 'Carro' }} />
            {/* o pedido por frase (Homya Seda, 04/12): abre pelo campo da IA */}
            <Tabs.Screen name="pedir" options={{ title: 'Peça à Mya' }} />
            <Tabs.Screen name="projeto/[id]" options={{ title: 'Projeto' }} />
            <Tabs.Screen name="comodo/[id]" options={{ title: 'Cômodo' }} />
            {/* as páginas de Finanças (as de um item trocam de item pelo endereço: porItem, em src/lib/porItem.tsx, monta de novo; nada de getId) */}
            <Tabs.Screen name="conta/[id]" options={{ title: 'Conta' }} />
            <Tabs.Screen name="financas/gastos" options={{ title: 'Gastos' }} />
            <Tabs.Screen name="financas/bolsos" options={{ title: 'Bolsos' }} />
            <Tabs.Screen name="financas/renda" options={{ title: 'Sua renda' }} />
            <Tabs.Screen name="financas/dividas" options={{ title: 'Dívidas' }} />
            <Tabs.Screen name="financas/parcelas" options={{ title: 'Parcelas no cartão' }} />
            <Tabs.Screen name="financas/checkup" options={{ title: 'Check-up do dinheiro' }} />
            <Tabs.Screen name="financas/quitei" options={{ title: 'Dívida quitada' }} />
            <Tabs.Screen name="financas/negociar" options={{ title: 'Negociar dívida' }} />
            <Tabs.Screen name="financas/coach" options={{ title: 'Sair das dívidas com a Mya' }} />
            <Tabs.Screen name="financas/imprevisto" options={{ title: 'Aconteceu um imprevisto' }} />
            <Tabs.Screen name="financas/calendario" options={{ title: 'Calendário do dinheiro' }} />
            <Tabs.Screen name="financas/virada" options={{ title: 'Virada do mês' }} />
            <Tabs.Screen name="financas/limites" options={{ title: 'Limites do mês' }} />
            <Tabs.Screen name="financas/objetivos" options={{ title: 'Objetivos' }} />
            <Tabs.Screen name="financas/categoria/[k]" options={{ title: 'Categoria' }} />
            <Tabs.Screen name="financas/objetivo/[id]" options={{ title: 'Objetivo' }} />
            <Tabs.Screen name="notas" options={{ title: 'Anotações' }} />
            <Tabs.Screen name="nota/[id]" options={{ title: 'Anotação' }} />
            <Tabs.Screen name="casa/notas" options={{ title: 'Anotações' }} />
            <Tabs.Screen name="casa/nota/[id]" options={{ title: 'Anotação' }} />
            <Tabs.Screen name="casa/pontos" options={{ title: 'Pontos e prêmios' }} />
            <Tabs.Screen name="casa/liga" options={{ title: 'Liga' }} />
            <Tabs.Screen name="casa/mural" options={{ title: 'Mural' }} />
            <Tabs.Screen name="compras/mercado-da-casa" options={{ title: 'Mercado da casa' }} />
            <Tabs.Screen name="casa/moradores" options={{ title: 'Quem mora' }} />
            <Tabs.Screen name="casa/atividade" options={{ title: 'Na casa' }} />
            <Tabs.Screen name="casa/quem-fez" options={{ title: 'Quem fez o quê' }} />
            <Tabs.Screen name="casa/morador/[id]" options={{ title: 'Morador' }} />
            <Tabs.Screen name="casa/filmes" options={{ title: 'Para assistir' }} />
            <Tabs.Screen name="casa/pets" options={{ title: 'Pets' }} />
            <Tabs.Screen name="casa/filme/[id]" options={{ title: 'Para assistir' }} />
            {/* Seu perfil (a sua foto, no alto) e as páginas dele e do Eu (cada uma precisa estar aqui: sem a linha, o endereço cai no Hoje) */}
            <Tabs.Screen name="voce" options={{ title: 'Ajustes' }} />
            <Tabs.Screen name="eu/perfil/index" options={{ title: 'Perfil' }} />
            <Tabs.Screen name="eu/perfil/titulo" options={{ title: 'Título' }} />
            <Tabs.Screen name="eu/perfil/bordas" options={{ title: 'Bordas' }} />
            <Tabs.Screen name="eu/plus" options={{ title: 'Homya Plus' }} />
            <Tabs.Screen name="eu/rotina/index" options={{ title: 'Rotina' }} />
            <Tabs.Screen name="rotina/[tipo]" options={{ title: 'Tipo de dia' }} />
            <Tabs.Screen name="eu/homya2" options={{ title: 'Conectar a sua IA' }} />
            <Tabs.Screen name="eu/ajustes/index" options={{ title: 'Ajustes' }} />
            <Tabs.Screen name="eu/ajustes/avisos" options={{ title: 'O que avisar' }} />
            <Tabs.Screen name="eu/ajustes/pausa" options={{ title: 'Pausar por uns dias' }} />
            <Tabs.Screen name="eu/aparencia" options={{ title: 'Aparência' }} />
            <Tabs.Screen name="eu/mya" options={{ title: 'Sua Mya' }} />
            <Tabs.Screen name="eu/personalizar/index" options={{ title: 'Personalizar' }} />
            <Tabs.Screen name="eu/personalizar/[secao]" options={{ title: 'Personalizar' }} />
            <Tabs.Screen name="eu/casas" options={{ title: 'Minhas casas' }} />
            <Tabs.Screen name="eu/ajuda" options={{ title: 'Ajuda' }} />
            <Tabs.Screen name="eu/novidades" options={{ title: 'Novidades' }} />
            <Tabs.Screen name="eu/mensagens" options={{ title: 'Mensagens da equipe' }} />
            <Tabs.Screen name="compras/lista/[k]" options={{ title: 'Lista' }} />
            <Tabs.Screen name="compras/compra/[id]" options={{ title: 'Compra' }} />
            <Tabs.Screen name="compras/produto/[k]" options={{ title: 'Produto' }} />
            <Tabs.Screen name="compras/ritmo/index" options={{ title: 'De quanto em quanto tempo' }} />
            <Tabs.Screen name="compras/ritmo/[k]" options={{ title: 'De quanto em quanto tempo' }} />
            <Tabs.Screen name="compras/cardapio/index" options={{ title: 'Cardápio da semana' }} />
            <Tabs.Screen name="compras/cardapio/[id]" options={{ title: 'Receita' }} />
            <Tabs.Screen name="compras/cardapio/passos/[id]" options={{ title: 'Passo a passo' }} />
            <Tabs.Screen name="eu/semana" options={{ title: 'Resumo' }} />
            <Tabs.Screen name="resumo" options={{ title: 'Resumo' }} />
            <Tabs.Screen name="eu/listas" options={{ title: 'Minhas listas' }} />
            <Tabs.Screen name="habito/[id]/index" options={{ title: 'Hábito' }} />
            <Tabs.Screen name="habito/[id]/[ex]" options={{ title: 'Exercício' }} />
            <Tabs.Screen name="habito/[id]/corrida/[dia]" options={{ title: 'Corrida' }} />
            <Tabs.Screen name="habito/[id]/livro/[livro]" options={{ title: 'Livro' }} />
            <Tabs.Screen name="habito/[id]/materia/[sid]" options={{ title: 'Matéria' }} />
          </Tabs>
          <JanelaConvidarAgora />
          <JanelaPedirAvisos />
          <JanelaAceiteSaude />
          <JanelaBemVindoPlus />
          <Widgets />
        </SinoProvider>
      </CriarProvider>
      </LivreDasDividas.Provider>
      </BlocoDoDinheiro.Provider>
    </DadosProvider>
  );
}
