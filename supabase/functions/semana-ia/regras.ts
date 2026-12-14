// A semana com a IA (Gus 06/12/2026, DEC-M-054): o que vai para a IA, como a resposta é lida e o que o Grátis vê.
// Sem Deno nem rede: testado em __tests__/semana-ia.test.ts. O index.ts busca os alvos, chama a IA e grava.

export const MODELO = 'claude-haiku-5-5';
export const MAX_SAIDA = 1300; // + uma sugestão por hábito (DEC-M-063)
/* teto do mês só da semana com a IA (separado da cota dos pedidos): em microdólares; muda pelo segredo HOMYA_SEMANA_TETO_MICRO */
export const TETO_PADRAO_MICRO = 1_000_000; // US$ 1 por mês (Gus 07/12/2026)
/* true: só quem tem o Plus recebe (o Grátis vê o convite) */
export const SO_PLUS_PADRAO = true; // só o Plus (Gus 07/12/2026, cartão das 10:47Z)
const PRECO: [number, number] = [0.1, 0.5]; // Haiku 5.5, US$ por milhão de tokens (entrada, saída) = microdólares por token
export const custoMicro = (entrada: number, saida: number) => Math.ceil(entrada * PRECO[0] + saida * PRECO[1]);

export const OBJETIVOS: Record<string, string> = {
  lembrar: 'não esquecer o que tem que fazer',
  dividir: 'dividir as tarefas da casa',
  mercado: 'gastar menos no mercado',
  contas: 'pagar as contas em dia',
  gastos: 'saber para onde vai o dinheiro',
  juntar: 'juntar dinheiro ou sair das dívidas',
  cuidar: 'cuidar de si: água, sono, treino, estudo',
  agenda: 'não perder compromissos',
  grande: 'chegar a um objetivo grande',
};

export const SISTEMA = `Você é o Homya, um app que organiza a casa. Toda semana você escreve para a pessoa como foi a semana dela, em português do Brasil,
com linguagem bem simples, frases curtas, sem termos técnicos, sem culpa e sem exagero. Use só os números recebidos; nunca invente.
Responda só com JSON neste formato:
{"resumo": "2 frases sobre a semana", "areas": [{"area": "Tarefas" | "Contas" | "Gastos" | "Hábitos", "como_foi": "1 frase", "sugestao": "1 frase com uma ação concreta para a próxima semana"}],
 "habitos": [{"nome": "o nome exato do hábito recebido", "sugestao": "1 frase com uma ação concreta e pequena para chegar ao alvo dele na próxima semana"}]}
Inclua só as áreas que têm números. Ponha primeiro a área mais ligada aos objetivos da pessoa. No máximo 4 áreas.
Em "habitos", uma sugestão para cada hábito de "detalhe_habitos" (no máximo 8), usando os números dele (média, alvo, fim de semana contra os outros dias).`;

export type Resumo = Record<string, unknown>;
export type Area = { area: string; como_foi: string; sugestao: string };
export type SugestaoDoHabito = { nome: string; sugestao: string };
export type Semana = { resumo: string; areas: Area[]; habitos?: SugestaoDoHabito[] };

/** O humor saiu do app (DEC-M-200): o resumo do banco (private.resumo_da_semana) ainda lista os hábitos pelo nome; tira os de humor. */
export function semHumor(resumo: Resumo, nomesDoHumor: string[]): Resumo {
  const fora = new Set(nomesDoHumor.map(n => n.slice(0, 40)));
  if (!fora.size || !Array.isArray(resumo.habitos)) return resumo;
  return { ...resumo, habitos: (resumo.habitos as { nome?: string }[]).filter(h => !fora.has(String(h?.nome ?? ''))) };
}

export function pedidoDaSemana(resumo: Resumo, objetivos: string[], habitos: DetalheDoHabito[] = []): string {
  const obj = objetivos.map(o => OBJETIVOS[o]).filter(Boolean);
  return JSON.stringify({ objetivos: obj.length ? obj : ['organizar a casa'], semana: resumo, ...(habitos.length ? { detalhe_habitos: habitos } : {}) });
}

