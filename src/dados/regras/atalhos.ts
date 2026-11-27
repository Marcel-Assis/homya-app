/* Atalhos editáveis de uma seção (a fileira de fichas logo abaixo do resumo; Gus 02/11, o padrão da Casa levado ao Dinheiro e ao
   Pessoal): cada pessoa escolhe quais aparecem e em que ordem, na ficha "Editar" do fim da fileira, e as linhas que viraram ficha saem
   da seção. Sem migração: set_tela (v110) só aceita as telas hoje, casa e compras, então a escolha mora na tela "hoje", com um prefixo
   por seção ("d_" Dinheiro, "p_" Pessoal) para não se misturar com os blocos do Hoje. O banco aceita até 30 chaves de [a-z0-9_]
   por lista. A Casa usa a mesma ideia em regras/atalhosDaCasa.ts (prefixo "a_", na tela "casa"). Testado em __tests__/atalhos.test.ts. */
import { ordemNa } from './linhasDaCasa';
import type { Tela } from './telas';

/* [chave, nome, ligado por padrão], na ordem padrão */
export type DefAtalho<K extends string> = [K, string, boolean];
export type Secao<K extends string> = { prefixo: string; defs: DefAtalho<K>[] };

export const chaveDoAtalho = <K extends string>(s: Secao<K>, k: K) => `${s.prefixo}${k}`;
const padraoDe = <K extends string>(s: Secao<K>, k: K) => s.defs.find(a => a[0] === k)?.[2] ?? false;
export const nomeDoAtalho = <K extends string>(s: Secao<K>, k: K) => s.defs.find(a => a[0] === k)?.[1] ?? k;

export const ligadoNaSecao = <K extends string>(c: Tela, s: Secao<K>, k: K) => {
  const id = chaveDoAtalho(s, k);
  return c.on.includes(id) ? true : c.off.includes(id) ? false : padraoDe(s, k);
};

/* todos os que existem, na ordem da pessoa (o que ela não ordenou fica no fim, na ordem padrão) */
export function naOrdemDaSecao<K extends string>(c: Tela, s: Secao<K>, existem: K[]): K[] {
  return ordemNa(c, existem.map(k => chaveDoAtalho(s, k))).map(id => id.slice(s.prefixo.length) as K);
}

/* os que aparecem: ligados, na ordem da pessoa */
export const aVistaNaSecao = <K extends string>(c: Tela, s: Secao<K>, existem: K[]) => naOrdemDaSecao(c, s, existem).filter(k => ligadoNaSecao(c, s, k));

/* a ordem nova dos atalhos da seção, sem perder a ordem do que mora na mesma tela (os blocos do Hoje, a outra seção) */
export function comOrdemNaSecao<K extends string>(c: Tela, s: Secao<K>, ks: K[], agora = Date.now()): Tela {
  const outras = c.order.filter(id => !id.startsWith(s.prefixo));
  return { ...c, order: [...outras, ...ks.map(k => chaveDoAtalho(s, k))].slice(0, 30), at: agora };
}

/* Dinheiro: Análises, Extrato e Plano (os de antes) e o Dia a dia (Mercado, Gastos, Carro), que deixou de ser um grupo de linhas */
export type AtalhoDoDinheiro = 'analises' | 'extrato' | 'plano' | 'bolsos' | 'mercado' | 'gastos' | 'carro' | 'renda' | 'novogasto' | 'novaconta' | 'compras';
export const ATALHOS_DO_DINHEIRO: Secao<AtalhoDoDinheiro> = {
  prefixo: 'd_',
  defs: [
    /* Gus 16/11: os 4 mais usados à vista e o resto no Mais; o Mercado sai do padrão, porque Compras virou aba do menu */
    ['gastos', 'Gastos', true],
    ['analises', 'Análises', true],
    ['plano', 'Plano', true],
    ['bolsos', 'Bolsos', true],
    ['extrato', 'Extrato', true],
    ['carro', 'Carro', true],
    ['mercado', 'Mercado', false],
    ['renda', 'Renda', false],
    ['novogasto', 'Novo gasto', false],
    ['novaconta', 'Nova conta', false],
    ['compras', 'Compras', false],
  ],
};

/* os que fazem sentido agora: o Mercado é da casa (fora do Seu), o Carro some na visão Da casa sem carro e para dependente,
   e o dependente não cria conta nem gasto */
export function atalhosDoDinheiro(o: { vista: 'eu' | 'casa' | 'tudo'; carro: boolean; dep: boolean; bolsos?: boolean }): AtalhoDoDinheiro[] {
  const fora = new Set<AtalhoDoDinheiro>();
  if (!o.bolsos) fora.add('bolsos'); // Bolsos só aparece depois do primeiro bolso criado (Empresa…); antes, nasce ao anotar
  if (o.vista === 'eu') fora.add('mercado');
  if (!o.carro && (o.vista === 'casa' || o.dep)) fora.add('carro');
  if (o.dep) (fora.add('novogasto'), fora.add('novaconta'), fora.add('renda'));
  return ATALHOS_DO_DINHEIRO.defs.map(a => a[0]).filter(k => !fora.has(k));
}

/* Pessoal: o que era o grupo Acompanhar do fim (Sua semana, Seu mês, Minhas listas, Ideias, Respirar, Pausados) */
export type AtalhoDoPessoal = 'semana' | 'mes' | 'listas' | 'ideias' | 'respirar' | 'passados' | 'notas' | 'tarefas' | 'novohabito';
export const ATALHOS_DO_PESSOAL: Secao<AtalhoDoPessoal> = {
  prefixo: 'p_',
  defs: [
    ['semana', 'Sua semana', true],
    ['mes', 'Seu mês', true],
    ['listas', 'Minhas listas', true],
    ['ideias', 'Ideias', true],
    ['respirar', 'Respirar', true],
    ['passados', 'Pausados e conquistados', true],
    ['notas', 'Anotações', false],
    ['tarefas', 'Tarefas', false],
    ['novohabito', 'Novo hábito', false],
  ],
};

/* sem Hábitos (desligado em Ajustes), só o que não é de hábito; Pausados só quando há algum; Respirar sai quando já é um hábito */
export function atalhosDoPessoal(o: { habitos: boolean; passados: number; calma: boolean }): AtalhoDoPessoal[] {
  const deHabito: AtalhoDoPessoal[] = ['semana', 'mes', 'ideias', 'passados', 'novohabito'];
  return ATALHOS_DO_PESSOAL.defs
    .map(a => a[0])
    .filter(k => (o.habitos ? true : !deHabito.includes(k)))
    .filter(k => (k === 'passados' ? o.passados > 0 : k === 'respirar' ? !o.calma : true));
}

/* O Resumo do Hoje (Gus, 02/11: "editar que card ver, a ordem"): os cartões das seções, com o prefixo "r_"; todos ligados por padrão.
   Onde o Resumo fica (no fim, o padrão, ou no alto) é a chave "resumoalto" dos blocos do Hoje */
export type CartaoDoHoje = 'tarefas' | 'habitos' | 'compras' | 'dinheiro' | 'casa' | 'responder' | 'planos';
export const CARTOES_DO_HOJE: Secao<CartaoDoHoje> = {
  prefixo: 'r_',
  defs: [
    ['tarefas', 'Tarefas', true],
    ['habitos', 'Hábitos', true],
    ['planos', 'Planos pessoais', true],
    ['compras', 'Compras', true],
    ['dinheiro', 'Dinheiro', true],
    ['casa', 'Casa', true],
    ['responder', 'Responder', true],
  ],
};
