/* Os pets da casa (v229, Gus 13/12/2026, prints aprovados em project-files/pets, DEC-M-135 a DEC-M-138), sem tela e sem rede
   (testado em __tests__/pets.test.ts). O pet mora na Casa › Pets. Os cuidados (vacina, vermífugo, banho…) são tarefas que se repetem,
   com o pet em opts.pet = { p: <id do pet>, k: <tipo do cuidado> }: aparecem no Hoje de quem cuida, com revezamento e aviso, como toda
   tarefa. A ração é contada pelo pacote (quantos dias dura e desde quando está aberto). O gasto do pet é um gasto da Finanças, na
   categoria Pet, com pet_id. */
import { diasEntre, somarDias } from '@/lib/datas';
import type { Tarefa } from './hoje';

export type TipoPet = 'cao' | 'gato' | 'passaro' | 'peixe' | 'roedor' | 'outro';
export type Pet = {
  id: string;
  name: string;
  kind: TipoPet;
  birth: string | null;
  weight: number | null;
  breed: string | null;
  vet: string | null;
  food_name: string | null;
  food_days: number | null;
  food_since: string | null;
  food_price: number | null;
  private: boolean;
  created_by: string;
  created_at: string;
  updated_at: string | null;
};
/* o gasto de um pet (expenses com pet_id), lido para a página do pet: o ano todo, não só os 4 meses da Finanças */
export type GastoPet = { id: string; pet_id: string; user_id: string; title: string; amount: number; day: string; private: boolean };

export const TIPOS_PET: [TipoPet, string][] = [
  ['cao', 'Cachorro'],
  ['gato', 'Gato'],
  ['passaro', 'Pássaro'],
  ['peixe', 'Peixe'],
  ['roedor', 'Roedor'],
  ['outro', 'Outro'],
];
export const nomeDoTipo = (k: TipoPet) => TIPOS_PET.find(t => t[0] === k)?.[1] ?? 'Pet';

/* ---------- os cuidados ---------- */
export type TipoCuidado = 'vacina' | 'vermifugo' | 'banho' | 'pulga' | 'consulta' | 'unha' | 'outro';
export const TIPOS_CUIDADO: [TipoCuidado, string][] = [
  ['vacina', 'Vacina'],
  ['vermifugo', 'Vermífugo'],
  ['banho', 'Banho'],
  ['pulga', 'Antipulgas'],
  ['consulta', 'Consulta'],
  ['unha', 'Cortar as unhas'],
  ['outro', 'Outro cuidado'],
];
export const nomeDoCuidado = (k: TipoCuidado) => TIPOS_CUIDADO.find(t => t[0] === k)?.[1] ?? 'Cuidado';

/* de quanto em quanto tempo (em dias): as escolhas do formulário */
export const REPETE_CUIDADO: [number, string][] = [
  [0, 'Não repete'],
  [7, 'Toda semana'],
  [15, 'A cada 15 dias'],
  [30, 'Todo mês'],
  [90, 'A cada 3 meses'],
  [180, 'A cada 6 meses'],
  [365, 'Todo ano'],
];
export function textoDoRepete(dias: number | null | undefined) {
  if (!dias) return 'não repete';
  const ja = REPETE_CUIDADO.find(r => r[0] === dias);
  if (ja) return ja[1].toLowerCase();
  return dias === 1 ? 'todo dia' : `a cada ${dias} dias`;
}

/* os cuidados de sempre de cada tipo de pet (o "Lembrar de" do Novo pet já vem marcado). É um ponto de partida comum: a data e o
   intervalo a pessoa ajusta depois, como o veterinário disse */
