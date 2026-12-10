/* A ponte da medição do painel para arquivos que uso.ts não pode importar sem ciclo (avisos.ts: uso.ts importa a sessão, que
   importa os avisos). uso.ts liga a função de verdade ao carregar; antes disso, medir não faz nada. Sem dependências de propósito. */
type Medir = (nome: string, props?: Record<string, unknown>) => void;
let atual: Medir = () => {};
export const medirNoPainel: Medir = (nome, props) => atual(nome, props);
export const ligarMedicao = (f: Medir) => {
  atual = f;
};
