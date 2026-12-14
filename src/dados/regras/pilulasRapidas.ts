/* As escolhas de um toque das janelas de criar (redesenho etapa 2, Gus 10/12/2026, print 20): os dias perto (hoje, amanhã e o próximo
   sábado) e os dias de vencer da conta (a hora virou "Sem hora | Escolher hora", DEC-M-193). Puras, para os testes (__tests__/pilulas-rapidas.test.ts). */
import { somarDias } from '@/lib/datas';

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/* hoje, amanhã e o próximo sábado (o dia da faxina), sem repetir: no sábado vira o outro; na sexta, amanhã já é sábado */
export function diasPerto(hoje: string): { dia: string; titulo: string }[] {
  const d = new Date(`${hoje}T12:00:00`).getDay();
  const ate = d === 6 ? 7 : 6 - d;
  const sab = somarDias(hoje, ate);
  const lista = [
    { dia: hoje, titulo: 'Hoje' },
    { dia: somarDias(hoje, 1), titulo: 'Amanhã' },
  ];
  if (ate > 1) lista.push({ dia: sab, titulo: `${SEMANA[6]}, ${Number(sab.slice(8, 10))}` });
  return lista;
}

/* os dias em que as contas da casa mais vencem; o dia escolhido, se for outro, entra também */
export function diasDeVencer(atual: number | null): number[] {
  const base = [5, 10, 15, 20, 25];
  return atual && !base.includes(atual) ? [...base, atual].sort((a, b) => a - b) : base;
}