export type CuidadoPadrao = { k: TipoCuidado; titulo: string; cada: number };
export type GrupoDeCuidado = 'vacinas' | 'vermifugo' | 'banho' | 'pulga';
export const GRUPOS_CUIDADO: [GrupoDeCuidado, string][] = [
  ['vacinas', 'Vacinas'],
  ['vermifugo', 'Vermífugo'],
  ['banho', 'Banho'],
  ['pulga', 'Antipulgas'],
];
export function cuidadosDeSempre(kind: TipoPet): Record<GrupoDeCuidado, CuidadoPadrao[]> {
  const cao = kind === 'cao', gato = kind === 'gato';
  return {
    vacinas: cao
      ? [{ k: 'vacina', titulo: 'Vacina V10', cada: 365 }, { k: 'vacina', titulo: 'Vacina antirrábica', cada: 365 }]
      : gato
        ? [{ k: 'vacina', titulo: 'Vacina V4', cada: 365 }, { k: 'vacina', titulo: 'Vacina antirrábica', cada: 365 }]
        : [],
    vermifugo: cao || gato ? [{ k: 'vermifugo', titulo: 'Vermífugo', cada: 90 }] : [],
    banho: cao ? [{ k: 'banho', titulo: 'Banho', cada: 15 }] : [],
    pulga: cao || gato ? [{ k: 'pulga', titulo: 'Antipulgas', cada: 30 }] : [],
  };
}
/* os grupos que fazem sentido para o tipo (peixe e pássaro não têm vacina nem banho) e os que já vêm marcados */
export const gruposDoTipo = (kind: TipoPet) => GRUPOS_CUIDADO.filter(([g]) => cuidadosDeSempre(kind)[g].length > 0);

/* o pet de uma tarefa (opts.pet) */
export function petDaTarefa(t: Pick<Tarefa, 'opts'>): { p: string; k: TipoCuidado } | null {
  const o = t.opts as { pet?: { p?: unknown; k?: unknown } } | null | undefined;
  const p = o?.pet?.p;
  if (typeof p !== 'string') return null;
  const k = TIPOS_CUIDADO.some(x => x[0] === o?.pet?.k) ? (o!.pet!.k as TipoCuidado) : 'outro';
  return { p, k };
}
/* o nome da tarefa: "Vacina V10 · Mel" (lê bem no Hoje, sem precisar saber se é "da" ou "do") */
export const tituloDoCuidado = (titulo: string, pet: Pick<Pet, 'name'>) => `${titulo.replace(/\s+/g, ' ').trim()} · ${pet.name.trim()}`.slice(0, 80);
/* o nome sem o pet, para a página do pet */
export const cuidadoSemPet = (t: Pick<Tarefa, 'title'>, pet: Pick<Pet, 'name'>) => {
  const fim = ` · ${pet.name.trim()}`;
  return t.title.endsWith(fim) ? t.title.slice(0, -fim.length) : t.title;
};

/* os cuidados abertos de um pet, do mais perto ao mais longe */
export function cuidadosDoPet(tarefas: Tarefa[], petId: string): Tarefa[] {
  return tarefas.filter(t => t.status === 'open' && petDaTarefa(t)?.p === petId).sort((a, b) => a.due_date.localeCompare(b.due_date) || a.title.localeCompare(b.title));
}
/* "3 de 4 cuidados em dia": em dia = o que não venceu (o de hoje ainda está em dia) */
export function emDiaDoPet(tarefas: Tarefa[], petId: string, hoje: string): { total: number; emDia: number; atrasados: Tarefa[] } {
  const cs = cuidadosDoPet(tarefas, petId);
  const atrasados = cs.filter(t => t.due_date < hoje);
  return { total: cs.length, emDia: cs.length - atrasados.length, atrasados };
}
/* os cuidados da semana (até daqui a 7 dias), para a linha da Casa */
export const cuidadosDaSemana = (tarefas: Tarefa[], pets: Pick<Pet, 'id'>[], hoje: string) => {
  const ids = new Set(pets.map(p => p.id)),
    ate = somarDias(hoje, 7);
  return tarefas.filter(t => t.status === 'open' && t.due_date <= ate && ids.has(petDaTarefa(t)?.p ?? '')).length;
};

