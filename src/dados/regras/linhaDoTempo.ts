/* A linha do tempo do Hoje (Gus 16/11: "deixar o Hoje como a Rotina, com a linha do tempo das tarefas"): o que tem hora hoje, em
   ordem, com a sua rotina (acordar, os blocos, dormir) quando ela está ligada, e a marca do agora entre o que passou e o que vem.
   O que não tem hora e o que venceu ficam fora da linha, num grupo "A qualquer hora", logo acima. A próxima coisa do dia vai na
   capa do alto. Regras sem tela, para o teste. */
import { hora as horaTexto } from '@/lib/datas';
import type { ItemHoje } from './hoje';
import { minDe, type NaLinha } from './rotina';

export type NaLinhaDoHoje = { k: 'item'; s: number; i: ItemHoje } | { k: 'bloco'; s: number; b: NaLinha } | { k: 'agora'; s: number };

/* tem lugar na linha: tem hora e não venceu num dia de antes */
export const temHora = (i: ItemHoje) => !!i.hora && i.estado !== 'atrasado' && minDe(i.hora) != null;

/* o que se faz (o compromisso e o filme lembram, não se fazem) */
export const sefaz = (i: ItemHoje) => i.tipo !== 'compromisso' && i.tipo !== 'filme' && i.tipo !== 'atrasadas';

/* a linha do dia: os itens com hora e os blocos da rotina, na ordem do relógio, e o agora no meio. Na mesma hora, o bloco vem
   antes do item (a tarefa das 8h cai dentro do bloco que começa às 8h). O acordar e o antes de dormir ficam de fora: o acordar abre a
   linha só quando há rotina e o antes de dormir mora na capa da noite */
export function linhaDoHoje(itens: ItemHoje[], blocos: NaLinha[], agora: number): NaLinhaDoHoje[] {
  const L: NaLinhaDoHoje[] = [
    ...blocos.filter(b => b.papel !== 'antes').map(b => ({ k: 'bloco' as const, s: b.s, b })),
    ...itens.filter(temHora).map(i => ({ k: 'item' as const, s: minDe(i.hora)!, i })),
  ].sort((a, b) => a.s - b.s || (a.k === 'bloco' ? -1 : 1));
  if (!L.length) return L;
  /* o agora entra antes da primeira coisa que ainda não começou; com tudo no passado, no fim */
  const k = L.findIndex(x => x.s > agora);
  const marca = { k: 'agora' as const, s: agora };
  return k < 0 ? [...L, marca] : [...L.slice(0, k), marca, ...L.slice(k)];
}

/* a próxima coisa do dia, para a capa: o que tem hora e começou há até 30 min (ainda é "agora") ou vem depois; sem isso, o que
   venceu e depois o primeiro sem hora. "depois" é a coisa seguinte, item ou bloco da rotina */
export type Proxima = {
  i: ItemHoje;
  s: number | null;
  depois: { t: string; s: number } | null;
};
export function proximaDoDia(itens: ItemHoje[], blocos: NaLinha[], agora: number): Proxima | null {
  const comHora = itens.filter(i => temHora(i) && sefaz(i)).sort((a, b) => minDe(a.hora)! - minDe(b.hora)!);
  const lembretes = itens.filter(i => temHora(i) && !sefaz(i));
  const ja = comHora.find(i => minDe(i.hora)! >= agora - 30);
  const i = ja ?? itens.find(x => x.estado === 'atrasado' && sefaz(x)) ?? itens.find(x => !temHora(x) && sefaz(x)) ?? null;
  if (!i) return null;
  const s = ja ? minDe(ja.hora)! : null;
  const desde = s ?? agora;
  const seguintes = [
    ...comHora.filter(x => x !== i).map(x => ({ t: x.titulo, s: minDe(x.hora)! })),
    ...lembretes.map(x => ({ t: x.titulo, s: minDe(x.hora)! })),
    ...blocos.filter(b => b.papel !== 'acordar' && b.papel !== 'antes').map(b => ({ t: b.t, s: b.s })),
  ]
    .filter(x => x.s > desde)
    .sort((a, b) => a.s - b.s);
  return { i, s, depois: seguintes[0] ?? null };
}

/* "em 40 min", "em 2h10", "agora" ou "há 10 min" */
export function quandoFalta(s: number, agora: number) {
  const d = s - agora;
  if (Math.abs(d) < 5) return 'agora';
  const fmt = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`);
  return d > 0 ? `em ${fmt(d)}` : `há ${fmt(-d)}`;
}

/* a linha do item na linha do tempo não repete a hora no detalhe (a hora já está à esquerda) */
export const semAHora = (i: ItemHoje): ItemHoje => (i.hora ? { ...i, detalhe: i.detalhe.filter(d => d !== horaTexto(i.hora!)) } : i);
