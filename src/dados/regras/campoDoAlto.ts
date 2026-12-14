/* O campo do alto que anota (Gus aprovou os prints em 14/12/2026, DEC-M-189, project-files/campo-e-resumo): o campo da Mya das 5 abas
   vira um campo de verdade. O que é simples entra na hora, sem a Mya e sem gastar pedido, no Grátis e no Plus: é a leitura do Anotar
   (regras/anotar.ts, a mesma da Mya básica). Pergunta, "monta", "organiza" ou frase comprida (pedeOPlus) vão para a Mya.
   Cada aba entende o simples dela: em Compras o que não tem dia nem valor vira item da lista; em Finanças o número solto vira gasto;
   no Pessoal o registro de hábito entra no hábito. Sem tela e sem rede (testado em __tests__/campo-do-alto.test.ts). */
import { faltaNaParte, lerTexto, parte as lerParte, lerQuando, type Contexto, type Parte } from './anotar';
import { pedeOPlus } from './myaBasica';
import { brl, hojeStr } from '@/lib/datas';

export type AbaDoCampo = 'hoje' | 'casa' | 'compras' | 'financas' | 'pessoal';

/* o exemplo de anotar de cada aba, a primeira frase do campo parado (Gus 14/12/2026: "está intuitivo pro usuário adicionar item?").
   Compras fica sem: o "Anotar item" fino está logo abaixo (Gus 14/12/2026) e dois campos iguais um em cima do outro confundiriam */
export const EXEMPLO_DE_ANOTAR: Record<AbaDoCampo, string | null> = {
  hoje: 'Anotar: dentista amanhã 15h',
  casa: 'Anotar: lavar o box sábado',
  compras: null,
  financas: 'Anotar: 45 farmácia',
  pessoal: 'Anotar: 2 copos de água',
};

export type LeituraDoCampo =
  | { tipo: 'vazio' }
  /* vai para a Mya: no Plus gasta 1 pedido; no Grátis, a conversa mostra a prévia do Plus */
  | { tipo: 'mya'; frase: string }
  /* entra na hora; falta: o que falta para gravar (fica embaixo do campo, e o Enter não grava) */
  | { tipo: 'anotar'; partes: Parte[]; frase: string; falta: string | null };

const SOLTO = /\d/;
/* a parte que a leitura geral deixou como tarefa, mas que na aba é outra coisa */
function naAba(p: Parte, aba: AbaDoCampo, ctx: Contexto, hoje: string): Parte {
  if (p.tipo !== 'tarefa') return p;
  const Q = lerQuando(p.bruto, hoje);
  const quando = !!(Q.dia || Q.hora || Q.repete);
  if (aba === 'compras' && !quando) return lerParte(p.bruto, 'compra', ctx, hoje);
  if (aba === 'financas' && !quando && SOLTO.test(p.bruto)) return lerParte(p.bruto, 'gasto', ctx, hoje);
  return p;
}

const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

/* o que o Enter vai fazer, numa frase curta (a linha embaixo do campo) */
export function fraseDoEnter(ps: Parte[]): string {
  const novas = ps.filter(p => !('ja' in p) || !p.ja);
  if (!novas.length) return ps.length === 1 ? `${ps[0].titulo} ${ps[0].detalhe}` : 'Isso já está anotado';
  const tipos = new Set(novas.map(p => p.tipo));
  if (tipos.size > 1) return `Anota ${novas.length} coisas`;
  const p = novas[0], n = novas.length;
  switch (p.tipo) {
    case 'compra':
      return n === 1 ? `Põe ${p.titulo}${p.qtd ? ` (${p.qtd})` : ''} na lista` : `Põe ${n} itens na lista`;
    case 'gasto':
      return n === 1 ? `Anota o gasto: ${p.titulo}${p.valor ? ` ${brl(p.valor)}` : ''}` : `Anota ${n} gastos`;
    case 'conta':
      return n === 1 ? `Anota a conta: ${p.titulo}` : `Anota ${n} contas`;
    case 'tarefa':
      return n === 1 ? `Cria a tarefa: ${p.titulo} · ${p.detalhe}` : `Cria ${n} tarefas`;
    case 'compromisso':
      return n === 1 ? `Põe na agenda: ${p.titulo} · ${p.detalhe}` : `Põe ${n} compromissos na agenda`;
    case 'habito':
      return n === 1 ? `Anota no hábito: ${p.titulo}` : `Anota ${n} registros nos hábitos`;
    case 'nota':
      return n === 1 ? 'Guarda nas suas anotações' : `Guarda ${n} anotações`;
    case 'abastecer':
      return 'Anota o abastecimento';
  }
}

/* o que o campo faz com o texto escrito */
export function lerNoCampo(texto: string, aba: AbaDoCampo, ctx: Contexto, hoje = hojeStr()): LeituraDoCampo {
  const t = texto.trim();
  if (!t) return { tipo: 'vazio' };
  /* só o Pessoal registra nos hábitos (as outras abas não têm os hábitos à mão) */
  const c = aba === 'pessoal' ? ctx : { ...ctx, habito: undefined };
  const partes = lerTexto(t, c, hoje).map(p => naAba(p, aba, c, hoje));
  if (!partes.length || pedeOPlus(t, partes)) return { tipo: 'mya', frase: 'Pergunta à Mya' };
  const falta = partes.map(faltaNaParte).find(Boolean) ?? null;
  return { tipo: 'anotar', partes, frase: fraseDoEnter(partes), falta };
}

/* o aviso depois de anotar: "3 itens na lista", "Gasto anotado: Farmácia" */
export function avisoDoAnotado(ps: Parte[]): string {
  const n = ps.length;
  if (!n) return 'Isso já está anotado';
  const tipos = new Set(ps.map(p => p.tipo));
  if (tipos.size > 1) return `${n} coisas anotadas`;
  const p = ps[0];
  if (p.tipo === 'compra') return n === 1 ? `Na lista: ${p.titulo}` : `${n} itens na lista`;
  if (p.tipo === 'gasto') return n === 1 ? `Gasto anotado: ${p.titulo}` : `${n} gastos anotados`;
  if (p.tipo === 'tarefa') return n === 1 ? `Tarefa criada: ${p.titulo}` : `${n} tarefas criadas`;
  if (p.tipo === 'compromisso') return n === 1 ? `Na agenda: ${p.titulo}` : `${n} na agenda`;
  if (p.tipo === 'conta') return n === 1 ? `Conta anotada: ${p.titulo}` : `${n} contas anotadas`;
  if (p.tipo === 'habito') return n === 1 ? `Anotado: ${p.titulo}` : `${n} registros anotados`;
  if (p.tipo === 'nota') return plural(n, 'Guardado nas suas anotações', `${n} anotações guardadas`);
  return 'Anotado';
}
