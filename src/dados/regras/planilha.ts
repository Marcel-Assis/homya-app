/* Levar para a planilha (Finanças à altura do nome, Gus 06/12/2026): o mês do Extrato num arquivo CSV que abre no Excel e no Google
   Planilhas do Brasil (separador ";", vírgula nos centavos, data dd/mm/aaaa e o BOM para os acentos). Uma linha por item: o que entrou
   e o que saiu, com o tipo e o detalhe. Regras puras: a tela passa as linhas de extratoDoMes. */
import type { LinhaExtrato } from './dinheiro';

const campo = (s: string) => (/[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const data = (d: string) => (d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '');
const valor = (v: number) => v.toFixed(2).replace('.', ',');

export function csvDoMes(linhas: { saiu: LinhaExtrato[]; entrou: LinhaExtrato[] }, nomeDoTipo: (c: string) => string = c => c): string {
  const cab = ['Data', 'Descrição', 'Tipo', 'Detalhe', 'Entrou ou saiu', 'Valor (R$)'];
  const linha = (x: LinhaExtrato, entrou: boolean) =>
    [data(x.d), x.t, entrou ? 'Entrada' : nomeDoTipo(x.c || 'Outros'), x.sub ?? '', entrou ? 'Entrou' : 'Saiu', valor(entrou ? x.v : -x.v)].map(campo).join(';');
  const ordem = (a: LinhaExtrato, b: LinhaExtrato) => (a.d || '0').localeCompare(b.d || '0');
  return '﻿' + [cab.join(';'), ...[...linhas.entrou].sort(ordem).map(x => linha(x, true)), ...[...linhas.saiu].sort(ordem).map(x => linha(x, false))].join('\n') + '\n';
}