/* ---------- o detalhe de cada hábito (DEC-M-063): só números, para a IA sugerir uma ação por hábito na página dele ---------- */
export type Meta = { id: string; title: string; kind: string; target: number | null; unit: string | null; period: string | null };
export type Registro = { goal_id: string; on_day: string; amount: number };
export type DetalheDoHabito = {
  nome: string; tipo: string; alvo: number | null; unidade: string | null; periodo: string;
  semana: number; media_4_semanas: number; media_fim_de_semana: number | null; media_dias_uteis: number | null; dias_anotados_na_semana: number;
};
const MEDIA_POR_DIA = ['water', 'sleep'];
const PELOS_DIAS = ['gym', 'fight'];
/* o humor (mood) saiu do app (DEC-M-200): não entra na semana */
const SEM_DETALHE = ['mood', 'number', 'cycle', 'quit', 'fast', 'meta', 'rotina', 'save', 'debt', 'steps', 'diet'];
const r1 = (n: number) => Math.round(n * 10) / 10;
const mediaDe = (v: number[]) => (v.length ? v.reduce((a, x) => a + x, 0) / v.length : 0);
const somar = (d: string, n: number) => new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10) + n)).toISOString().slice(0, 10);
const diaDaSemana = (d: string) => new Date(d + 'T12:00:00Z').getUTCDay();
/** semana = a segunda da semana que acabou; olha ela e as 4 de antes. Até 8 hábitos, os que têm registro. */
export function detalheDosHabitos(metas: Meta[], registros: Registro[], semana: string): DetalheDoHabito[] {
  const fim = somar(semana, 7), de4 = somar(semana, -28);
  return metas
    .filter(g => !SEM_DETALHE.includes(g.kind))
    .map(g => {
      /* cada tipo na unidade do alvo (como o Desempenho do app): o treino guarda o peso de cada exercício e o alvo é de treinos,
         então conta 1 por dia com treino; a luta, dias; o estudo guarda minutos e o alvo é em horas */
      const porDias = PELOS_DIAS.includes(g.kind);
      const rs = registros.filter(r => r.goal_id === g.id && (porDias ? r.amount >= 0 : r.amount > 0));
      const porDia = new Map<string, number>();
      rs.forEach(r => porDia.set(r.on_day, porDias ? 1 : (porDia.get(r.on_day) || 0) + (g.kind === 'study' ? r.amount / 60 : r.amount)));
      const media = MEDIA_POR_DIA.includes(g.kind);
      const naSemana = [...porDia].filter(([d]) => d >= semana && d < fim);
      const valor = (lista: [string, number][], dias: number) => (media ? mediaDe(lista.map(x => x[1])) : lista.reduce((a, x) => a + x[1], 0) / dias);
      const antes = [...porDia].filter(([d]) => d >= de4 && d < semana);
      const fds = [...porDia].filter(([d]) => d >= de4 && d < fim && [0, 6].includes(diaDaSemana(d)));
      const uteis = [...porDia].filter(([d]) => d >= de4 && d < fim && ![0, 6].includes(diaDaSemana(d)));
      return {
        nome: g.title.slice(0, 40), tipo: g.kind, alvo: g.target, unidade: porDias ? (g.kind === 'gym' ? 'treinos' : 'dias') : g.kind === 'study' ? 'horas' : g.unit, periodo: g.period || 'week',
        semana: r1(media ? valor(naSemana, 1) : naSemana.reduce((a, x) => a + x[1], 0)),
        media_4_semanas: r1(media ? valor(antes, 1) : antes.reduce((a, x) => a + x[1], 0) / 4),
        media_fim_de_semana: fds.length >= 3 ? r1(valor(fds, 10)) : null,
        media_dias_uteis: uteis.length >= 6 ? r1(valor(uteis, 25)) : null,
        dias_anotados_na_semana: naSemana.length,
      };
    })
    .filter(x => x.semana > 0 || x.media_4_semanas > 0)
    .slice(0, 8);
}

const curto = (s: unknown, max: number) => (typeof s === 'string' ? s.trim().slice(0, max) : '');
/** Lê a resposta da IA (o JSON, mesmo com texto em volta); null se não der para usar. */
export function lerSemana(txt: string): Semana | null {
  const i = txt.indexOf('{'), f = txt.lastIndexOf('}');
  if (i < 0 || f <= i) return null;
  try {
    const j = JSON.parse(txt.slice(i, f + 1)) as { resumo?: unknown; areas?: unknown };
    const resumo = curto(j.resumo, 400);
    if (!resumo) return null;
    const areas = (Array.isArray(j.areas) ? j.areas : [])
      .map(a => ({ area: curto(a?.area, 20), como_foi: curto(a?.como_foi, 200), sugestao: curto(a?.sugestao, 200) }))
      .filter(a => a.area && a.sugestao)
      .slice(0, 4);
    const habitos = (Array.isArray((j as { habitos?: unknown }).habitos) ? ((j as { habitos: { nome?: unknown; sugestao?: unknown }[] }).habitos) : [])
      .map(h => ({ nome: curto(h?.nome, 40), sugestao: curto(h?.sugestao, 200) }))
      .filter(h => h.nome && h.sugestao)
      .slice(0, 8);
    return habitos.length ? { resumo, areas, habitos } : { resumo, areas };
  } catch {
    return null;
  }
}

/** O Grátis vê o resumo e uma sugestão (a primeira área); o Plus, todas (cartão das 20:36Z: "Plus mais completo"). */
/* as sugestões por hábito são da análise, do Plus (DEC-M-063): o Grátis não recebe */
export const paraOPlano = (s: Semana, plus: boolean): Semana => (plus ? s : { resumo: s.resumo, areas: s.areas.slice(0, 1) });

/** A segunda-feira da semana que termina no domingo de hoje (em Brasília): é a chave da semana. */
export function segundaDaSemana(agora = new Date()): string {
  const br = new Date(agora.getTime() - 3 * 3600_000);
  const dia = br.getUTCDay(); // 0 = domingo
  const volta = dia === 0 ? 6 : dia - 1;
  return new Date(Date.UTC(br.getUTCFullYear(), br.getUTCMonth(), br.getUTCDate() - volta)).toISOString().slice(0, 10);
}
