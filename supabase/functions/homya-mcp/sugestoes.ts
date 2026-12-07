// As sugestões das Análises (Gus 06/12/2026: "uma IA pra avaliar e sugerir melhorias nas finanças"; "sugerir em vez de pontuar o
// que já está escrito"). O app manda o mês ou o ano já somado (src/dados/regras/analisesMais.ts: resumoParaIA e resumoDoAnoParaIA),
// sem nomes de pessoas; a IA só lê e devolve até 4 sugestões em JSON. Sem ferramentas e sem ler o banco: os números vêm prontos.
// Gasta 1 pedido da cota, como uma mensagem do chat (rota /chat com { avaliar }, em index.ts).
type Json = Record<string, unknown>;

export const MAX_RESUMO = 6000; // caracteres do resumo em JSON (o do mês cabe em ~2.500)
export const MAX_SAIDA = 2000; // tokens da resposta: 4 frases curtas cabem em ~400; folga para o modelo não cortar no meio

export const SISTEMA_SUGESTOES = `Você é o Homya, o app da casa. Recebe em JSON as finanças de um mês ou de um ano de uma pessoa ou casa no Brasil, já somadas
pelo app (valores em reais). Devolva SÓ um JSON {"ideias": ["...", "..."]} com 3 ou 4 sugestões práticas para sobrar mais dinheiro.
Regras:
- Cada sugestão diz o que fazer e quanto isso rende, com os números do JSON (ex.: "Ponha um limite de R$ 600 para o carro: no ritmo de agora, ele chega a R$ 950").
- Não descreva o que a pessoa já vê (não repita totais, porcentagens nem comparações sem dizer o que fazer com elas).
- Português do Brasil simples, para leigo: frases curtas, até 30 palavras cada, sem termos técnicos, sem emojis, sem markdown.
- Só o que der para fazer no Homya ou na vida real: limite por tipo, guardar antes de gastar, juntar idas ao mercado, rever uma conta que subiu, trocar um plano, dividir uma conta.
- Nunca invente número que não esteja no JSON nem conte com renda que não aparece. Sem julgar a pessoa e sem culpa.
- "parcial" diz se o mês ainda não acabou: aí o ritmo por dia vale mais que o total. No ano, pense no ano que vem.
- Não recomende investimento, empréstimo, banco ou produto financeiro específico.`;

/** o resumo que o app mandou: um objeto pequeno; outra coisa = null */
export function lerResumo(v: unknown): Json | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const s = JSON.stringify(v);
  return s.length > 2 && s.length <= MAX_RESUMO ? (v as Json) : null;
}

/** as sugestões da resposta da IA: o primeiro objeto JSON do texto, só com frases curtas; sem nada útil = null */
export function lerSugestoes(texto: string): { ideias: string[] } | null {
  const limpar = (xs: unknown[]) => {
    const ideias = xs
      .filter((x): x is string => typeof x === "string" && !!x.trim())
      .map(x => x.replace(/\s+/g, " ").trim().slice(0, 220))
      .slice(0, 4);
    return ideias.length ? { ideias } : null;
  };
  const a = texto.indexOf("{"), b = texto.lastIndexOf("}");
  if (a >= 0 && b > a) {
    try {
      const o = JSON.parse(texto.slice(a, b + 1)) as Json;
      return Array.isArray(o.ideias) ? limpar(o.ideias) : null;
    } catch { /* JSON cortado: abaixo */ }
  }
  if (a >= 0) {
    // JSON cortado no meio: só as frases com as aspas fechadas (a última, sem fim, fica de fora)
    const completas: string[] = [];
    for (const m of texto.slice(a).matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
      try { completas.push(JSON.parse(`"${m[1]}"`) as string); } catch { /* ignora */ }
    }
    return limpar(completas.filter(x => x !== "ideias"));
  }
  // sem JSON: uma lista simples, uma sugestão por linha ("1. ...", "- ...")
  const linhas = texto.split("\n")
    .map(l => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim())
    .filter(l => l.length >= 20);
  return limpar(linhas);
}