/* ---------- a ração ---------- */
export type Racao = { resta: number; parte: number; acabaEm: string };
/* quanto falta do pacote: resta = dias até acabar (0 = acaba hoje, negativo = já acabou), parte = quanto já foi (0 a 1) */
export function racaoDoPet(p: Pick<Pet, 'food_days' | 'food_since'>, hoje: string): Racao | null {
  if (!p.food_days || !p.food_since) return null;
  const acabaEm = somarDias(p.food_since, p.food_days);
  const resta = diasEntre(hoje, acabaEm);
  return { resta, parte: Math.max(0, Math.min(1, diasEntre(p.food_since, hoje) / p.food_days)), acabaEm };
}
export const DIAS_AVISO_RACAO = 5;
export const racaoAcabando = (r: Racao | null) => !!r && r.resta <= DIAS_AVISO_RACAO;
export function textoDaRacao(r: Racao): string {
  if (r.resta < 0) return 'já acabou';
  if (r.resta === 0) return 'acaba hoje';
  if (r.resta === 1) return 'acaba amanhã';
  return `acaba em ~${r.resta} dias`;
}
/* o nome do item na lista de compras */
export const itemDaRacao = (p: Pick<Pet, 'name' | 'food_name'>) => (p.food_name?.trim() || `Ração da ${p.name.trim()}`).slice(0, 80);
/* os pets com a ração acabando (o "Precisa de atenção" da Casa) */
export const racoesAcabando = (pets: Pet[], hoje: string) =>
  pets.map(p => ({ p, r: racaoDoPet(p, hoje) })).filter((x): x is { p: Pet; r: Racao } => racaoAcabando(x.r)).sort((a, b) => a.r.resta - b.r.resta);

