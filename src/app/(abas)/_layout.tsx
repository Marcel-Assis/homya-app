/* O menu de baixo (MenuBrilho): Metas, Eu, Hoje no meio (a página inicial), Casa e Dinheiro, com os ícones próprios, e o + flutuante à direita. Compras abre pela Casa.
   As outras rotas são páginas dedicadas: o menu guarda o histórico, e o voltar delas recua pelo caminho que a pessoa fez.
   Trocar de aba é um fade curto (sem nada, com "reduzir movimento" ligado).
   Os dados da casa aberta, o Anotar (o +), a janela do sino, os avisos tocados e os widgets da tela inicial valem para todas as abas. */
import { Tabs } from 'expo-router';

import { AnotarProvider } from '@/components/Anotar';
import { JanelaConvidarAgora } from '@/components/casa/ConvidarAgora';
import { MenuBrilho } from '@/components/MenuBrilho';
import { useMenosMovimento } from '@/components/ui';
import { SinoProvider } from '@/components/Sino';
import { useOuvirAvisos } from '@/dados/avisos';
import { marcar } from '@/dados/abertura';
import { DadosProvider } from '@/dados/dados';
import { useSessao } from '@/dados/sessao';
import { useTema } from '@/tema/TemaProvider';
import { Widgets } from '@/widgets/Widgets';

