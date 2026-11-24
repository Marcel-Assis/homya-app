/* As anotações da casa, sem tela e sem rede (testado em __tests__/notas.test.ts), como js/notas.js do PWA. A primeira linha do
   texto é o título; a lista com caixinhas (items) é opcional; a pasta (com emoji, opcional) agrupa; "Só eu" o banco não entrega a
   outras pessoas; fixar põe no topo; arquivar tira da lista sem apagar; "Vence em" (due_on) é para documento, seguro e garantia.
   Só quem escreveu muda ou apaga; as da casa os outros leem e podem transformar em tarefa, compra ou hábito. Tabela notes. */
import { curto, deYmd, diaLocal, diasEntre, hojeStr } from '@/lib/datas';

export const NOTA_MAX = 4000,
  PASTA_MAX = 24,
  ITENS_MAX = 50,
  PASTA_CASA = '🏠 Casa',
  VENCE_LOGO = 30,
  VENCE_HOJE = 7;

export type ItemNota = { id: string; t: string; done: boolean };
export type Nota = {
  id: string;
  body: string;
  folder: string | null;
  private: boolean;
  pinned: boolean;
  archived: boolean;
  items: ItemNota[] | null;
  remind_at: string | null;
  reminded_at: string | null;
  due_on: string | null;
  due_warned?: number | null;
  created_by: string;
  created_at: string;
  updated_at: string | null;
};

export const tituloDa = (n: Pick<Nota, 'body'>) =>
  (
    String(n.body || '')
      .split('\n')
      .find(l => l.trim()) || ''
  )
    .trim()
    .slice(0, 80) || 'Sem título';
/* a senha não aparece na lista (só ao abrir a anotação): na linha que fala de senha, ou em toda a nota com senha no título,
   o que vem depois do ":" (ou a linha inteira) vira •••••• */
const SENHA = /\b(senhas?|password|pin)\b/i;
const esconder = (l: string, tudo: boolean) => {
  const i = l.indexOf(':');
  if (i > 0 && (tudo || SENHA.test(l.slice(0, i)))) return `${l.slice(0, i + 1)} ••••••`;
  return tudo ? '••••••' : l;
};
/* a prévia sem o "- " das listas */
export const restoDa = (n: Pick<Nota, 'body'>) => {
  const ls = String(n.body || '')
    .split('\n')
    .map(l => l.trim().replace(/^(?:[-•*–]|\d{1,3}[.)])\s+/, ''))
    .filter(Boolean);
  const tudo = SENHA.test(ls[0] ?? '');
  return ls
    .slice(1)
    .map(l => esconder(l, tudo))
    .join(' · ')
    .slice(0, 90);
};
export const itensDa = (n: Pick<Nota, 'items'> | null | undefined) => (Array.isArray(n?.items) ? n.items : []);
export const quandoMudou = (n: Nota) => n.updated_at || n.created_at;

/* título e texto: o banco guarda um texto só (a primeira linha é o título); a janela mostra os dois separados.
   Sem título, o texto começa com uma linha vazia, para não virar o título ao abrir de novo (Gus 02/11). Na lista, a linha
   continua mostrando a primeira linha do texto (tituloDa). */
export function separarNota(body: string) {
  const ls = String(body || '').split('\n');
  if (ls.length > 1 && ls[0] === '' && ls.slice(1).some(l => l.trim())) return { titulo: '', texto: ls.slice(1).join('\n') };
  const i = ls.findIndex(l => l.trim());
  return i < 0 ? { titulo: '', texto: '' } : { titulo: ls[i].trim(), texto: ls.slice(i + 1).join('\n').replace(/^\s*\n/, '') };
}
export const juntarNota = (titulo: string, texto: string) => {
  const t = String(titulo || '').trim(),
    x = String(texto || '').replace(/\s+$/, '');
  if (!t) return x.trim() ? `\n${x.replace(/^\s*\n/, '')}`.slice(0, NOTA_MAX) : '';
  return [t, x].filter(Boolean).join('\n').slice(0, NOTA_MAX);
};

