// A semana com a IA (Gus 06/12/2026, DEC-M-054): o que vai para a IA, como a resposta é lida e o que o Grátis vê.
// Sem Deno nem rede: testado em __tests__/semana-ia.test.ts. O index.ts busca os alvos, chama a IA e grava.

export const MODELO = 'claude-haiku-5-5';
export const MAX_SAIDA = 900;
/* teto do mês só da semana com a IA (separado da cota dos pedidos): US$ 3 em microdólares; muda pelo segredo HOMYA_SEMANA_TETO_MICRO */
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
{"resumo": "2 frases sobre a semana", "areas": [{"area": "Tarefas" | "Contas" | "Gastos" | "Hábitos", "como_foi": "1 frase", "sugestao": "1 frase com uma ação concreta para a próxima semana"}]}
Inclua só as áreas que têm números. Ponha primeiro a área mais ligada aos objetivos da pessoa. No máximo 4 áreas.`;

export type Resumo = Record<string, unknown>;
export type Area = { area: string; como_foi: string; sugestao: string };
export type Semana = { resumo: string; areas: Area[] };

export function pedidoDaSemana(resumo: Resumo, objetivos: string[]): string {
  const obj = objetivos.map(o => OBJETIVOS[o]).filter(Boolean);
  return JSON.stringify({ objetivos: obj.length ? obj : ['organizar a casa'], semana: resumo });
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
    return { resumo, areas };
  } catch {
    return null;
  }
}

/** O Grátis vê o resumo e uma sugestão (a primeira área); o Plus, todas (cartão das 20:36Z: "Plus mais completo"). */
export const paraOPlano = (s: Semana, plus: boolean): Semana => (plus ? s : { resumo: s.resumo, areas: s.areas.slice(0, 1) });

/** A segunda-feira da semana que termina no domingo de hoje (em Brasília): é a chave da semana. */
export function segundaDaSemana(agora = new Date()): string {
  const br = new Date(agora.getTime() - 3 * 3600_000);
  const dia = br.getUTCDay(); // 0 = domingo
  const volta = dia === 0 ? 6 : dia - 1;
  return new Date(Date.UTC(br.getUTCFullYear(), br.getUTCMonth(), br.getUTCDate() - volta)).toISOString().slice(0, 10);
}
