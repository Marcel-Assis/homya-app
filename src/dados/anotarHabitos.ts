/* A gravação do que o Anotar entendeu como registro de hábito (regras/habitos/anotar.ts), pelas mesmas gravações da página do
   hábito: o fora do plano no registro do dia da dieta, a água somada no dia, a corrida e as páginas somadas no registro de hoje
   (com o livro avançando), a noite no lugar da de hoje, o estudo na matéria e o marcar do hábito. Partes no mesmo hábito chegam
   juntas (juntarLeituras), uma gravação por hábito. Devolve o Desfazer de tudo e quantas tarefas de hoje o registro concluiu. */
import { useCallback } from 'react';

import { hojeStr } from '@/lib/datas';
import { useHabitos } from './habitos';
import { num } from './regras/habitos';
import { juntarLeituras, type LeituraHabito } from './regras/habitos/anotar';
import { extras, feitas, infoDoDia } from './regras/habitos/dieta';
import { cfgDosLivros, livrosDepois } from './regras/habitos/leitura';

export function useAnotarHabitos() {
  const { ctx, registrar, definirDia, apagarRegistro, marcar, mudarCfg } = useHabitos();
  return useCallback(
    (ls: LeituraHabito[]) => {
      const voltas: (() => void)[] = [];
      if (!ctx) return { desfazer: () => {}, n: 0 };
      let n = 0;
      const reg = (...a: Parameters<typeof registrar>) => {
        const r = registrar(...a);
        n += r.n;
        return r;
      };
      const hoje = hojeStr();
      for (const l of juntarLeituras(ls)) {
        const g = ctx.habitos.find(x => x.id === l.goal);
        if (!g) continue;
        const a = l.acao,
          meu = (nota?: string | null) =>
            ctx.entradas.find(e => e.goal_id === g.id && e.user_id === ctx.eu && e.on_day === hoje && (nota === undefined || (e.note || null) === nota));
        if (a.k === 'fora') {
          const m = feitas(g, ctx);
          voltas.push(definirDia(g, m.length, hoje, null, infoDoDia(m, [...extras(g, ctx), ...a.xs])));
        } else if (a.k === 'agua') {
          voltas.push(definirDia(g, num(meu()?.amount) + a.ml, hoje));
        } else if (a.k === 'corrida') {
          const o = meu();
          voltas.push(
            o
              ? definirDia(g, Math.round((num(o.amount) + a.km) * 100) / 100, hoje, String(Math.round((num(o.note) + a.min) * 100) / 100 || '') || null)
              : reg(g, a.km, { note: a.min ? String(a.min) : null }).desfazer,
          );
        } else if (a.k === 'paginas') {
          const o = meu(a.livro);
          voltas.push(o ? definirDia(g, num(o.amount) + a.n, hoje, o.note) : reg(g, a.n, { note: a.livro }).desfazer);
          if (a.livro) {
            const dep = livrosDepois(g, { b: a.livro, mode: a.pg != null ? 'p' : 'n', pg: String(a.pg ?? ''), n: String(a.n) }, hoje);
            voltas.push(mudarCfg(g, cfgDosLivros(g, dep.books, (g.cfg?.cur as string) ?? null)));
          }
        } else if (a.k === 'sono') {
          const o = meu(),
            volta = o ? apagarRegistro(o) : null;
          const { desfazer } = reg(g, a.h, { note: a.bed && a.wake ? `${a.bed}|${a.wake}` : null });
          voltas.push(() => (desfazer(), volta?.()));
        } else if (a.k === 'estudo') {
          voltas.push(reg(g, a.min, { note: a.sid }).desfazer);
        } else if (a.k === 'numero' || (g.kind === 'count' && a.n > 1)) {
          voltas.push(reg(g, a.n).desfazer);
        } else {
          const r = marcar(g);
          if (r.desfazer) voltas.push(r.desfazer);
        }
      }
      return { desfazer: () => [...voltas].reverse().forEach(v => v()), n };
    },
    [ctx, registrar, definirDia, apagarRegistro, marcar, mudarCfg],
  );
}