/* ordena a pasta pelo nome, sem o emoji */
const chavePasta = (f: string) => String(f).replace(/^[^\p{L}\p{N}]+/u, '').toLocaleLowerCase('pt-BR');
export const pastasDe = (ns: Nota[]) => [...new Set(ns.filter(n => n.folder).map(n => n.folder as string))].sort((a, b) => chavePasta(a).localeCompare(chavePasta(b), 'pt-BR'));
/* a pasta nova: o emoji (só o primeiro) e o nome, até 24 letras */
export function pastaNova(emoji: string, nome: string) {
  const n = nome.replace(/\s+/g, ' ').trim(),
    t = emoji.trim(),
    e = t.match(/^\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*/u)?.[0] ?? Array.from(t)[0] ?? '';
  return n ? `${e ? e + ' ' : ''}${n}`.slice(0, PASTA_MAX) : null;
}

/* ---------- lembrete e "Vence em" ---------- */
const p2 = (n: number) => String(n).padStart(2, '0');
export const textoDoLembrete = (iso: string, hoje = hojeStr()) => {
  const d = new Date(iso);
  return `${diaLocal(iso) === hoje ? 'hoje' : curto(diaLocal(iso))} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
};
export const lembreteAberto = (n: Pick<Nota, 'remind_at' | 'reminded_at'>, agora = new Date()) => !!n.remind_at && !n.reminded_at && new Date(n.remind_at).getTime() > agora.getTime() - 6e4;
/* dias até vencer (negativo: já venceu) */
export const venceEm = (n: Pick<Nota, 'due_on'> | null | undefined, hoje = hojeStr()) => (n?.due_on ? diasEntre(hoje, String(n.due_on).slice(0, 10)) : null);
export const diaDoVence = (d: string, hoje = hojeStr()) => curto(d) + (deYmd(d).getFullYear() !== deYmd(hoje).getFullYear() ? `/${deYmd(d).getFullYear()}` : '');
export function textoDoVence(n: Pick<Nota, 'due_on'>, hoje = hojeStr()) {
  const k = venceEm(n, hoje);
  if (k == null) return '';
  if (k > VENCE_LOGO) return `vence ${diaDoVence(String(n.due_on).slice(0, 10), hoje)}`;
  return k < 0 ? `venceu há ${-k} dia${k === -1 ? '' : 's'}` : !k ? 'vence hoje' : k === 1 ? 'vence amanhã' : `vence em ${k} dias`;
}
/* a cor do texto: atrasada (venceu) ou atenção (faltam 7 dias ou menos) */
export const estadoDoVence = (n: Pick<Nota, 'due_on'>, hoje = hojeStr()): 'normal' | 'atencao' | 'atrasado' => {
  const k = venceEm(n, hoje);
  return k == null || k > VENCE_LOGO ? 'normal' : k < 0 ? 'atrasado' : k <= VENCE_HOJE ? 'atencao' : 'normal';
};
export const venceLogo = (n: Nota, hoje = hojeStr()) => !n.archived && venceEm(n, hoje) != null && (venceEm(n, hoje) as number) <= VENCE_LOGO;

/* ---------- modelos de um toque da pasta Casa ---------- */
/* [chave, título, começo do texto, só eu (documento), abre no "Vence em"] */
export const MODELOS: [string, string, string, boolean, boolean][] = [
  ['wifi', 'Senha do Wi-Fi', 'Rede: \nSenha: ', false, false],
  ['contatos', 'Contatos', 'Síndico: \nEncanador: \nDiarista: \nPediatra: ', false, false],
  ['cnh', 'CNH', 'Número: ', true, true],
  ['passaporte', 'Passaporte', 'Número: ', true, true],
  ['seguro', 'Seguro', 'Seguradora: \nApólice: \nTelefone 24 h: ', false, true],
  ['garantia', 'Garantia', 'Aparelho: \nLoja: ', false, true],
  ['manuais', 'Manuais', 'Geladeira: \nMáquina de lavar: \nAr-condicionado: ', false, false],
];
/* o que ainda não foi criado (a garantia pode ter várias); documentos (CNH, passaporte) em Só eu, o resto em A casa */
export const modelosEm = (ns: Nota[], v: Visao) =>
  MODELOS.filter(m => m[0] === 'garantia' || !ns.some(n => n.folder === PASTA_CASA && tituloDa(n) === m[1])).filter(m => v === 'all' || m[3] === (v === 'mine'));

/* ---------- a lista ---------- */
export type Visao = 'house' | 'mine' | 'all';
const sem = (s: string) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
export const achou = (n: Nota, q: string) => !q || sem([n.body, n.folder, ...itensDa(n).map(x => x.t)].join(' ')).includes(sem(q));
export const naVisao = (n: Nota, v: Visao) => v === 'all' || (v === 'mine' ? !!n.private : !n.private);
/* as que a tela mostra: com busca, as duas abas; a mais mexida primeiro */
export const notasVisiveis = (ns: Nota[], v: Visao, q: string) =>
  ns.filter(n => (q.trim() || naVisao(n, v)) && achou(n, q.trim())).sort((a, b) => String(quandoMudou(b)).localeCompare(String(quandoMudou(a))));

/* os grupos da lista: o que vence logo no alto, as fixadas, cada pasta, as sem pasta e, recolhidas no fim, as arquivadas */
export type GrupoDeNotas = { k: string; nome: string; notas: Nota[] };
export function gruposDaLista(xs: Nota[], todas: Nota[], hoje = hojeStr()) {
  const arquivadas = xs.filter(n => n.archived),
    vencem = xs.filter(n => venceLogo(n, hoje)).sort((a, b) => (venceEm(a, hoje) as number) - (venceEm(b, hoje) as number)),
    ativas = xs.filter(n => !n.archived && !vencem.includes(n)),
    fixadas = ativas.filter(n => n.pinned),
    resto = ativas.filter(n => !n.pinned);
  const grupos: GrupoDeNotas[] = [];
  if (vencem.length) grupos.push({ k: 'vencem', nome: 'Vencem logo', notas: vencem });
  if (fixadas.length) grupos.push({ k: 'fixadas', nome: 'Fixadas', notas: fixadas });
  for (const f of pastasDe(todas)) {
    const l = resto.filter(n => n.folder === f);
    if (l.length) grupos.push({ k: 'p:' + f, nome: f, notas: l });
  }
  const soltas = resto.filter(n => !n.folder);
  if (soltas.length) grupos.push({ k: 'soltas', nome: grupos.length ? 'Sem pasta' : '', notas: soltas });
  return { grupos, arquivadas };
}

/* a linha da Casa: o que vence logo, senão quantas há */
export function valorDasNotas(ns: Nota[], hoje = hojeStr()) {
  const xs = ns.filter(n => !n.archived),
    v = xs.filter(n => venceLogo(n, hoje)).length;
  return v ? `${v} vence${v === 1 ? '' : 'm'} logo` : xs.length ? String(xs.length) : '';
}
/* as anotações do Hoje (Gus, 26/10: à vista e a um toque, como o widget das Notas do iPhone e as fixadas do Keep): o que vence
   logo, o lembrete que ainda vai tocar, as fixadas e, completando, as suas mudadas por último; até HOJE_NOTAS. As da casa só entram
   vencendo ou fixadas, para o Hoje mostrar primeiro o que é seu */
export const HOJE_NOTAS = 3;
export function notasDoHoje(ns: Nota[], eu: string, hoje = hojeStr(), agora = new Date(), max = HOJE_NOTAS) {
  const xs = ns.filter(n => !n.archived),
    peso = (n: Nota) => (venceLogo(n, hoje) ? 0 : n.created_by === eu && lembreteAberto(n, agora) ? 1 : n.pinned ? 2 : 3),
    recente = (n: Nota) => quandoMudou(n) || '';
  const lista = xs
    .filter(n => peso(n) < 3 || n.created_by === eu)
    .sort((a, b) => peso(a) - peso(b) || (peso(a) === 0 ? (venceEm(a, hoje) as number) - (venceEm(b, hoje) as number) : recente(b).localeCompare(recente(a))));
  return { notas: lista.slice(0, max), total: xs.length };
}

/* o detalhe da linha (uma informação além do título): a data (vence em, lembrete); sem data, a prévia ou "2 de 5" (só nas suas) */
export function detalheDaNota(n: Nota, minha: boolean, hoje = hojeStr(), agora = new Date()): { texto: string; estado: 'normal' | 'atencao' | 'atrasado'; lembrete?: boolean } | null {
  if (n.due_on && !n.archived) return { texto: textoDoVence(n, hoje), estado: estadoDoVence(n, hoje) };
  if (lembreteAberto(n, agora)) return { texto: textoDoLembrete(n.remind_at as string, hoje), estado: 'normal', lembrete: true };
  if (!minha) return null;
  const it = itensDa(n);
  if (it.length) return { texto: `${it.filter(x => x.done).length} de ${it.length}`, estado: 'normal' };
  const r = restoDa(n);
  return r ? { texto: r, estado: 'normal' } : null;
}

/* ---------- gravar ---------- */
/* o lembrete com problema: a frase que diz o que fazer, ou null (o que já estava gravado pode ficar) */
export function erroDoLembrete(quando: Date | null, antes: string | null, agora = new Date()) {
  if (!quando) return null;
  if (Number.isNaN(quando.getTime())) return 'Data inválida: escolha o dia e a hora de novo.';
  if (quando < agora && quando.toISOString() !== antes) return 'Esse horário já passou: escolha um que ainda vai chegar.';
  return null;
}

/* a tarefa da anotação leva o dia do lembrete (ou o do "Vence em") e as caixinhas por marcar viram passos; dia que já passou vira hoje */
export const diaDaTarefa = (n: Nota, hoje = hojeStr()) => {
  const d = n.remind_at ? diaLocal(n.remind_at) : n.due_on ? String(n.due_on).slice(0, 10) : '';
  return d ? (d < hoje ? hoje : d) : hoje;
};
export const passosDaTarefa = (n: Nota, id: () => string) =>
  itensDa(n)
    .filter(x => !x.done && String(x.t || '').trim())
    .slice(0, ITENS_MAX)
    .map(x => ({ id: id().slice(0, 8), t: String(x.t).trim().slice(0, 80), done: false }));

/* "agora", "há 5 min", "há 3 h", "ontem" ou a data (ago do PWA) */
export function haQuanto(iso: string, agora = new Date()) {
  const m = Math.round((agora.getTime() - new Date(iso).getTime()) / 6e4);
  if (m < 1) return 'agora';
  if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = diaLocal(iso),
    ontem = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - 1);
  return d === hojeStr(ontem) ? 'ontem' : curto(d);
}
/* o texto da cópia: o corpo e as caixinhas */
export const textoParaEnviar = (n: Nota) => [String(n.body || '').trim(), ...itensDa(n).map(x => `${x.done ? '✓' : '☐'} ${x.t}`)].filter(Boolean).join('\n');

/* a data escrita "10/03/2027" (ou "10/3/27") → "2027-03-10"; null quando não é uma data que existe */
export function lerData(t: string) {
  const m = t.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (!m) return null;
  const a = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]),
    d = new Date(a, Number(m[2]) - 1, Number(m[1]));
  return d.getDate() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1 ? `${a}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}
