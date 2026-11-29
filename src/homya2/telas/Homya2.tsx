import { useState } from 'react';
import type { AdaptadorLocal } from '../dados/armazenamento';
import { usePlanoDemo } from '../lab/usePlanoDemo';
import { HojePlanoDemo, FerramentaPlanoDemo } from './PlanoDemo';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BotaoLab, CartaoLab, TextoLab } from '../componentes/pecas';
import { iniciarNavegacaoHomya2, navegarHomya2, secoesHomya2 } from '../core/navegacao';
import { espacoLab, temasLab, type ModoLab } from '../tema/tokens';

/** Shell do novo produto. O hospedeiro decide autorização e oferece saída opcional.
 * Navegação inicial em memória; ainda não corresponde a rotas públicas.
 */
export function Homya2({ aoSair, modoInicial = 'claro', armazenamentoSintetico }: { aoSair?: () => void; modoInicial?: ModoLab; armazenamentoSintetico?: AdaptadorLocal }) {
  const [navegacao, definirNavegacao] = useState(iniciarNavegacaoHomya2);
  const [modo, definirModo] = useState(modoInicial);
  const cores = temasLab[modo];
  const plano = usePlanoDemo(armazenamentoSintetico);
  const atual = secoesHomya2.find(s => s.id === navegacao.atual);
  return <View style={{ flex: 1, backgroundColor: cores.fundo }}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ width: '100%', maxWidth: 720, alignSelf: 'center', padding: espacoLab.xl, gap: espacoLab.lg }}>
      <TextoLab cores={cores} papel="titulo">{atual?.nome ?? 'Hoje'}</TextoLab>
      {navegacao.atual === 'hoje' && <CartaoLab cores={cores}>
        <TextoLab cores={cores} papel="subtitulo">Seu dia</TextoLab>
        <HojePlanoDemo cores={cores} demo={plano} aoAbrirFerramentas={() => definirNavegacao(n => navegarHomya2(n, 'ferramentas'))} />
      </CartaoLab>}
      {navegacao.atual === 'ferramentas' && <CartaoLab cores={cores}>
        <TextoLab cores={cores} papel="subtitulo">Suas ferramentas</TextoLab>
        <FerramentaPlanoDemo cores={cores} demo={plano} />
      </CartaoLab>}
      {navegacao.atual === 'inteligencia' && <CartaoLab cores={cores}>
        <TextoLab cores={cores} papel="subtitulo">Inteligência pessoal</TextoLab>
        <TextoLab cores={cores}>Ainda não disponível. Nenhum dado é enviado a modelos externos.</TextoLab>
      </CartaoLab>}
      {navegacao.atual === 'ajustes' && <CartaoLab cores={cores}>
        <TextoLab cores={cores} papel="subtitulo">Aparência</TextoLab>
        <BotaoLab cores={cores} titulo={modo === 'claro' ? 'Tema escuro' : 'Tema claro'} aoTocar={() => definirModo(m => m === 'claro' ? 'escuro' : 'claro')} />
      </CartaoLab>}
      {aoSair && <BotaoLab cores={cores} titulo="Sair do ambiente experimental" aoTocar={aoSair} />}
    </ScrollView>
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderColor: cores.borda, backgroundColor: cores.superficie }}>
      {secoesHomya2.map(s => {
        const selecionada = s.id === navegacao.atual;
        return <Pressable key={s.id} accessibilityRole="tab" accessibilityState={{ selected: selecionada }} accessibilityLabel={s.nome}
          onPress={() => definirNavegacao(n => navegarHomya2(n, s.id))}
          style={{ flexGrow: 1, flexBasis: '25%', minHeight: 48, padding: espacoLab.sm, justifyContent: 'center', borderTopWidth: 3, borderColor: selecionada ? cores.destaque : cores.superficie }}>
          <Text style={{ textAlign: 'center', color: selecionada ? cores.destaque : cores.texto, fontSize: 14, fontWeight: selecionada ? '600' : '400' }}>{s.nome}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}
