/* Excluir o que tem coisas ligadas (Gus, 31/10): a meta e os itens dela, o hábito e as tarefas que ele pôs em Tarefas, o item
   que faz parte de uma meta. A janela diz o que está ligado, onde mora e o que fica, e deixa escolher em um toque; o Desfazer
   continua no aviso depois. Sem nada ligado, ela nem abre: exclui direto, com Desfazer (desfazer em vez de confirmar). */
import { View } from 'react-native';
import { Trash2, type LucideIcon } from 'lucide-react-native';

import { Botao } from './Botao';
import { Janela } from './Janela';
import { Grupo, Linha } from './Lista';
import { Texto } from './Texto';

export type Ligado = { id: string; titulo: string; onde: string; fica?: string; icone?: LucideIcon };
export type OpcaoDeExcluir = { titulo: string; tipo: 'perigo' | 'contorno'; aoTocar: () => void };

type Props = {
  frase: string;
  rotulo?: string;
  nota?: string;
  ligados: Ligado[];
  opcoes: OpcaoDeExcluir[];
  aoCancelar: () => void;
};

/* o miolo: a frase, o que está ligado e as escolhas. Dentro de uma janela que já está aberta (o hábito na janela do Eu), ele entra
   no lugar do botão Excluir, sem abrir outra janela por cima */
export function EscolhaExcluir({ frase, rotulo, nota, ligados, opcoes, aoCancelar }: Props) {
  return (
    <View accessibilityLiveRegion="polite">
      <Texto tom="suave" className="mb-5 px-1">
        {frase}
      </Texto>
      {ligados.length ? (
        <Grupo rotulo={rotulo} nota={nota}>
          {ligados.map(x => (
            <Linha key={x.id} titulo={x.titulo} icone={x.icone} detalhe={x.fica ? `Fica: ${x.fica}` : undefined} valor={x.onde} />
          ))}
        </Grupo>
      ) : null}
      <View className="gap-3">
        {opcoes.map((o, i) => (
          <Botao key={o.titulo} titulo={o.titulo} tipo={o.tipo} icone={o.tipo === 'perigo' && i === 0 ? Trash2 : undefined} onPress={o.aoTocar} />
        ))}
        <Botao titulo="Cancelar" tipo="texto" onPress={aoCancelar} />
      </View>
    </View>
  );
}

export function JanelaExcluir({ aberta, titulo, aoFechar, ...p }: Omit<Props, 'aoCancelar'> & { aberta: boolean; titulo: string; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo={titulo} aoFechar={aoFechar}>
      <EscolhaExcluir {...p} aoCancelar={aoFechar} />
    </Janela>
  );
}
