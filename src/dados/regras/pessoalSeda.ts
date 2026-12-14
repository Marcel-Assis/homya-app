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
export function voceHoje(ativos: Habito[], c: Ctx): { feitos: number; total: number; nomes: string[]; linhas: LinhaDoDia[] } {
  const emDiaHoje = ativos.filter(g => emDia(g, c));
  const feitos = emDiaHoje.length;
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
  return { feitos, total: ativos.length, nomes: emDiaHoje.map(g => g.title), linhas };
}

/* a linha do cartão "Seus hábitos hoje": fala dos hábitos, o mesmo assunto do número (peças iguais, DEC-M-186; antes era o ritmo
   das tarefas). "Beber água e Meditar já foram", "Ler, Treinar e mais 2 já foram" */
export function fraseDosHabitos(nomes: string[], total: number): string {
  if (!total) return '';
  if (!nomes.length) return 'Nenhum ainda hoje';
  if (nomes.length >= total) return total === 1 ? 'Em dia hoje' : 'Todos em dia hoje';
  if (nomes.length === 1) return `${nomes[0]} já foi`;
  if (nomes.length === 2) return `${nomes[0]} e ${nomes[1]} já foram`;
  return `${nomes[0]}, ${nomes[1]} e mais ${nomes.length - 2} já foram`;
}

/* o que o campo da IA sugere no Pessoal (troca a cada 3 s) */
/* as frases seguem o que a casa já tem (Gus 10/12/2026: "mesmo que eu já tenha feito algo ela continua aparecendo?"): o que já existe sai e vira uma pergunta sobre ele */
export function sugestoesDoPessoal(o: { habito?: string | null; agua?: boolean; treino?: boolean }): string[] {
  const L = [o.agua ? 'Quanta água bebi esta semana?' : 'Quero beber 2 litros de água por dia'];
  if (o.habito) L.push(`Como fui em ${o.habito.toLowerCase()} este mês?`);
  L.push(o.treino ? 'Como foram os treinos este mês?' : 'Montar um treino de 3 dias por semana');
  L.push('Anotar a senha do wi-fi');
  L.push('Me lembrar de ligar para a minha mãe no domingo');
  return L;
}

/* ---------- Seu espaço (redesenho aprovado pelo Gus em 10/12/2026, prints 5-pessoal-v2 e 5b-pessoal-registrar) ---------- */

/* o que cada linha de "O que você acompanha" faz no toque da direita: soma um copo na hora (água), abre a folha curta (comida e
   leitura), marca o dia (hábito simples), soma 1 (contador), começa (respirar, luta) ou abre a página (treino, sono e o resto) */
export type ToqueDoEspaco = 'copo' | 'comida' | 'leitura' | 'marcar' | 'somar' | 'respirar' | 'lutar' | 'pagina';
export function toqueDoEspaco(kind: string, dietaHoje = true): ToqueDoEspaco {
  if (kind === 'water') return 'copo';
  if (kind === 'diet') return dietaHoje ? 'comida' : 'pagina';
  if (kind === 'read') return 'leitura';
  if (kind === 'habit') return 'marcar';
  if (kind === 'count') return 'somar';
  if (kind === 'calm') return 'respirar';
  if (kind === 'fight') return 'lutar';
  return 'pagina';
}

/* o humor sai da lista: ele vira a linha "Como você está hoje?", que abre as carinhas */
export const naListaDoEspaco = (ativos: Habito[]) => ativos.filter(g => g.kind !== 'mood');

/* a linha do sono: a última noite e o alvo, como "Ontem: 6h54 · alvo 8h" */
export function detalheDoSono(h: number | null, alvo: number) {
  const a = alvo > 0 ? ` · alvo ${horas(alvo).replace(/h00$/, 'h')}` : '';
  return h != null && h > 0 ? `Ontem: ${horas(h)}${a}` : `Sem registro de ontem${a}`;
}

/* a linha da comida: as kcal do dia contra a meta, ou as refeições marcadas quando ainda não há meta */
export function detalheDaComida(comeu: number, alvo: number | null, refeicoes: { feitas: number; total: number }) {
  const n = (v: number) => Math.round(v).toLocaleString('pt-BR');
  /* "restam X kcal", como no anel da página da dieta (pente fino de UX, Gus 13/12/2026: o mesmo número nas duas telas) */
  if (alvo && alvo > 0) return comeu <= alvo ? `restam ${n(alvo - comeu)} kcal` : `${n(comeu - alvo)} kcal acima`;
  return refeicoes.total ? `${refeicoes.feitas} de ${refeicoes.total} refeições` : `${n(comeu)} kcal hoje`;
}

/* a folha "Quantas páginas hoje?": os atalhos de 5, 10 e 20 páginas e, quando o livro tem o total, "Terminei o livro" */
export function paginasDaFolha(livro: { at?: number; n?: number } | null) {
  const at = livro?.at || 0,
    falta = livro?.n ? Math.max(0, livro.n - at) : 0;
  return { atalhos: [5, 10, 20].filter(p => !falta || p <= falta), terminar: falta > 0 ? falta : null };
}
export const paginaDepois = (livro: { at?: number; n?: number } | null, n: number) => {
  const at = (livro?.at || 0) + Math.max(0, n);
  return livro?.n ? Math.min(at, livro.n) : at;
};
