/* Pessoal na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022): o cartão "Você hoje" (os hábitos em dia e as linhas de Mover e
   Dormir, que eram os três anéis) e as sugestões do campo da IA. Sem tela e sem rede; testado em __tests__/pessoal-seda.test.ts. */
import { somarDias } from '@/lib/datas';
import { doDia, num, type Ctx, type Habito } from './habitos';
import { noite } from './habitos/sono';
import { emDia, progresso, rotuloDoAnel } from './habitos/progresso';

const MOVER = ['run', 'gym'];
export const horas = (h: number) => `${Math.floor(h)}h${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

export type LinhaDoDia = { id?: string; nome: string; valor: string; per?: string; pct: number };

/* o que os três anéis mostravam, em linhas com barra: Hábitos (quantos em dia), Mover (corrida e treino) e Dormir (a última noite) */
export function voceHoje(ativos: Habito[], c: Ctx): { feitos: number; total: number; linhas: LinhaDoDia[] } {
  const feitos = ativos.filter(g => emDia(g, c)).length;
  const linhas: LinhaDoDia[] = [{ nome: 'Hábitos', valor: `${feitos} de ${ativos.length}`, per: 'em dia', pct: ativos.length ? feitos / ativos.length : 0 }];
  const mov = ativos.filter(g => MOVER.includes(g.kind));
  if (mov.length) {
    const P = mov.map(g => progresso(g, c)),
      r = rotuloDoAnel(mov[0]!, P[0]!);
    linhas.push({ id: mov[0]!.id, nome: 'Mover', valor: r.rot, per: r.per, pct: P.reduce((s, p) => s + Math.min(1, p.pct), 0) / P.length });
  }
  const dorme = ativos.find(g => g.kind === 'sleep');
  if (dorme) {
    const n = [doDia(dorme, c), doDia(dorme, c, somarDias(c.hoje, -1))].find(Boolean);
    const h = n ? noite(n).h : 0;
    linhas.push({ id: dorme.id, nome: 'Dormir', valor: n ? horas(h) : 'sem registro', per: n ? `alvo ${horas(num(dorme.target))}` : '', pct: h / (num(dorme.target) || 8) });
  }
  return { feitos, total: ativos.length, linhas };
}

/* o que o campo da IA sugere no Pessoal (troca a cada 1,5 s) */
export function sugestoesDoPessoal(o: { habito?: string | null }): string[] {
  const L = ['Quero beber 2 litros de água por dia'];
  if (o.habito) L.push(`Como fui em ${o.habito.toLowerCase()} este mês?`);
  L.push('Montar um treino de 3 dias por semana');
  L.push('Anotar a senha do wi-fi');
  L.push('Me lembrar de ligar para a minha mãe no domingo');
  return L;
}