/* ---------- o pet em palavras ---------- */
/* a idade pelo nascimento: "4 anos", "8 meses", "3 semanas" */
export function idadeDoPet(birth: string | null, hoje: string): string | null {
  if (!birth || birth > hoje) return null;
  const [a1, m1, d1] = birth.split('-').map(Number), [a2, m2, d2] = hoje.split('-').map(Number);
  let meses = (a2! - a1!) * 12 + (m2! - m1!);
  if (d2! < d1!) meses -= 1;
  if (meses >= 24) return `${Math.floor(meses / 12)} anos`;
  if (meses >= 12) return '1 ano';
  if (meses >= 1) return meses === 1 ? '1 mês' : `${meses} meses`;
  const sem = Math.floor(diasEntre(birth, hoje) / 7);
  return sem <= 1 ? 'recém-chegado' : `${sem} semanas`;
}
const pesoTexto = (kg: number) => `${String(Math.round(kg * 10) / 10).replace('.', ',')} kg`;
export function descricaoDoPet(p: Pick<Pet, 'kind' | 'breed' | 'birth' | 'weight'>, hoje: string): string {
  return [p.breed?.trim() || nomeDoTipo(p.kind).toLowerCase(), idadeDoPet(p.birth, hoje), p.weight ? pesoTexto(p.weight) : null].filter(Boolean).join(' · ');
}
/* "Mel e Thor", "Mel, Thor e Nina" */
export const nomesDosPets = (pets: Pick<Pet, 'name'>[]) => {
  const n = pets.map(p => p.name.trim());
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} e ${n[n.length - 1]}` : (n[0] ?? '');
};

/* ---------- os gastos ---------- */
export const CATEGORIA_PET = '🐶 Pet';
export const tituloDoGasto = (titulo: string, pet: Pick<Pet, 'name'>) => tituloDoCuidado(titulo, pet);
/* quanto o pet custou no mês (AAAA-MM) */
export const gastoNoMes = (gastos: GastoPet[], petId: string, mes: string) =>
  Math.round(gastos.filter(g => g.pet_id === petId && g.day.slice(0, 7) === mes).reduce((s, g) => s + g.amount, 0) * 100) / 100;

/* quanto o pet custou nos últimos 12 meses e em quê (o cartão do Plus): ração, banho, saúde e outros, pelo nome do gasto */
export type ParteDoCusto = { k: 'racao' | 'banho' | 'saude' | 'outros'; titulo: string; valor: number; parte: number };
const PARTES_CUSTO: [ParteDoCusto['k'], string, RegExp | null][] = [
  ['racao', 'Ração', /\b(ra[çc][ãa]o|petisco|areia)/i],
  ['banho', 'Banho e tosa', /\b(banho|tosa)/i],
  ['saude', 'Saúde', /\b(vacina|verm[íi]fugo|consulta|veterin|rem[ée]dio|antipulga|exame|castra)/i],
  ['outros', 'Outros', null],
];
export function custoDoAno(gastos: GastoPet[], petId: string, hoje: string): { total: number; partes: ParteDoCusto[] } {
  const desde = somarDias(hoje, -365);
  const meus = gastos.filter(g => g.pet_id === petId && g.day > desde && g.day <= hoje);
  const soma: Record<ParteDoCusto['k'], number> = { racao: 0, banho: 0, saude: 0, outros: 0 };
  for (const g of meus) soma[PARTES_CUSTO.find(([, , re]) => !re || re.test(g.title))![0]] += g.amount;
  const total = Math.round(meus.reduce((s, g) => s + g.amount, 0) * 100) / 100;
  const partes = PARTES_CUSTO.map(([k, titulo]) => ({ k, titulo, valor: Math.round(soma[k] * 100) / 100, parte: total ? soma[k] / total : 0 })).filter(p => p.valor > 0).sort((a, b) => b.valor - a.valor);
  return { total, partes };
}

/* ---------- o formulário ---------- */
export type FormPet = { nome: string; kind: TipoPet; nascimento: string; peso: string; raca: string; vet: string; soEu: boolean };
export type ErrosPet = Partial<Record<'nome' | 'nascimento' | 'peso', string>>;
/* dd/mm/aaaa para AAAA-MM-DD (null se não é uma data de verdade) */
export function dataDoCampo(t: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(`${iso}T12:00:00`);
  return !Number.isNaN(d.getTime()) && d.getDate() === Number(m[1]) && d.getMonth() + 1 === Number(m[2]) ? iso : null;
}
export const campoDaData = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '');
export const numeroDoCampo = (t: string) => {
  const v = Number(t.trim().replace(/\./g, '').replace(',', '.'));
  return t.trim() && Number.isFinite(v) ? v : null;
};
export function errosDoPet(f: FormPet, hoje: string): ErrosPet {
  const e: ErrosPet = {};
  if (!f.nome.trim()) e.nome = 'Escreva o nome do pet, como “Mel”.';
  else if (f.nome.trim().length > 40) e.nome = 'O nome vai até 40 letras.';
  if (f.nascimento.trim()) {
    const d = dataDoCampo(f.nascimento);
    if (!d) e.nascimento = 'Escreva a data como 15/03/2022.';
    else if (d > hoje) e.nascimento = 'O nascimento não pode ser depois de hoje.';
    else if (d < '1980-01-01') e.nascimento = 'Confira o ano do nascimento.';
  }
  if (f.peso.trim()) {
    const v = numeroDoCampo(f.peso);
    if (v == null || v <= 0 || v > 200) e.peso = 'Escreva o peso em kg, como 12 ou 4,5.';
  }
  return e;
}
export function linhaDoPet(f: FormPet): Pick<Pet, 'name' | 'kind' | 'birth' | 'weight' | 'breed' | 'vet' | 'private'> {
  return {
    name: f.nome.replace(/\s+/g, ' ').trim().slice(0, 40),
    kind: f.kind,
    birth: f.nascimento.trim() ? dataDoCampo(f.nascimento) : null,
    weight: f.peso.trim() ? Math.round(numeroDoCampo(f.peso)! * 100) / 100 : null,
    breed: f.raca.replace(/\s+/g, ' ').trim().slice(0, 60) || null,
    vet: f.vet.replace(/\s+/g, ' ').trim().slice(0, 120) || null,
    private: f.soEu,
  };
}

/* ---------- a tarefa de um cuidado ---------- */
export type NovoCuidado = { k: TipoCuidado; titulo: string; dia: string; cada: number; quem: string | null; revezar: string[] };
/* as colunas da tarefa: o pet em opts.pet; revezar só no que repete, entre 2 ou mais, e nunca no "só meu" (como o banco pede) */
export function tarefaDoCuidado(pet: Pick<Pet, 'id' | 'name' | 'private'>, c: NovoCuidado) {
  const reveza = !!c.cada && !pet.private && c.revezar.length >= 2 ? c.revezar.slice(0, 6) : null;
  const opts: Record<string, unknown> = { pet: { p: pet.id, k: c.k } };
  if (reveza) opts.r = reveza;
  return {
    title: tituloDoCuidado(c.titulo, pet),
    due_date: c.dia,
    due_time: null,
    recurrence_days: c.cada ? Math.max(1, Math.min(366, c.cada)) : null,
    opts,
    private: pet.private,
    assigned_to: pet.private ? null : reveza ? (reveza.includes(c.quem ?? '') ? c.quem : reveza[0]!) : c.quem,
  };
}
/* a 1ª data de cada cuidado de sempre no Novo pet: o que se faz sempre começa hoje (banho, antipulgas); vacina e vermífugo, que a
   pessoa talvez já tenha dado, ficam para daqui a uma semana, para dar tempo de ajustar a data certa */
export const primeiraData = (k: TipoCuidado, hoje: string) => (k === 'vacina' || k === 'vermifugo' ? somarDias(hoje, 7) : hoje);

/* a próxima data depois de marcar feito (a mesma conta do banco para o que repete a cada N dias, sem regra de semana ou mês) */
export function proximaDoCuidado(t: Pick<Tarefa, 'due_date' | 'recurrence_days'>, hoje: string): string | null {
  if (!t.recurrence_days) return null;
  const base = t.due_date > hoje ? t.due_date : hoje;
  let d = t.due_date;
  while (d <= base) d = somarDias(d, t.recurrence_days);
  return d;
}

/* ---------- a carteirinha de vacina (Plus) ---------- */
/* a data do lembrete de uma vacina lida: a próxima escrita na carteirinha; sem ela, um ano depois da última dose; sem nenhuma, daqui a
   uma semana (para a pessoa conferir). O que já passou fica para hoje: está atrasada */
/* o que a carteirinha trouxe vira o cuidado certo: vermífugo a cada 3 meses, antipulgas todo mês, o resto vacina de todo ano (revisão do Codex, 13/12) */
export function cuidadoDaCarteirinha(nome: string): { k: TipoCuidado; cada: number; titulo: string } {
  const n = nome.replace(/\s+/g, ' ').trim();
  if (/verm[ií]fug/i.test(n)) return { k: 'vermifugo', cada: 90, titulo: 'Vermífugo' };
  if (/pulga|carrapat|ectoparasit/i.test(n)) return { k: 'pulga', cada: 30, titulo: 'Antipulgas' };
  return { k: 'vacina', cada: 365, titulo: tituloDaVacina(n) };
}
export function lembreteDaVacina(v: { ultima: string | null; proxima: string | null }, hoje: string, cada = 365): string {
  const d = v.proxima ?? (v.ultima ? somarDias(v.ultima, cada) : somarDias(hoje, 7));
  return d < hoje ? hoje : d;
}
/* "Vacina V10" a partir do nome lido ("V10", "vacina antirrábica") */
export const tituloDaVacina = (nome: string) => {
  const n = nome.replace(/\s+/g, ' ').trim();
  return (/^vacina\b/i.test(n) ? n.charAt(0).toUpperCase() + n.slice(1) : `Vacina ${n}`).slice(0, 60);
};

/* o valor da linha "Pets" em Mais da casa: "Mel e Thor · 3 cuidados na semana" (sem pet, nada: a linha abre no vazio que ensina) */
export function valorDosPets(pets: Pet[], tarefas: Tarefa[], hoje: string): string {
  if (!pets.length) return '';
  const n = cuidadosDaSemana(tarefas, pets, hoje);
  return [nomesDosPets(pets.slice(0, 3)) + (pets.length > 3 ? ' e mais' : ''), n ? `${n} ${n === 1 ? 'cuidado' : 'cuidados'} na semana` : ''].filter(Boolean).join(' · ');
}

/* ---------- a carteirinha por foto (Plus, DEC-M-137): o app confere de novo o que a Mya leu ---------- */
export type VacinaLida = { nome: string; ultima: string | null; proxima: string | null };

const DATA_LIDA = /^\d{4}-\d{2}-\d{2}$/;
/** lê o que o servidor mandou: até 12 vacinas, com nome e datas válidas */
export function lerVacinas(v: unknown): VacinaLida[] {
  const lista = Array.isArray((v as { vacinas?: unknown } | null)?.vacinas) ? ((v as { vacinas: unknown[] }).vacinas as unknown[]) : [];
  return lista
    .map(x => x as Record<string, unknown>)
    .filter(x => x && typeof x.nome === 'string' && x.nome.trim())
    .map(x => ({
      nome: String(x.nome).replace(/\s+/g, ' ').trim().slice(0, 50),
      ultima: typeof x.ultima === 'string' && DATA_LIDA.test(x.ultima) ? x.ultima : null,
      proxima: typeof x.proxima === 'string' && DATA_LIDA.test(x.proxima) ? x.proxima : null,
    }))
    .slice(0, 12);
}

