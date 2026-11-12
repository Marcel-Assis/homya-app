/* O que um bloco ligado da Rotina mostra naquele dia (Gus, 12/11: "vai aparecer os exercícios do dia? as matérias?"): o treino
   com os exercícios do plano, o estudo com as matérias, a meta com o próximo passo. O plano do treino pode ser o do dia da semana,
   sempre o mesmo ou o próximo da sequência, que anda a cada dia daquele tipo (A, B, C nos dias de trabalho). Sem tela e sem rede. */
import { somarDias } from '@/lib/datas';
import type { Ctx, Habito } from './habitos/base';
import { cfgDe as cfgDoHabito } from './habitos/base';
import { daVez, deHoje, ehCiclo, ESTUDO } from './habitos/estudo';
import { nomeDoExercicio, planos, treinoDoDia, type Plano } from './habitos/treino';
import { escalaDoDia, idDoTipo, type CfgRotina, type Liga } from './rotina';

/* quantos dias deste tipo vieram antes deste, desde que a rotina começou (a posição na sequência); no máximo 2 anos para trás */
export function vezesDoTipo(c: CfgRotina, tipo: string, dia: string) {
  const ini = [...c.escalas].map(e => e.desde).sort()[0];
  if (!ini || ini >= dia) return 0;
  let n = 0;
  for (let d = ini, i = 0; d < dia && i < 730; d = somarDias(d, 1), i++) if (idDoTipo(c, d) === tipo) n++;
  return n;
}

export function planoDoBloco(g: Habito, l: Liga, c: CfgRotina, tipo: string, dia: string): Plano | undefined {
  const ps = planos(g);
  if (!ps.length) return undefined;
  if (l.plano === 'fixo') return ps.find(p => p.id === l.pid) ?? ps[0];
  if (l.plano === 'seq') return ps[vezesDoTipo(c, tipo, dia) % ps.length];
  return treinoDoDia(g, dia);
}

export const OPCOES_DO_PLANO: [NonNullable<Liga['plano']>, string][] = [
  ['seq', 'O próximo da sequência'],
  ['semana', 'O do dia da semana'],
  ['fixo', 'Sempre o mesmo'],
];

/* as linhas que o bloco mostra embaixo do nome; vazio quando não há nada naquele dia */
export function conteudoDaLiga(l: Liga | null | undefined, x: { habito?: Habito | null; ctx?: Ctx | null; c: CfgRotina; dia: string; proxDaMeta?: string | null; itensDoMercado?: number }) {
  if (!l) return null;
  if (l.k === 'habito' && x.habito) {
    const g = x.habito;
    if (g.kind === 'gym') {
      const p = planoDoBloco(g, l, x.c, idDoTipo(x.c, x.dia) ?? '', x.dia);
      return p ? { titulo: p.n, linhas: p.ex.map(e => nomeDoExercicio(g, e)) } : { titulo: 'Sem treino neste dia', linhas: [] };
    }
    if (g.kind === 'study' && x.ctx) {
      const cfg = cfgDoHabito(g, ESTUDO);
      const ms = ehCiclo(cfg) ? [daVez(g, x.ctx, cfg)].filter(Boolean) : deHoje(cfg, x.dia);
      return { titulo: ms.length ? (ehCiclo(cfg) ? 'Matéria da vez' : 'Matérias de hoje') : 'Nenhuma matéria hoje', linhas: ms.map(m => m!.n) };
    }
    return { titulo: g.title, linhas: [] };
  }
  if (l.k === 'meta') return x.proxDaMeta ? { titulo: 'Próximo passo', linhas: [x.proxDaMeta] } : null;
  if (l.k === 'mercado') return { titulo: x.itensDoMercado ? `${x.itensDoMercado} ${x.itensDoMercado === 1 ? 'item' : 'itens'} na lista` : 'Lista vazia', linhas: [] };
  return null;
}

/* a escala tem mais de um tipo? (sem isso, "o próximo da sequência" e "o do dia da semana" dão no mesmo) */
export const temEscala = (c: CfgRotina, dia: string) => !!escalaDoDia(c, dia);
