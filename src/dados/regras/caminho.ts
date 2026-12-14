/* "Seu caminho" no alto de Finanças (Finanças completa, Gus 12/12/2026): a etapa em que a pessoa está e o próximo passo, em uma
   frase. Regras sem tela, testadas em __tests__/dividas-rota.test.ts. As 4 etapas, na ordem:
   1. Sair do vermelho: há dívida com saldo. O passo é a parcela do mês da primeira dívida da ordem.
   2. Montar a reserva: sem dívida, a reserva ainda não cobre 3 meses das contas.
   3. Planejar o mês: com a reserva, faltam os limites do mês (o Plano).
   4. Um objetivo: tudo em dia; o passo é guardar para o objetivo mais perto de acabar.
   No lote 2 a etapa também pode vir do check-up (a pessoa responde 5 perguntas e pode mudar as respostas depois). */
import { brl } from '@/lib/datas';

export type Etapa = 1 | 2 | 3 | 4;
export const NOMES_DAS_ETAPAS: Record<Etapa, string> = { 1: 'Sair do vermelho', 2: 'Montar a reserva', 3: 'Planejar o mês', 4: 'Juntar para um objetivo' };

export type EntradaDoCaminho = {
  /* a rota das dívidas: o nome da primeira da ordem, quanto vai para ela neste mês e o dia (se a pessoa escreveu), e quando fica livre */
  divida?: { nome: string; parcela: number; dia: number | null; livre: string | null } | null;
  /* a reserva (o objetivo de guardar chamado "Reserva…") e quanto custam as contas do mês */
  reserva?: { tem: number } | null;
  contasDoMes: number;
  temPlano: boolean;
  objetivo?: { nome: string; falta: number } | null;
};

export function caminho(e: EntradaDoCaminho): { etapa: Etapa; titulo: string; detalhe: string | null; passo: string } {
  if (e.divida) {
    const d = e.divida;
    return {
      etapa: 1,
      titulo: NOMES_DAS_ETAPAS[1],
      detalhe: d.livre ? `livres em ${d.livre}` : null,
      passo: `Próximo passo: pagar ${brl(d.parcela)} em ${d.nome}${d.dia ? ` até dia ${d.dia}` : ' este mês'}`,
    };
  }
  const alvo = Math.round(e.contasDoMes * 3);
  const tem = e.reserva?.tem ?? 0;
  if (alvo > 0 && tem < alvo) {
    const pct = Math.floor((tem / alvo) * 100);
    return {
      etapa: 2,
      titulo: NOMES_DAS_ETAPAS[2],
      detalhe: e.reserva ? `${pct}% de 3 meses` : null,
      passo: e.reserva ? `Próximo passo: guardar um pouco na reserva. Faltam ${brl(alvo - tem)}` : `Próximo passo: criar a reserva de ${brl(alvo)} (3 meses das contas)`,
    };
  }
  if (!e.temPlano) return { etapa: 3, titulo: NOMES_DAS_ETAPAS[3], detalhe: null, passo: 'Próximo passo: pôr um limite para cada tipo de gasto' };
  return {
    etapa: 4,
    titulo: NOMES_DAS_ETAPAS[4],
    detalhe: null,
    passo: e.objetivo ? `Próximo passo: guardar para ${e.objetivo.nome}. Faltam ${brl(e.objetivo.falta)}` : 'Próximo passo: escolher um objetivo, como uma viagem',
  };
}

/* a reserva entre os objetivos de guardar: o que tem "reserva" no nome */
export const ehReserva = (titulo: string) => /reserva|emerg[eê]ncia/i.test(titulo);

/* "Seu próximo passo" (peças iguais, Gus 14/12/2026, DEC-M-188, print 5 aprovado): um cartão só no lugar de "Seu caminho", "Montar os
   limites" e do check-up soltos pela aba. Mostra só o próximo passo, nesta ordem: a parcela da dívida, montar os limites do mês (com a
   renda e sem limites) e o check-up (ainda não feito); depois, o passo do caminho (reserva, objetivo). O "N de 4" é a etapa do caminho. */
export type Acao = 'divida' | 'limites' | 'checkup' | 'caminho';
export type ProximoPasso = { etapa: Etapa; titulo: string; detalhe: string; acao: Acao; botao: string };

export function proximoPasso(e: EntradaDoCaminho & { temRenda: boolean; temLimites: boolean; fezCheckup: boolean; parcelaPaga?: boolean }): ProximoPasso {
  const c = caminho(e);
  const onde = [c.titulo, c.detalhe].filter(Boolean).join(' · ');
  /* a parcela do mês já paga (o Feito): o passo seguinte entra no lugar até o mês virar */
  if (e.divida && !e.parcelaPaga) {
    const d = e.divida;
    return { etapa: c.etapa, titulo: `Pagar ${brl(d.parcela)} em ${d.nome}${d.dia ? ` até dia ${d.dia}` : ' este mês'}`, detalhe: onde, acao: 'divida', botao: 'Feito' };
  }
  if (e.temRenda && !e.temLimites) return { etapa: c.etapa, titulo: 'Montar os limites do mês', detalhe: 'um limite para cada tipo de gasto', acao: 'limites', botao: 'Montar' };
  if (!e.fezCheckup) return { etapa: c.etapa, titulo: 'Fazer o check-up do dinheiro', detalhe: '5 perguntas, 2 minutos', acao: 'checkup', botao: 'Começar' };
  const passo = c.passo.replace(/^Próximo passo: /, '');
  return { etapa: c.etapa, titulo: passo[0].toUpperCase() + passo.slice(1), detalhe: onde, acao: 'caminho', botao: c.etapa === 3 ? 'Montar' : 'Guardar' };
}
