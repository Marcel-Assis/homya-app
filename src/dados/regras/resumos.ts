/* As abas organizam, o Hoje executa (Gus, 24/12/2026, DEC-M-240, print 2-telas de project-files/resumo-nas-abas): a Casa e as Compras
   viram uma pilha de blocos curtos, um por parte que a casa usa, cada um com o estado em uma frase e os botões de organizar.
   Aqui moram as frases de cada bloco, puras (sem tela), para os testes. */

/* Tarefas: quanto falta até domingo; a atrasada mais antiga vai no detalhe pelo nome */
export function resumoDasTarefas(c: { feitas: number; total: number; atrasadas: number }, primeiraAtrasada?: string | null): { frase: string; detalhe: string | null; parte: number | null } {
  if (!c.total) return { frase: 'Nada marcado até domingo', detalhe: null, parte: null };
  const faltam = c.total - c.feitas;
  const frase = faltam ? `${faltam === 1 ? 'Falta 1' : `Faltam ${faltam}`} até domingo` : 'Tudo feito até domingo';
  const atrasada = c.atrasadas ? (c.atrasadas === 1 && primeiraAtrasada ? `1 atrasada: ${primeiraAtrasada}` : `${c.atrasadas} ${c.atrasadas === 1 ? 'atrasada' : 'atrasadas'}`) : null;
  return { frase, detalhe: [`${c.feitas} de ${c.total} ${c.total === 1 ? 'feita' : 'feitas'}`, atrasada].filter(Boolean).join(' · '), parte: c.feitas / c.total };
}

/* Cômodos: o que mais pede limpeza vira a frase; os outros contam no detalhe */
export function resumoDosComodos(pedem: { nome: string; texto: string }[], emDia: number, semTarefas: number): { frase: string; detalhe: string | null } | null {
  if (!pedem.length && !emDia && !semTarefas) return null;
  const outros = [emDia ? `${emDia} em dia` : '', semTarefas ? `${semTarefas} sem tarefas` : ''].filter(Boolean).join(' · ');
  if (!pedem.length) return { frase: emDia ? 'Todos os cômodos em dia' : 'Nenhum cômodo com tarefas', detalhe: outros || null };
  const [p, ...resto] = pedem;
  const mais = resto.length ? `mais ${resto.length} ${resto.length === 1 ? 'pede' : 'pedem'} limpeza` : '';
  return { frase: `${p!.nome}: ${p!.texto}`, detalhe: [mais, outros].filter(Boolean).join(' · ') || null };
}

/* Mural: o último recado com quem escreveu e há quanto tempo */
export function haQuanto(iso: string, agora: Date): string {
  const min = Math.max(0, Math.round((agora.getTime() - new Date(iso).getTime()) / 60000));
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} ${h === 1 ? 'hora' : 'horas'}`;
  const d = Math.round(h / 24);
  return `há ${d} ${d === 1 ? 'dia' : 'dias'}`;
}
export function resumoDoMural(recados: { user_id: string; body: string; created_at: string }[], nome: (u: string) => string, agora: Date): { frase: string; detalhe: string } | null {
  const r = [...recados].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  if (!r) return null;
  const texto = r.body.replace(/\s+/g, ' ').trim();
  const curto = texto.length > 60 ? `${texto.slice(0, 57).trimEnd()}…` : texto;
  return { frase: `${nome(r.user_id)}: "${curto}"`, detalhe: haQuanto(r.created_at, agora) };
}

/* Anotações: quantas e o começo da mais nova */
export function resumoDasNotas(notas: { body: string; archived: boolean; updated_at?: string | null; created_at?: string | null }[]): { frase: string; detalhe: string | null } | null {
  const vivas = notas.filter(n => !n.archived);
  if (!vivas.length) return null;
  const nova = [...vivas].sort((a, b) => (b.updated_at ?? b.created_at ?? '').localeCompare(a.updated_at ?? a.created_at ?? ''))[0]!;
  const primeira = nova.body.split('\n').map(l => l.trim()).find(Boolean) ?? '';
  const curta = primeira.length > 40 ? `${primeira.slice(0, 37).trimEnd()}…` : primeira;
  return { frase: `${vivas.length} ${vivas.length === 1 ? 'anotação' : 'anotações'}`, detalhe: curta ? `a última: ${curta}` : null };
}

/* Acabando: os dois primeiros pelo nome e o resto contado */
export function fraseAcabando(titulos: string[]): string {
  const t = titulos.map(x => x.toLowerCase());
  if (!t.length) return '';
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  if (t.length === 1) return `${cap(t[0]!)} pode estar acabando`;
  if (t.length === 2) return `${cap(t[0]!)} e ${t[1]} podem estar acabando`;
  return `${cap(t[0]!)}, ${t[1]} e mais ${t.length - 2} podem estar acabando`;
}

/* Outras listas: o nome de cada uma e quantos itens faltam (as vazias ficam fora do resumo) */
export function outrasComItens(outros: { list: string; done: boolean }[], listas: string[]): { l: string; n: number }[] {
  return listas.map(l => ({ l, n: outros.filter(o => o.list === l && !o.done).length })).filter(o => o.n > 0);
}

/* O Hoje executa o que as abas organizam (DEC-M-240): cada linha diz de qual aba veio, na primeira palavra colorida do detalhe
   ("Casa · era ontem · você"); as cores passam 4,5:1 (seda.test.ts) */
export type Setor = { texto: 'Casa' | 'Finanças' | 'Compras' | 'Pets'; cor: 'cat-casa' | 'cat-servicos' | 'anel-azul' | 'cat-limpeza' };
export const SETORES: Record<Setor['texto'], Setor> = {
  Casa: { texto: 'Casa', cor: 'cat-casa' },
  Finanças: { texto: 'Finanças', cor: 'cat-servicos' },
  Compras: { texto: 'Compras', cor: 'anel-azul' },
  Pets: { texto: 'Pets', cor: 'cat-limpeza' },
};
export function setorDoItem(tipo: string, doPet = false): Setor | null {
  switch (tipo) {
    case 'tarefa':
    case 'bloco':
    case 'etapa':
    case 'compromisso':
      return doPet ? SETORES.Pets : SETORES.Casa;
    case 'conta':
    case 'atrasadas':
    case 'carro':
      return SETORES['Finanças'];
    case 'refeicao':
    case 'prato':
    case 'mercado':
      return SETORES.Compras;
    default:
      return null;
  }
}

/* o número do Seu dia em palavras (DEC-M-240): "5 coisas" e "ainda faltam para você hoje · 4 já feitas" (só as suas: "na casa" fazia parecer o total de todos, DEC-M-258) no lugar de "4 de 9 feitas" */
export function numeroDoSeuDia(feitas: number, total: number): { valor: string | null; frase: string } {
  if (!total) return { valor: null, frase: 'Nada para hoje' };
  const faltam = Math.max(0, total - feitas);
  if (!faltam) return { valor: 'Tudo feito', frase: `${feitas} ${feitas === 1 ? 'coisa feita' : 'coisas feitas'} hoje` };
  const ja = feitas ? ` · ${feitas} já ${feitas === 1 ? 'feita' : 'feitas'}` : '';
  return { valor: `${faltam} ${faltam === 1 ? 'coisa' : 'coisas'}`, frase: `ainda ${faltam === 1 ? 'falta' : 'faltam'} para você hoje${ja}` };
}