export default function Abas() {
  const { cores } = useTema();
  const { escolherCasa } = useSessao();
  const menos = useMenosMovimento();
  marcar('abas');
  useOuvirAvisos(escolherCasa); // avisos no celular: renova o código e abre a aba do aviso tocado
  return (
    <DadosProvider>
      <AnotarProvider>
        <SinoProvider>
          <Tabs backBehavior="history" tabBar={p => <MenuBrilho {...p} />} screenOptions={{ headerShown: false, animation: menos ? 'none' : 'fade', sceneStyle: { backgroundColor: cores.background } }}>
            <Tabs.Screen name="index" options={{ title: 'Hoje' }} />
            <Tabs.Screen name="eu" options={{ title: 'Pessoal' }} />
            <Tabs.Screen name="metas" options={{ title: 'Metas' }} />
            <Tabs.Screen name="casa" options={{ title: 'Casa' }} />
            <Tabs.Screen name="dinheiro" options={{ title: 'Dinheiro' }} />
            <Tabs.Screen name="compras" options={{ title: 'Compras' }} />
            <Tabs.Screen name="tarefas" options={{ title: 'Tarefas' }} />
            <Tabs.Screen name="mercado" options={{ title: 'Mercado' }} />
            <Tabs.Screen name="historico" options={{ title: 'Histórico' }} />
            <Tabs.Screen name="analises" options={{ title: 'Análises' }} />
            <Tabs.Screen name="plano" options={{ title: 'Plano do mês' }} />
            <Tabs.Screen name="carro" options={{ title: 'Carro' }} />
            <Tabs.Screen name="hoje/editar" options={{ title: 'Editar Hoje' }} />
            <Tabs.Screen name="meta/[id]" options={{ title: 'Meta' }} getId={({ params }) => (params as { id?: string } | undefined)?.id} />
            <Tabs.Screen name="projeto/[id]" options={{ title: 'Projeto' }} getId={({ params }) => (params as { id?: string } | undefined)?.id} />
            <Tabs.Screen name="comodo/[id]" options={{ title: 'Cômodo' }} getId={({ params }) => (params as { id?: string } | undefined)?.id} />
            {/* as páginas de Dinheiro (as dinâmicas, uma por conta, categoria ou objetivo, para o estado não passar de uma para outra) */}
            <Tabs.Screen name="conta/[id]" options={{ title: 'Conta' }} getId={({ params }) => (params as { id?: string } | undefined)?.id} />
            <Tabs.Screen name="dinheiro/gastos" options={{ title: 'Gastos' }} />
            <Tabs.Screen name="dinheiro/bolsos" options={{ title: 'Bolsos' }} />
            <Tabs.Screen name="dinheiro/categoria/[k]" options={{ title: 'Categoria' }} getId={({ params }) => (params as { k?: string } | undefined)?.k} />
            <Tabs.Screen name="dinheiro/objetivo/[id]" options={{ title: 'Objetivo' }} getId={({ params }) => (params as { id?: string } | undefined)?.id} />
            <Tabs.Screen name="notas" options={{ title: 'Anotações' }} />
            <Tabs.Screen name="nota/[id]" options={{ title: 'Anotação' }} getId={({ params }) => params?.id} />
            <Tabs.Screen name="casa/notas" options={{ title: 'Anotações' }} />
            <Tabs.Screen name="casa/nota/[id]" options={{ title: 'Anotação' }} getId={({ params }) => params?.id} />
            <Tabs.Screen name="casa/pontos" options={{ title: 'Pontos e prêmios' }} />
            <Tabs.Screen name="casa/mural" options={{ title: 'Mural' }} />
            <Tabs.Screen name="compras/mercado-da-casa" options={{ title: 'Mercado da casa' }} />
            <Tabs.Screen name="casa/moradores" options={{ title: 'Quem mora' }} />
            <Tabs.Screen name="casa/atividade" options={{ title: 'Na casa' }} />
            <Tabs.Screen name="casa/quem-fez" options={{ title: 'Quem fez o quê' }} />
            <Tabs.Screen name="casa/morador/[id]" options={{ title: 'Morador' }} getId={({ params }) => params?.id} />
            <Tabs.Screen name="casa/filmes" options={{ title: 'Filmes' }} />
            <Tabs.Screen name="casa/filme/[id]" options={{ title: 'Filme' }} getId={({ params }) => params?.id} />
            {/* Seu perfil (a sua foto, no alto) e as páginas dele e do Eu (cada uma precisa estar aqui: sem a linha, o endereço cai no Hoje) */}
            <Tabs.Screen name="voce" options={{ title: 'Seu perfil' }} />
            <Tabs.Screen name="eu/perfil/index" options={{ title: 'Perfil' }} />
            <Tabs.Screen name="eu/perfil/titulo" options={{ title: 'Título' }} />
            <Tabs.Screen name="eu/perfil/bordas" options={{ title: 'Bordas' }} />
            <Tabs.Screen name="eu/plus" options={{ title: 'Homya Plus' }} />
            <Tabs.Screen name="eu/recompensas" options={{ title: 'Recompensas' }} />
            <Tabs.Screen name="eu/moedas" options={{ title: 'Como ganhar moedas' }} />
            <Tabs.Screen name="eu/beneficios" options={{ title: 'Benefícios' }} />
            <Tabs.Screen name="eu/ajustes/index" options={{ title: 'Ajustes' }} />
            <Tabs.Screen name="eu/ajustes/avisos" options={{ title: 'O que avisar' }} />
            <Tabs.Screen name="eu/ajustes/agenda" options={{ title: 'Agenda no celular' }} />
            <Tabs.Screen name="eu/ajustes/pausa" options={{ title: 'Pausar por uns dias' }} />
            <Tabs.Screen name="eu/aparencia" options={{ title: 'Aparência' }} />
            <Tabs.Screen name="eu/casas" options={{ title: 'Minhas casas' }} />
            <Tabs.Screen name="eu/ajuda" options={{ title: 'Ajuda' }} />
            <Tabs.Screen name="eu/novidades" options={{ title: 'Novidades' }} />
            <Tabs.Screen name="eu/mensagens" options={{ title: 'Mensagens da equipe' }} />
            <Tabs.Screen name="compras/lista/[k]" getId={({ params }) => (params as { k?: string } | undefined)?.k} options={{ title: 'Lista' }} />
            <Tabs.Screen name="compras/compra/[id]" getId={({ params }) => (params as { id?: string } | undefined)?.id} options={{ title: 'Compra' }} />
            <Tabs.Screen name="compras/produto/[k]" getId={({ params }) => (params as { k?: string } | undefined)?.k} options={{ title: 'Produto' }} />
            <Tabs.Screen name="eu/semana" options={{ title: 'Sua semana' }} />
            <Tabs.Screen name="eu/listas" options={{ title: 'Minhas listas' }} />
            <Tabs.Screen name="habito/[id]/index" options={{ title: 'Hábito' }} getId={({ params }) => (params as { id?: string } | undefined)?.id} />
            <Tabs.Screen name="habito/[id]/[ex]" options={{ title: 'Exercício' }} getId={({ params }) => (p => (p ? `${p.id}/${p.ex}` : undefined))(params as { id?: string; ex?: string } | undefined)} />
            <Tabs.Screen name="habito/[id]/corrida/[dia]" options={{ title: 'Corrida' }} getId={({ params }) => (p => (p ? `${p.id}/${p.dia}` : undefined))(params as { id?: string; dia?: string } | undefined)} />
            <Tabs.Screen name="habito/[id]/livro/[livro]" options={{ title: 'Livro' }} getId={({ params }) => (p => (p ? `${p.id}/${p.livro}` : undefined))(params as { id?: string; livro?: string } | undefined)} />
            <Tabs.Screen name="habito/[id]/materia/[sid]" options={{ title: 'Matéria' }} getId={({ params }) => (p => (p ? `${p.id}/${p.sid}` : undefined))(params as { id?: string; sid?: string } | undefined)} />
          </Tabs>
          <JanelaConvidarAgora />
          <Widgets />
        </SinoProvider>
      </AnotarProvider>
    </DadosProvider>
  );
}
