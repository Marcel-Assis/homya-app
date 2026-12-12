/* Mais opções (projeto de UX, Gus 12/11): numa janela, só o essencial fica à vista (o quê, quanto, quando); o que nem todo mundo usa
   fica recolhido numa linha só, com o resumo do que dá para mudar embaixo do nome e, à direita, o que já foi escolhido fora do
   padrão. Um toque abre ali mesmo, sem página nova, e fica aberta até a janela fechar. */
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { SlidersHorizontal } from 'lucide-react-native';

import { Grupo, Linha } from './Lista';
import { Abre } from './Movimento';
import { Texto } from './Texto';

type Props = {
  /* o que dá para mudar ali dentro, em palavras do dia a dia ('Quem vê, quem faz e cômodo') */
  resumo: string;
  /* o que já está escolhido fora do padrão, à direita (some quando é tudo o padrão) */
  valor?: string;
  /* abre (e fica aberta até a janela fechar): começou assim, ou passou a ser pedida, como no erro de um campo daqui */
  aberta?: boolean;
  children: ReactNode;
};

export function MaisOpcoes({ resumo, valor, aberta: inicio = false, children }: Props) {
  const [aberta, setAberta] = useState(inicio);
  /* pedida aberta depois (o erro é de um campo daqui): abre e fica aberta, mesmo quando o erro some ao corrigir */
  if (inicio && !aberta) setAberta(true);
  if (!aberta)
    return (
      <Grupo>
        <Linha titulo="Mais detalhes" icone={SlidersHorizontal} detalhe={resumo} valor={valor} aoTocar={() => setAberta(true)} />
      </Grupo>
    );
  return (
    <Abre>
      <View accessibilityRole="header">
        <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
          Mais detalhes
        </Texto>
      </View>
      {children}
    </Abre>
  );
}
