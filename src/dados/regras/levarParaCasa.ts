/* Os textos de Levar para outra casa (v209, Gus 10/12/2026), sem tela, testados em __tests__/levar-para-casa.test.ts */
export type TipoLevar = 'tarefa' | 'conta' | 'habito' | 'lista';

const ARTIGO: Record<TipoLevar, string> = { tarefa: 'a tarefa', conta: 'a conta', habito: 'o hábito', lista: 'a lista' };

export function textoDoLevar(tipo: TipoLevar, jeito: 'mover' | 'copiar', casa: string) {
  const mover = jeito === 'mover';
  return {
    explica: mover
      ? `${ARTIGO[tipo][0].toUpperCase()}${ARTIGO[tipo].slice(1)} sai desta casa e vai com o histórico.`
      : `Fica nas duas casas. A cópia começa do zero, sem o histórico.`,
    botao: casa ? `${mover ? 'Mover' : 'Copiar'} para ${casa}` : mover ? 'Mover' : 'Copiar',
    feito: `{titulo}: ${mover ? 'foi para' : tipo === 'habito' ? 'copiado para' : 'copiada para'} ${casa}`,
  };
}

/* a confirmação de tirar alguém da casa: o que muda, em linguagem simples */
export function fraseDeTirar(nome: string, tarefas: number, contas: number) {
  const coisas = [tarefas ? `${tarefas === 1 ? 'a tarefa' : `as ${tarefas} tarefas`}` : '', contas ? `${contas === 1 ? 'a conta' : `as ${contas} contas`}` : ''].filter(Boolean);
  const lista = coisas.join(' e ');
  const sem = coisas.length ? ` ${lista[0].toUpperCase()}${lista.slice(1)} de ${nome} ${tarefas + contas === 1 ? 'fica' : 'ficam'} sem dono, para a casa dividir de novo.` : '';
  return `${nome} deixa de ver as tarefas, compras e contas desta casa.${sem} Para voltar, precisa de um convite novo.`;
}