export const mostrarData = (ymd: string) => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}`;

/* a leitura da anotação (Gus 02/11, como o Notas do iPhone e o Bear): o texto em blocos, para a tela desenhar parágrafos com
   respiro, "- item" ou "• item" como tópico e "1. item" como lista numerada; linhas em branco seguidas viram um vão só */
export type BlocoDoTexto = { tipo: 'paragrafo'; t: string } | { tipo: 'topico'; t: string } | { tipo: 'numero'; n: string; t: string } | { tipo: 'vao' };
export function blocosDoTexto(texto: string): BlocoDoTexto[] {
  const out: BlocoDoTexto[] = [];
  for (const l of String(texto || '').replace(/\s+$/, '').split('\n')) {
    const s = l.trim();
    const top = s.match(/^[-*•]\s+(.+)$/),
      num = s.match(/^(\d{1,3})[.)]\s+(.+)$/);
    if (!s) {
      if (out.length && out[out.length - 1].tipo !== 'vao') out.push({ tipo: 'vao' });
    } else if (top) out.push({ tipo: 'topico', t: top[1] });
    else if (num) out.push({ tipo: 'numero', n: num[1], t: num[2] });
    else out.push({ tipo: 'paragrafo', t: l.replace(/\s+$/, '') });
  }
  return out;
}

/* a linha da tarefa que nasce de uma anotação: a anotação "Só eu" vira tarefa "Só eu", morando só ou não (IA-061, R1). Antes,
   quem morava só fazia uma tarefa aberta, e quem entrasse na casa depois a via. */
export function tarefaDaNota(n: Nota, eu: string, casaId: string, novoId: () => string) {
  const passos = passosDaTarefa(n, novoId);
  return {
    household_id: casaId,
    title: tituloDa(n).slice(0, 120),
    due_date: diaDaTarefa(n),
    due_time: null,
    recurrence_days: null,
    points: 10,
    created_by: eu,
    private: !!n.private,
    opts: null,
    subtasks: passos.length ? passos : null,
  };
}
