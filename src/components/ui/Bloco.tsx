/* Bloco de um número nas páginas (Casa, Dinheiro, hábitos): desde 31/10 é o cartão de número padrão (`Cartao`), para toda seção
   ter o mesmo cartão: o nome no alto, o número grande na cor do cartão e a linha de detalhe no pé. `quente` (pontos, prêmio,
   o que pede atenção) usa a segunda cor do gráfico (magenta → laranja). Toque abre a área. */
import { Cartao, Cartoes } from './Cartao';

type Props = { rotulo: string; valor: string; detalhe?: string; quente?: boolean; aoTocar?: () => void; className?: string };

export function Bloco({ rotulo, valor, detalhe, quente, aoTocar, className }: Props) {
  return (
    <Cartao
      nome={rotulo}
      numero={valor}
      detalhe={detalhe}
      cor={quente ? 'grafico-2' : 'grafico-1'}
      largo={className?.includes('w-full')}
      aoTocar={aoTocar}
      className={className}
    />
  );
}

/* dois blocos por linha */
export function Blocos({ children }: { children: React.ReactNode }) {
  return <Cartoes>{children}</Cartoes>;
}
