// Homya — a camada comum do conector (lote 1 do MCP ampliado, 12/12/2026): o que vale para todos os blocos, sem mudar nenhum deles.
// - achar pelo nome: todo campo *_id aceita o id ou o nome (tarefa, compromisso, anotação, conta, gasto, hábito, filme, recado, memória);
//   com mais de um parecido, devolve as opções com o id, e a IA pergunta qual.
// - aviso de duplicado: criar o que já existe igual (mesmo nome e dia) não cria de novo, a menos que venha repetir=true
//   (a IA da pessoa às vezes repete a chamada depois de um erro de rede).
// - páginas e filtros nas listas grandes (pagina, por_pagina; em ver_tarefas, quem e prazo_ate).
// - fazer_varios: até 20 blocos numa chamada só; com 3 ou mais mudanças que apagam ou mexem, devolve antes a prévia e um código de
//   confirmação, e só faz com o código (a pessoa vê a lista e diz sim).
// - trocar_lista: limpar a lista (toda ou só os comprados) ou trocá-la pela lista nova, mexendo só no que muda.
// - ver_registro: o que a IA fez (public.h2_registro da própria pessoa).
// - conjuntos: o conector pode mandar só parte dos blocos (?conjunto=essencial ou casa,financas,pessoal), para gastar menos tokens.
// - com a v223: chave_pedido (o mesmo pedido repetido devolve a mesma resposta), desfazer (volta a última mudança da IA, com o caminho
//   de volta montado antes de mudar, o mesmo do Desfazer do chat) e trocar_lista numa transação só. Antes da v223 entrar no banco,
//   tudo segue funcionando sem essas três (o conector confere e cai no jeito antigo).
// Tudo com o cliente da PESSOA (RLS de sempre); nada aqui usa service_role.
import { FERRAMENTAS, FORA_DO_HOMYA, NO_NIVO, SAIU, SAIU_DO_HOMYA, NOMES, semCamposDeQuemVe, soDaCasa, lerId, linhaCompra, linhaOutro, normalizar, type Ferramenta, type Json } from "./blocos.ts";
import { chamar, dados, registrar, texto, type Ctx } from "./executar.ts";
import { FERRAMENTAS_PESSOAL, chamarPessoal } from "./modulos-pessoal.ts";
import { FERRAMENTAS_CASA, chamarCasa } from "./modulos-casa.ts";
import { FERRAMENTAS_MAIS, chamarMais, restaurarLinhas } from "./modulos-mais.ts";

type Resultado = { content: { type: string; text: string }[]; structuredContent?: unknown; isError: boolean };

const LEITURA = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const MUDA = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false };
const PAGINA = { type: "integer", minimum: 1, maximum: 100, description: "página (1 = a primeira)" };
const POR_PAGINA = { type: "integer", minimum: 1, maximum: 100, description: "itens por página (padrão 50)" };
const CODIGO = { type: "string", maxLength: 12, description: "o código que a prévia devolveu, depois do sim da pessoa" };
export const MAX_ACOES = 20;
/** A partir de quantas mudanças que apagam ou mexem uma chamada pede a prévia com código. */
export const LIMITE_EM_MASSA = 3;
export const POR_PAGINA_PADRAO = 50;

/* ---------------- os blocos novos da camada comum ---------------- */

export const FERRAMENTAS_NUCLEO: Ferramenta[] = [
  {
    name: "fazer_varios",
    title: "Fazer vários de uma vez",
    description:
      "Roda até 20 blocos numa chamada (ex.: concluir 5 tarefas, criar 8 compromissos). Cada ação: ferramenta + argumentos. " +
      "Com 3 ou mais que apagam ou mexem, a 1ª chamada só devolve a prévia e um código: mostre à pessoa e, com o sim, chame de novo com codigo_confirmacao.",
    inputSchema: {
      type: "object",
      properties: {
        acoes: {
          type: "array", minItems: 1, maxItems: MAX_ACOES,
          items: {
            type: "object",
            properties: { ferramenta: { type: "string", maxLength: 40 }, argumentos: { type: "object" } },
            required: ["ferramenta"], additionalProperties: false,
          },
        },
        parar_no_erro: { type: "boolean", default: false, description: "true para no primeiro erro" },
        simular: { type: "boolean", description: "true: só mostra o que faria (nomes já trocados pelos ids, duplicados avisados), sem gravar nada" },
        codigo_confirmacao: CODIGO,
      },
      required: ["acoes"],
      additionalProperties: false,
    },
    outputSchema: {
      type: "object",
      properties: {
        previa: { type: "boolean" }, codigo: { type: ["string", "null"] },
        resultados: { type: "array", items: { type: "object", properties: { ferramenta: { type: "string" }, ok: { type: "boolean" }, texto: { type: "string" } }, required: ["ferramenta", "ok", "texto"] } },
      },
      required: ["previa", "resultados"],
    },
    annotations: MUDA,
  },
  {
    name: "trocar_lista",
    title: "Limpar ou trocar uma lista",
    description:
      "Lista de compras (mercado, padrão) ou outra lista pelo nome. acao: limpar (tira tudo o que falta comprar), limpar_comprados (tira os já comprados) " +
      "ou substituir (fica só com itens, mexendo só no que muda). Tirar 3 ou mais pede a prévia com código, como em fazer_varios.",
    inputSchema: {
      type: "object",
      properties: {
        lista: { type: "string", maxLength: 40, description: "vazio = mercado" },
        acao: { type: "string", enum: ["limpar", "limpar_comprados", "substituir"] },
        itens: {
          type: "array", maxItems: 60,
          items: { type: "object", properties: { nome: { type: "string", maxLength: 80 }, quantidade: { type: "string", maxLength: 20 } }, required: ["nome"], additionalProperties: false },
        },
        codigo_confirmacao: CODIGO,
      },
      required: ["acao"],
      additionalProperties: false,
    },
    annotations: MUDA,
  },
  {
    name: "desfazer",
    title: "Desfazer",
    description: "Volta uma mudança que a IA fez (a mais recente, ou a do registro_id de ver_registro). Confirme com a pessoa antes.",
    inputSchema: { type: "object", properties: { registro_id: { type: "string" }, confirmado: { type: "boolean", const: true } }, required: ["confirmado"], additionalProperties: false },
    annotations: MUDA,
  },
  {
    name: "ver_capacidades",
    title: "Ver o que o Homya faz",
    description:
      "Sem nada: a lista curta dos blocos por assunto (uma linha cada). Com bloco: o formato completo daquele bloco, para chamá-lo (direto ou dentro de fazer_varios). " +
      "Use quando um bloco que você precisa não está na sua lista.",
    inputSchema: {
      type: "object",
      properties: { assunto: { type: "string", enum: ["casa", "financas", "pessoal", "cozinha"] }, bloco: { type: "string", maxLength: 40 } },
      additionalProperties: false,
    },
    annotations: LEITURA,
  },
  {
    name: "ver_registro",
    title: "Ver o que a IA fez",
    description: "O registro do que as IAs conectadas fizeram no Homya da pessoa (o mais novo primeiro). Filtra por bloco. Só leitura.",
    inputSchema: {
      type: "object",
      properties: { bloco: { type: "string", maxLength: 40 }, pagina: PAGINA, por_pagina: POR_PAGINA },
      additionalProperties: false,
    },
    outputSchema: {
      type: "object",
      properties: { registro: { type: "array", items: { type: "object", properties: { id: { type: ["string", "null"] }, quando: { type: "string" }, bloco: { type: "string" }, resumo: { type: "string" }, quem: { type: "string" }, pode_desfazer: { type: "boolean" } } } } },
      required: ["registro"],
    },
    annotations: LEITURA,
  },
];

/* ---------------- o catálogo do conector ---------------- */

const CAMPO_CASA = (FERRAMENTAS.find(f => f.name === "ver_dia")!.inputSchema.properties as Json).casa;
/** Os blocos que criam e o que conta como "igual" (o aviso de duplicado). */
const DUPLICAVEIS = ["criar_tarefa", "criar_compromisso", "criar_conta", "anotar", "anotar_gasto", "criar_meta", "criar_habito"];
/** Os que anunciam a chave do pedido (aceita em qualquer mudança; anunciar em todas custaria tokens). */
const COM_CHAVE = [...DUPLICAVEIS, "fazer_varios", "trocar_lista", "pagar_conta", "registrar_compra", "abastecer"];
const CHAVE = { type: "string", maxLength: 80, description: "id único deste pedido (8 a 80 letras): repetido, devolve a mesma resposta sem fazer de novo" };
/** As leituras com lista que ganham páginas, e o campo da lista que pagina (escolhido por bloco: ver_gastos tem por_tipo antes de gastos). */
export const CAMPO_DA_PAGINA: Record<string, string> = {
  ver_tarefas: "tarefas", ver_anotacoes: "anotacoes", buscar: "achados", ver_gastos: "gastos", ver_contas: "contas",
  ver_mural: "recados", ver_filmes: "para_ver", ver_registro: "registro", ver_em_casa: "produtos",
};
const PAGINAVEIS = Object.keys(CAMPO_DA_PAGINA);

/** Todos os blocos do conector: os de sempre (blocos.ts), os da camada comum e os dos módulos novos. Cópia: o chat da Mya segue com FERRAMENTAS. */
/** Só acrescenta (criar, anotar, marcar como feito): não apaga nem troca o que existia. O resto que muda é "destrutivo" para o cliente MCP. */
export const SO_ACRESCENTA = /^(criar|anotar|adicionar|escrever|registrar|lembrar|abastecer|repetir_na_lista|concluir_tarefa|reabrir_tarefa|marcar_|comprei_racao|cuidado_do_pet_feito|tomar_remedio|fazer_junto)(_|$)/;
/** A resposta de toda mudança (o mesmo formato em todos os blocos): o id do que mudou, o registro e se dá para desfazer. Sem campos obrigatórios:
    o aviso de duplicado e as prévias usam o mesmo objeto. */
export const SAIDA_DA_MUDANCA = {
  type: "object",
  properties: {
    ok: { type: "boolean" }, texto: { type: "string" }, id: { type: ["string", "null"] }, registro_id: { type: ["string", "null"] },
    pode_desfazer: { type: "boolean" }, duplicado: { type: "boolean" }, previa: { type: "boolean" }, simulado: { type: "boolean" },
    codigo: { type: ["string", "null"], description: "na prévia, o código de confirmação; no erro, o motivo (nao_achei, varios_parecidos, confirme, precisa_aceite, so_no_plus, recusado, invalido)" },
  },
};
export const FERRAMENTAS_MCP: Ferramenta[] = [...FERRAMENTAS, ...FERRAMENTAS_NUCLEO, ...FERRAMENTAS_PESSOAL, ...FERRAMENTAS_CASA, ...FERRAMENTAS_MAIS].filter(f => !FORA_DO_HOMYA.has(f.name)).map(f => {
  const g = structuredClone(f);
  const le = (g.annotations as { readOnlyHint?: boolean }).readOnlyHint === true;
  // o ChatGPT e o Claude pedem confirmação a cada bloco "destrutivo": criar não é (Gus 14/12/2026, auditoria do MCP)
  g.annotations = le
    ? { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
    : { readOnlyHint: false, destructiveHint: !SO_ACRESCENTA.test(g.name), idempotentHint: false, openWorldHint: false };
  // a saída fixa das mudanças (SAIDA_DA_MUDANCA) vai no structuredContent e é descrita uma vez (instruções e ver_capacidades), sem
  // repetir o esquema em cada bloco: repetido em ~80 blocos, custava ~15 mil tokens por conversa
  semCamposDeQuemVe(g.inputSchema);
  const p = g.inputSchema.properties as Json;
  if (g.name !== "ver_casas") p.casa ??= CAMPO_CASA;
  if (DUPLICAVEIS.includes(g.name)) p.repetir ??= { type: "boolean", description: "true cria mesmo se já existir igual" };
  if (PAGINAVEIS.includes(g.name)) { p.pagina ??= PAGINA; p.por_pagina ??= POR_PAGINA; }
  if (COM_CHAVE.includes(g.name)) p.chave_pedido ??= CHAVE;
  if (g.name === "ver_tarefas") {
    p.quem ??= { type: "string", maxLength: 60, description: 'só as de quem faz (nome ou "eu"), nas abertas' };
    p.prazo_ate ??= { type: "string", description: "AAAA-MM-DD: só as abertas com data até este dia" };
  }
  return g;
});
export const NOMES_MCP = new Set(FERRAMENTAS_MCP.map(f => f.name));
const PORNOME = new Map(FERRAMENTAS_MCP.map(f => [f.name, f]));
export const ehLeituraMcp = (nome: string) => (PORNOME.get(nome)?.annotations as { readOnlyHint?: boolean } | undefined)?.readOnlyHint === true;
/** Muda algo que já existia (apagar, editar, concluir, pagar...): o que conta para a prévia em massa. Criar não conta. */
export const ehMudancaForte = (nome: string) =>
  NOMES_MCP.has(nome) && !ehLeituraMcp(nome) && !/^(criar|anotar|adicionar|escrever|registrar|abastecer|lembrar|montar|repetir)(_|$)/.test(nome);

/* ---------------- conjuntos (menos tokens) ---------------- */

const BASE = ["ver_casas", "ver_perfil", "buscar", "fazer_varios", "ver_registro", "desfazer", "ver_resumo", "ver_capacidades", "ver_detalhe"];
/** O conjunto leve: a base e o dia; o resto se descobre com ver_capacidades e roda por fazer_varios (perto de 4 mil tokens). */
const LEVE = [...BASE, "ver_dia"];
/** Cozinha: receitas, cardápio, dieta, compras e o que tem em casa juntos (planejar a semana sem trocar de conjunto). */
const COZINHA = /receita|cardapio|comida|dieta|compras|lista|em_casa|precos|registrar_compra|repetir_na_lista|mudar_item_compra/;
const ESSENCIAL = [
  ...BASE, "ver_dia", "ver_periodo", "ver_tarefas", "criar_tarefa", "editar_tarefa", "concluir_tarefa", "reabrir_tarefa", "apagar_tarefa", "marcar_passo",
  "criar_compromisso", "editar_compromisso", "apagar_compromisso", "adicionar_compras", "tirar_da_lista", "trocar_lista", "anotar", "ver_anotacoes",
  "editar_anotacao", "apagar_anotacao", "ver_contas", "pagar_conta", "anotar_gasto",
];
const FINANCAS = /conta|gasto|plano$|mudar_plano|renda|entrada|acert|bolso|precos|compra$|registrar_compra|apagar_compra|criar_meta|ver_metas/;
const PESSOAL = /habito|registro$|registrar_progresso|meta|treino|dieta|rotina|escala|remedio|carro|abastec|pausar_dias|plano_pessoal|planos_pessoais|avisos|memoria|lembrar|esquecer|passo|comida|fazer_junto/;
export type Modulo = "casa" | "financas" | "pessoal";
export function moduloDe(nome: string): Modulo {
  if (nome === "mudar_plano" || nome === "ver_plano") return "financas";
  if (BASE.includes(nome) || nome === "trocar_lista") return "casa"; // a base vai em todo conjunto (ver_registro caía em "pessoal" pelo "registro$")
  if (/divida|mes_do_dinheiro/.test(nome)) return "financas";
  if (/projeto|adiar|tempo_da_tarefa|fechar_o_dia/.test(nome)) return "casa";
  if (FINANCAS.test(nome) && !/plano_pessoal|planos_pessoais/.test(nome)) return "financas";
  if (PESSOAL.test(nome)) return "pessoal";
  return "casa";
}
/** Os blocos de um conjunto: "tudo" (padrão, o de sempre), "essencial", ou módulos separados por vírgula (casa, financas, pessoal). */
export function ferramentasDoConjunto(conjunto: string | null | undefined): Ferramenta[] {
  const c = normalizar(conjunto ?? "").replace(/\s/g, "");
  if (!c || c === "tudo") return FERRAMENTAS_MCP;
  if (c === "essencial") return FERRAMENTAS_MCP.filter(f => ESSENCIAL.includes(f.name) || f.name === "ver_capacidades" || f.name === "ver_detalhe");
  if (c === "leve") return FERRAMENTAS_MCP.filter(f => LEVE.includes(f.name));
  const mods = new Set(c.split(",").map(x => (x === "finanças" ? "financas" : x)));
  if (![...mods].some(m => m === "casa" || m === "financas" || m === "pessoal" || m === "cozinha")) return FERRAMENTAS_MCP;
  return FERRAMENTAS_MCP.filter(f => BASE.includes(f.name) || mods.has(moduloDe(f.name)) || (mods.has("cozinha") && COZINHA.test(f.name)));
}
/** O assunto de um bloco na lista curta de ver_capacidades. */
const assuntoDe = (nome: string) => (COZINHA.test(nome) && !/^(adicionar|tirar|trocar)_.*lista|outra_lista/.test(nome) ? "cozinha" : moduloDe(nome));
function verCapacidades(a: Json): Resultado {
  if (typeof a.bloco === "string" && a.bloco.trim()) {
    const f = PORNOME.get(a.bloco.trim());
    if (!f) return texto(`Não existe o bloco "${a.bloco}". Chame ver_capacidades sem nada para ver a lista.`, true) as Resultado;
    const le = ehLeituraMcp(f.name), saida = f.outputSchema ?? (le ? null : SAIDA_DA_MUDANCA);
    return dados(`${f.name}: ${f.description}\nEntrada: ${JSON.stringify(f.inputSchema)}${saida ? `\nSaída: ${JSON.stringify(saida)}` : ""}`, { bloco: f.name, descricao: f.description, entrada: f.inputSchema, saida, so_le: le }) as Resultado;
  }
  const quer = typeof a.assunto === "string" ? a.assunto : null;
  const grupos: Record<string, string[]> = {};
  for (const f of FERRAMENTAS_MCP) {
    const g = assuntoDe(f.name);
    if (quer && g !== quer) continue;
    (grupos[g] ??= []).push(`${f.name} (${f.title})`);
  }
  const linhas = Object.entries(grupos).map(([g, fs]) => `${g}: ${fs.join("; ")}`);
  return dados(`Blocos do Homya${quer ? ` (${quer})` : ""}. Para o formato de um, ver_capacidades com bloco; para rodar um que não está na sua lista, fazer_varios. Toda mudança responde no mesmo formato (saida_das_mudancas: ok, texto, id, registro_id, pode_desfazer e, no erro, codigo).\n${linhas.join("\n")}`, { assuntos: grupos, saida_das_mudancas: SAIDA_DA_MUDANCA }) as Resultado;
}

/* ---------------- achar pelo nome ---------------- */

// deno-lint-ignore no-explicit-any
type Alvo = { tabela: string; coluna: string; rotulo: string; extra?: string; filtro: (q: any, c: Ctx, bloco: string) => any };
const ALVOS: Record<string, Alvo> = {
  tarefa_id: { tabela: "tasks", coluna: "title", rotulo: "tarefa", extra: "due_date", filtro: (q, c, b) => (b === "reabrir_tarefa" ? q.eq("household_id", c.casa).neq("status", "open") : q.eq("household_id", c.casa).eq("status", "open")) },
  compromisso_id: { tabela: "events", coluna: "title", rotulo: "compromisso", extra: "on_day", filtro: (q, c) => q.eq("household_id", c.casa) },
  anotacao_id: { tabela: "notes", coluna: "body", rotulo: "anotação", filtro: (q, c) => q.eq("household_id", c.casa) },
  conta_id: { tabela: "bills", coluna: "title", rotulo: "conta", extra: "due_day", filtro: (q, c) => q.eq("household_id", c.casa).eq("active", true) },
  gasto_id: { tabela: "expenses", coluna: "title", rotulo: "gasto", extra: "day", filtro: (q, c) => q.eq("household_id", c.casa).order("day", { ascending: false }) },
  habito_id: { tabela: "goals", coluna: "title", rotulo: "hábito ou meta", filtro: (q, c) => q.eq("household_id", c.casa).in("status", ["active", "paused"]).neq("kind", "mood") }, // o humor saiu (DEC-M-200)
  filme_id: { tabela: "movies", coluna: "title", rotulo: "filme", filtro: (q, c) => q.eq("household_id", c.casa) },
  receita_id: { tabela: "recipes", coluna: "title", rotulo: "receita", filtro: (q, c) => q.eq("household_id", c.casa) },
  molho_id: { tabela: "recipes", coluna: "title", rotulo: "receita do molho", filtro: (q, c) => q.eq("household_id", c.casa) },
  pet_id: { tabela: "pets", coluna: "name", rotulo: "pet", filtro: (q, c) => q.eq("household_id", c.casa) },
  projeto_id: { tabela: "goals", coluna: "title", rotulo: "projeto", filtro: (q, c) => q.eq("household_id", c.casa).eq("kind", "steps") },
  divida_id: { tabela: "goals", coluna: "title", rotulo: "dívida", filtro: (q, c) => q.eq("household_id", c.casa).eq("kind", "debt").eq("status", "active") },
  item_id: { tabela: "shopping_items", coluna: "title", rotulo: "item da lista", filtro: (q, c) => q.eq("household_id", c.casa).eq("checked", false) },
  recado_id: { tabela: "house_posts", coluna: "body", rotulo: "recado", filtro: (q, c) => q.eq("household_id", c.casa) },
  memoria_id: { tabela: "memory_facts", coluna: "chave", rotulo: "memória", filtro: (q, c) => q.eq("owner_id", c.eu) },
};
/** O texto vira um padrão do ilike sem curingas da pessoa (% e _ contam como letra). */
export const padraoDe = (s: string) => `%${s.replace(/[\\%_]/g, m => "\\" + m)}%`;
export type Candidato = { id: string; nome: string; extra?: string | null };
/** Qual dos achados é o pedido: o de nome igual (sem acento e maiúscula), ou o único achado; senão, a lista para a IA perguntar. */
export function escolherCandidato(pedido: string, achados: Candidato[]): { id: string } | { erro: string } {
  if (!achados.length) return { erro: "nada" };
  const iguais = achados.filter(x => normalizar(x.nome) === normalizar(pedido));
  if (iguais.length === 1) return { id: iguais[0].id };
  if (achados.length === 1) return { id: achados[0].id };
  const opcoes = (iguais.length ? iguais : achados).slice(0, 8);
  return { erro: `Achei ${iguais.length || achados.length} parecidos: ${opcoes.map(x => `"${x.nome.replace(/\s+/g, " ").slice(0, 60)}"${x.extra ? ` (${String(x.extra).slice(0, 10)})` : ""} · id ${x.id}`).join("; ")}. Pergunte qual e mande o id.` };
}
async function resolverNomes(c: Ctx, bloco: string, a: Json): Promise<{ args: Json } | { erro: string }> {
  const out = { ...a };
  for (const [campo, alvo] of Object.entries(ALVOS)) {
    const v = out[campo];
    if (typeof v !== "string" || !v.trim() || lerId(v)) continue;
    const nome = v.trim().slice(0, 80);
    if (nome.length < 2) return { erro: `${campo}: mande o id ou o nome.` };
    const cols = ["id", alvo.coluna, ...(alvo.extra ? [alvo.extra] : [])].join(",");
    const q0 = c.db.from(alvo.tabela).select(cols);
    // ver_detalhe lê também o que já foi feito, pago ou terminado (só a casa conta)
    const q = bloco === "ver_detalhe" && alvo.tabela !== "memory_facts" ? q0.eq("household_id", c.casa) : alvo.filtro(q0, c, bloco);
    const { data, error } = await q.ilike(alvo.coluna, padraoDe(nome)).limit(20);
    if (error) return { erro: `Não deu para achar ${alvo.rotulo} agora.` };
    const r = escolherCandidato(nome, (data ?? []).map((x: Json) => ({ id: String(x.id), nome: String(x[alvo.coluna] ?? ""), extra: alvo.extra ? (x[alvo.extra] as string | null) : null })));
    if ("erro" in r) return { erro: r.erro === "nada" ? `Não achei ${alvo.rotulo} com "${nome}". Veja a lista e mande o id.` : r.erro };
    out[campo] = r.id;
  }
  return { args: out };
}

/* ---------------- aviso de duplicado ---------------- */

const exato = (s: string) => s.trim().replace(/[\\%_]/g, m => "\\" + m);
/** O que já existe igual ao que vai nascer (id e um rótulo), ou null. */
async function jaExiste(c: Ctx, bloco: string, a: Json): Promise<{ id: string; rotulo: string } | null> {
  const t = (k: string) => (typeof a[k] === "string" ? (a[k] as string).trim() : "");
  const dia = (k = "dia") => (typeof a[k] === "string" && a[k] ? (a[k] as string) : c.hoje);
  // deno-lint-ignore no-explicit-any
  const um = async (q: any, rotulo: string) => { const { data } = await q.limit(1); return data?.[0] ? { id: String(data[0].id), rotulo } : null; };
  switch (bloco) {
    case "criar_tarefa":
      return t("titulo") ? um(c.db.from("tasks").select("id").eq("household_id", c.casa).eq("status", "open").ilike("title", exato(t("titulo"))).eq("due_date", dia()), `a tarefa "${t("titulo")}" em ${dia()}`) : null;
    case "criar_compromisso":
      return t("titulo") ? um(c.db.from("events").select("id").eq("household_id", c.casa).ilike("title", exato(t("titulo"))).eq("on_day", dia()), `o compromisso "${t("titulo")}" em ${dia()}`) : null;
    case "criar_conta":
      return t("titulo") ? um(c.db.from("bills").select("id").eq("household_id", c.casa).eq("active", true).ilike("title", exato(t("titulo"))), `a conta "${t("titulo")}"`) : null;
    case "anotar":
      return t("texto") ? um(c.db.from("notes").select("id").eq("household_id", c.casa).eq("created_by", c.eu).eq("body", t("texto")), "essa anotação") : null;
    case "anotar_gasto":
      return t("titulo") && typeof a.valor === "number"
        ? um(c.db.from("expenses").select("id").eq("household_id", c.casa).eq("user_id", c.eu).ilike("title", exato(t("titulo"))).eq("amount", a.valor).eq("day", dia()), `o gasto "${t("titulo")}" de ${a.valor} em ${dia()}`)
        : null;
    case "criar_meta": case "criar_habito":
      return t("titulo") ? um(c.db.from("goals").select("id").eq("household_id", c.casa).eq("created_by", c.eu).in("status", ["active", "paused"]).ilike("title", exato(t("titulo"))), `"${t("titulo")}"`) : null;
  }
  return null;
}

/* ---------------- páginas e filtros ---------------- */

/** A lista da resposta: o 1º campo lista do structuredContent e as linhas "- " do texto, quando batem um a um. */
function partesDaLista(r: Resultado, pedido?: string): { campo: string; itens: unknown[]; cabeca: string[]; linhas: string[]; pe: string[] } | null {
  const s = r.structuredContent as Json | undefined;
  if (!s || typeof s !== "object") return null;
  const campo = pedido ?? Object.keys(s).find(k => Array.isArray(s[k]));
  if (!campo || !Array.isArray(s[campo])) return null;
  const todas = (r.content[0]?.text ?? "").split("\n");
  const primeira = todas.findIndex(l => l.startsWith("- "));
  let ultima = primeira;
  while (ultima + 1 < todas.length && todas[ultima + 1].startsWith("- ")) ultima++;
  const linhas = primeira < 0 ? [] : todas.slice(primeira, ultima + 1);
  const itens = s[campo] as unknown[];
  if (linhas.length !== itens.length) return { campo, itens, cabeca: todas, linhas: [], pe: [] };
  return { campo, itens, cabeca: todas.slice(0, Math.max(primeira, 0)), linhas, pe: primeira < 0 ? [] : todas.slice(ultima + 1) };
}
/** Uma linha curta com os valores simples do item (para a página quando o texto do bloco não serve). */
export const linhaDoItem = (x: unknown) => (x && typeof x === "object"
  ? Object.entries(x as Json).filter(([, v]) => v !== null && v !== "" && ["string", "number", "boolean"].includes(typeof v)).map(([k, v]) => (k === "id" ? `id ${v}` : String(v))).join(" · ")
  : String(x));
function remontar(r: Resultado, p: NonNullable<ReturnType<typeof partesDaLista>>, idx: number[], extra: Json, nota: string): Resultado {
  const s = { ...(r.structuredContent as Json), [p.campo]: idx.map(i => p.itens[i]), ...extra };
  // quando o texto do bloco não tem uma linha por item (ex.: ver_gastos corta em 40), o texto da página sai dos próprios itens
  const corpo = p.linhas.length
    ? [...p.cabeca, ...idx.map(i => p.linhas[i]), ...p.pe].join("\n")
    : [p.cabeca[0] ?? "", ...idx.map(i => `- ${linhaDoItem(p.itens[i])}`)].join("\n");
  return { ...r, content: [{ type: "text", text: corpo + (nota ? `\n${nota}` : "") }], structuredContent: s };
}
/** ver_tarefas: quem faz e prazo, nas abertas (sobre o que o bloco já leu). */
export function filtrarTarefas(r: Resultado, quem: unknown, prazoAte: unknown): Resultado {
  const p = partesDaLista(r, "tarefas");
  if (!p || (quem === undefined && prazoAte === undefined)) return r;
  const q = typeof quem === "string" && quem.trim() ? normalizar(quem) : null;
  const ate = typeof prazoAte === "string" && /^\d{4}-\d{2}-\d{2}$/.test(prazoAte) ? prazoAte : null;
  const idx = p.itens.map((x, i) => [x as Json, i] as const).filter(([x]) => {
    const resp = normalizar(String(x.responsavel ?? ""));
    if (q && !(q === "eu" ? resp === "voce" : resp.includes(q))) return false;
    return !(ate && String(x.dia ?? "") > ate);
  }).map(([, i]) => i);
  return remontar(r, p, idx, {}, `(${idx.length} com o filtro)`);
}
export function paginar(r: Resultado, pagina: unknown, porPagina: unknown, campo?: string): Resultado {
  if (r.isError) return r;
  const p = partesDaLista(r, campo);
  if (!p) return r;
  const por = Number.isInteger(porPagina) && (porPagina as number) >= 1 && (porPagina as number) <= 100 ? (porPagina as number) : POR_PAGINA_PADRAO;
  const total = p.itens.length, paginas = Math.max(1, Math.ceil(total / por));
  const pg = Math.min(Number.isInteger(pagina) && (pagina as number) >= 1 ? (pagina as number) : 1, paginas);
  if (paginas === 1 && pg === 1) return { ...r, structuredContent: { ...(r.structuredContent as Json), pagina: 1, paginas: 1, total } };
  const idx = Array.from({ length: Math.min(por, total - (pg - 1) * por) }, (_, i) => (pg - 1) * por + i);
  return remontar(r, p, idx, { pagina: pg, paginas, total }, `Página ${pg} de ${paginas} (${total} no total)${pg < paginas ? `: mande pagina=${pg + 1} para ver mais.` : "."}`);
}

/* ---------------- confirmação em massa ---------------- */

const janela = (agora = Date.now()) => Math.floor(agora / (15 * 60 * 1000));
/** O código que a prévia mostra: muda se a lista mudar e vale por 15 a 30 minutos. Não é senha: só prova que a pessoa viu esta lista. */
export async function codigoDe(c: Pick<Ctx, "eu" | "casa">, o_que: unknown, j = janela()): Promise<string> {
  const b = new TextEncoder().encode(`${c.eu}|${c.casa}|${j}|${JSON.stringify(o_que)}`);
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", b));
  return Array.from(h.slice(0, 3)).map(x => x.toString(16).padStart(2, "0")).join("").toUpperCase();
}
export async function codigoConfere(c: Pick<Ctx, "eu" | "casa">, o_que: unknown, codigo: unknown): Promise<boolean> {
  if (typeof codigo !== "string" || !codigo.trim()) return false;
  const k = codigo.trim().toUpperCase(), j = janela();
  return k === (await codigoDe(c, o_que, j)) || k === (await codigoDe(c, o_que, j - 1));
}
const resumoDaAcao = (f: string, a: Json) => {
  const chaves = Object.entries(a).filter(([k]) => k !== "confirmado" && k !== "casa").slice(0, 4)
    .map(([k, v]) => `${k}: ${typeof v === "string" ? v.slice(0, 40) : Array.isArray(v) ? `${v.length} itens` : JSON.stringify(v)?.slice(0, 40)}`);
  return `${f}(${chaves.join(", ")})`;
};

/* ---------------- o executor do conector ---------------- */

/** Executa um bloco do conector com a camada comum. `topo`: chamada direta da IA (fazer_varios chama com false). */
export type Volta = { bloco: string; args: Json } | null;
type AntesDeMudar = (c: Ctx, nome: string, a: Json) => Promise<(() => Promise<Volta>) | Volta>;
let antesDeMudar: AntesDeMudar | null = null;
/** O index.ts passa aqui o mesmo "caminho de volta" do Desfazer do chat (antesDeAplicar). */
export function usarDesfazer(f: AntesDeMudar) { antesDeMudar = f; }

/** O motivo do erro, num código fixo (para a IA e para clientes que leem o structuredContent). */
export function codigoDoErro(t: string): string {
  if (/parecid/i.test(t)) return "varios_parecidos";
  if (/confirm/i.test(t)) return "confirme";
  if (/aceite/i.test(t)) return "precisa_aceite";
  if (/\bPlus\b/.test(t)) return "so_no_plus";
  if (/n[ãa]o (achei|encontr)|n[ãa]o existe|nada para desfazer/i.test(t)) return "nao_achei";
  if (/recusou|n[ãa]o deu|falhou|ainda n[ãa]o est/i.test(t)) return "recusado";
  return "invalido";
}
const UUID_NO_TEXTO = /\bid ([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/i;
export const idDoTexto = (r: Resultado) => { const m = (r.content[0]?.text ?? "").match(UUID_NO_TEXTO); return m ? m[1].toLowerCase() : null; };
const primeiroId = (a: Json) => Object.entries(a).find(([k, v]) => k.endsWith("_id") && typeof v === "string")?.[1];
/** Toda mudança devolve o mesmo formato: ok, texto, id, registro e se dá para desfazer (e o código do erro). */
export function comSaida(r: Resultado, extra: { id?: string | null; registro_id?: string | null; pode_desfazer?: boolean }): Resultado {
  const t = r.content[0]?.text ?? "";
  const antes = (r.structuredContent && typeof r.structuredContent === "object" && !Array.isArray(r.structuredContent)) ? r.structuredContent as Json : {};
  if (r.isError) return { ...r, structuredContent: { ok: false, texto: t, codigo: codigoDoErro(t), ...antes } };
  return { ...r, structuredContent: { ok: true, texto: t, id: extra.id ?? null, registro_id: extra.registro_id ?? null, pode_desfazer: !!extra.pode_desfazer, ...antes } };
}

export const CHAVE_OK = /^[A-Za-z0-9._:-]{8,80}$/;
/** Executa um bloco do conector com a camada comum. `topo`: chamada direta da IA (fazer_varios chama com false). */
export async function executar(c: Ctx, nome: string, args: Json, topo = true): Promise<Resultado> {
  const r = await executarComChave(c, nome, args, topo);
  // erro de um bloco que muda: o motivo num código fixo também quando parou antes do bloco (nome, duplicado, chave)
  return r.isError && !ehLeituraMcp(nome) && !r.structuredContent ? comSaida(r, {}) : r;
}
async function executarComChave(c: Ctx, nome: string, args: Json, topo: boolean): Promise<Resultado> {
  const { chave_pedido, ...sem } = args;
  if (chave_pedido === undefined || !topo || ehLeituraMcp(nome)) return await executarSemChave(c, nome, sem, topo);
  if (typeof chave_pedido !== "string" || !CHAVE_OK.test(chave_pedido)) return texto("chave_pedido: de 8 a 80 letras, números, ponto, traço, dois-pontos ou sublinhado.", true) as Resultado;
  const { error } = await c.db.from("h2_pedidos").insert({ chave: chave_pedido, bloco: NOMES_MCP.has(nome) ? nome : "desconhecido" });
  if (error && error.code === "23505") {
    const { data } = await c.db.from("h2_pedidos").select("resposta").eq("owner_id", c.eu).eq("chave", chave_pedido).maybeSingle();
    const r = data?.resposta as Resultado | null | undefined;
    if (!r) return texto("Esse pedido já está sendo feito (mesma chave_pedido). Espere um pouco e confira antes de tentar de novo.", true) as Resultado;
    return { ...r, content: [{ type: "text", text: `(Já feito antes, mesma chave_pedido: nada foi repetido.) ${r.content?.[0]?.text ?? ""}` }] };
  }
  // sem a v223 (ou outro erro na tabela), segue sem a chave: o aviso de duplicado ainda protege
  const r = await executarSemChave(c, nome, sem, topo);
  if (!error) {
    // errou, ou só devolveu a prévia (falta o sim com o código): a chave fica livre para o pedido de verdade
    const previa = (r.structuredContent as { previa?: unknown } | undefined)?.previa === true;
    if (r.isError || previa) await c.db.from("h2_pedidos").delete().eq("owner_id", c.eu).eq("chave", chave_pedido);
    else await c.db.from("h2_pedidos").update({ resposta: { content: [{ type: "text", text: (r.content[0]?.text ?? "").slice(0, 4000) }], isError: false } }).eq("owner_id", c.eu).eq("chave", chave_pedido);
  }
  return r;
}

async function executarSemChave(c: Ctx, nome: string, args: Json, topo: boolean): Promise<Resultado> {
  const { pagina, por_pagina, repetir, quem, prazo_ate, ...resto } = args;
  let a: Json = resto;
  if (nome === "fazer_varios") return topo ? await fazerVarios(c, a) : texto("fazer_varios não entra dentro de outro fazer_varios.", true) as Resultado;
  if (nome === "trocar_lista") return await trocarLista(c, a);
  if (nome === "ver_registro") return paginar(await verRegistro(c, a), pagina, por_pagina, "registro");
  if (nome === "desfazer") return await desfazer(c, a);
  if (nome === "ver_capacidades") return verCapacidades(a);
  if (FORA_DO_HOMYA.has(nome)) return texto(SAIU_DO_HOMYA.has(nome) ? SAIU : NO_NIVO, true) as Resultado;
  a = soDaCasa(nome, a);
  if (!NOMES_MCP.has(nome)) return texto("Bloco desconhecido.", true) as Resultado;
  const achado = await resolverNomes(c, nome, a);
  if ("erro" in achado) return texto(achado.erro, true) as Resultado;
  a = achado.args;
  if (DUPLICAVEIS.includes(nome) && repetir !== true) {
    const ja = await jaExiste(c, nome, a);
    if (ja) return dados(`Já existe ${ja.rotulo} (id ${ja.id}): não criei de novo. Se a pessoa quer outro igual, mande repetir=true.`, { duplicado: true, id: ja.id }) as Resultado;
  }
  // o caminho de volta, montado antes de mudar (o mesmo do chat); guardado na linha do registro que o bloco gravou
  const muda = !ehLeituraMcp(nome) && antesDeMudar !== null;
  let volta: Awaited<ReturnType<AntesDeMudar>> = null;
  if (muda) { try { volta = await antesDeMudar!(c, nome, a); } catch { volta = null; } }
  const antes = c.registros?.length ?? 0;
  c.volta = undefined; c.alvo = undefined;
  let r = ((await chamarMais(c, nome, a)) ?? (await chamarPessoal(c, nome, a)) ?? (await chamarCasa(c, nome, a)) ?? (NOMES.has(nome) ? await chamar(c, nome, a) : texto("Bloco desconhecido.", true))) as Resultado;
  const linha = c.registros && c.registros.length > antes ? c.registros[c.registros.length - 1] : null;
  // os blocos dos módulos deixam o caminho de volta pronto (c.volta), já com o que existia antes
  if (!volta && c.volta && !ehLeituraMcp(nome)) volta = c.volta;
  // o resto do que nasce (criar, anotar, adicionar, salvar sem id): o Desfazer apaga o que nasceu, se é de uma tabela que dá para voltar
  const alvo = (c as Ctx).alvo as { t: string; id: string } | undefined;
  if (!volta && !ehLeituraMcp(nome) && alvo && /^(criar|anotar|adicionar|escrever|salvar|registrar|abastecer)_/.test(nome) && !Object.keys(a).some(k => k.endsWith("_id")) && CRIADOS_QUE_VOLTAM.has(alvo.t))
    volta = { bloco: "restaurar_linhas", args: { passos: [{ op: "del", t: alvo.t, id: alvo.id }] } };
  c.alvo = undefined;
  c.volta = undefined;
  let desfaz = false;
  if (!ehLeituraMcp(nome) && !r.isError && linha && volta) {
    try {
      const v = typeof volta === "function" ? await volta() : volta;
      // a casa vai junto: o desfazer só roda na mesma casa (com duas casas, nunca volta o plano da A na B)
      if (v) { const { error } = await c.db.from("h2_registro").update({ desfazer: { ...v, casa: c.casa } }).eq("id", linha).eq("owner_id", c.eu); desfaz = !error; }
    } catch { /* sem a v223, a mudança vale sem o Desfazer */ }
  }
  if (!ehLeituraMcp(nome)) r = comSaida(r, { id: c.criado ?? idDoTexto(r) ?? lerId(primeiroId(a)), registro_id: linha, pode_desfazer: desfaz });
  if (nome === "ver_tarefas") r = filtrarTarefas(r, quem, prazo_ate);
  if (PAGINAVEIS.includes(nome)) r = paginar(r, pagina, por_pagina, CAMPO_DA_PAGINA[nome]);
  return r;
}

async function fazerVarios(c: Ctx, a: Json): Promise<Resultado> {
  const acoes = Array.isArray(a.acoes) ? a.acoes as Json[] : [];
  if (!acoes.length || acoes.length > MAX_ACOES) return texto(`Mande de 1 a ${MAX_ACOES} ações.`, true) as Resultado;
  const lidas: { f: string; args: Json }[] = [];
  for (const [i, x] of acoes.entries()) {
    const f = typeof x?.ferramenta === "string" ? x.ferramenta : "";
    if (!NOMES_MCP.has(f) || f === "fazer_varios" || f === "ver_casas") return texto(`Ação ${i + 1}: ferramenta "${f}" não existe ou não entra aqui.`, true) as Resultado;
    const args = x.argumentos && typeof x.argumentos === "object" && !Array.isArray(x.argumentos) ? { ...(x.argumentos as Json) } : {};
    delete args.casa; // a casa é a da chamada toda
    lidas.push({ f, args });
  }
  if (a.simular === true) return await simular(c, lidas);
  const fortes = lidas.filter(x => ehMudancaForte(x.f));
  const emMassa = fortes.length >= LIMITE_EM_MASSA;
  if (emMassa) {
    const o_que = lidas.map(x => [x.f, x.args]);
    if (!(await codigoConfere(c, o_que, a.codigo_confirmacao))) {
      const codigo = await codigoDe(c, o_que);
      const lista = lidas.map((x, i) => `${i + 1}. ${resumoDaAcao(x.f, x.args)}`).join("\n");
      return dados(
        `Prévia (nada foi feito ainda): ${lidas.length} ações, ${fortes.length} mudam ou apagam o que existe.\n${lista}\n` +
          `Mostre à pessoa. Com o sim, chame de novo com as MESMAS ações e codigo_confirmacao="${codigo}".`,
        { previa: true, codigo, resultados: [] },
      ) as Resultado;
    }
  }
  const resultados: { ferramenta: string; ok: boolean; texto: string }[] = [];
  for (const x of lidas) {
    // com o código, a lista inteira foi confirmada pela pessoa; sem ele, cada ação traz o próprio confirmado
    const args = emMassa ? { ...x.args, confirmado: true } : x.args;
    let r: Resultado;
    try { c.criado = undefined; r = await executar(c, x.f, args, false); } catch { r = texto("Algo falhou nesta ação.", true) as Resultado; }
    resultados.push({ ferramenta: x.f, ok: !r.isError, texto: (r.content[0]?.text ?? "").slice(0, 400) });
    if (r.isError && a.parar_no_erro === true) break;
  }
  const feitas = resultados.filter(r => r.ok).length;
  return {
    content: [{ type: "text", text: `${feitas} de ${lidas.length} feitas${resultados.length < lidas.length ? ` (parei no erro; ${lidas.length - resultados.length} não rodaram)` : ""}.\n${resultados.map((r, i) => `${i + 1}. ${r.ok ? "ok" : "ERRO"} ${r.ferramenta}: ${r.texto.replace(/\s+/g, " ")}`).join("\n")}` }],
    structuredContent: { previa: false, codigo: null, resultados },
    isError: feitas === 0,
  };
}

/** O que fazer_varios faria, sem gravar: os nomes viram ids (ou a pergunta de qual), e o que já existe igual é avisado. */
async function simular(c: Ctx, lidas: { f: string; args: Json }[]): Promise<Resultado> {
  const resultados: { ferramenta: string; ok: boolean; texto: string }[] = [];
  for (const x of lidas) {
    if (ehLeituraMcp(x.f)) { resultados.push({ ferramenta: x.f, ok: true, texto: "só lê (nada muda)" }); continue; }
    const r = await resolverNomes(c, x.f, x.args);
    if ("erro" in r) { resultados.push({ ferramenta: x.f, ok: false, texto: r.erro }); continue; }
    const ja = DUPLICAVEIS.includes(x.f) && x.args.repetir !== true ? await jaExiste(c, x.f, r.args) : null;
    resultados.push({ ferramenta: x.f, ok: !ja, texto: ja ? `já existe ${ja.rotulo} (id ${ja.id}): não criaria de novo` : `faria ${resumoDaAcao(x.f, r.args)}` });
  }
  const fortes = lidas.filter(x => ehMudancaForte(x.f)).length;
  return {
    content: [{ type: "text", text: `Simulação (nada foi gravado): ${lidas.length} ações${fortes >= LIMITE_EM_MASSA ? `; de verdade, ${fortes} mudam ou apagam e vão pedir o código da prévia` : ""}.\n${resultados.map((r, i) => `${i + 1}. ${r.ok ? "ok" : "ATENÇÃO"} ${r.ferramenta}: ${r.texto}`).join("\n")}` }],
    structuredContent: { previa: false, simulado: true, codigo: null, resultados }, isError: false,
  };
}

/* ---------------- trocar_lista ---------------- */

type ItemLido = { id: string; nome: string; quantidade: string | null };
/** O que sai e o que entra para a lista ficar igual à nova (o que já está e continua fica como está, com o "quem pôs"). */
export function planoDaTroca(atuais: ItemLido[], novos: { nome: string; quantidade: string | null }[]) {
  const quer = new Map<string, { nome: string; quantidade: string | null }>();
  for (const n of novos) if (!quer.has(normalizar(n.nome))) quer.set(normalizar(n.nome), n);
  const sai = atuais.filter(x => !quer.has(normalizar(x.nome)));
  const ficam = new Set(atuais.map(x => normalizar(x.nome)));
  const entra = [...quer.entries()].filter(([k]) => !ficam.has(k)).map(([, v]) => v);
  const muda = atuais.filter(x => quer.has(normalizar(x.nome)) && (quer.get(normalizar(x.nome))!.quantidade ?? null) !== null && quer.get(normalizar(x.nome))!.quantidade !== x.quantidade)
    .map(x => ({ id: x.id, quantidade: quer.get(normalizar(x.nome))!.quantidade }));
  return { sai, entra, muda };
}
export function lerItensNovos(v: unknown): { nome: string; quantidade: string | null }[] | { erro: string } {
  if (!Array.isArray(v)) return { erro: "itens: a lista nova, cada um com nome (e quantidade opcional)." };
  if (v.length > 60) return { erro: "No máximo 60 itens." };
  const out: { nome: string; quantidade: string | null }[] = [];
  for (const x of v) {
    const n = typeof (x as Json)?.nome === "string" ? ((x as Json).nome as string).trim() : "";
    if (!n || n.length > 80) return { erro: "Cada item precisa de um nome de até 80 letras." };
    const q = typeof (x as Json).quantidade === "string" && ((x as Json).quantidade as string).trim() ? ((x as Json).quantidade as string).trim().slice(0, 20) : null;
    out.push({ nome: n, quantidade: q });
  }
  return out;
}

/** `cartao`: veio do cartão aprovado na Mya (a aprovação é a confirmação da troca inteira, sem o código da prévia). */
async function trocarLista(c: Ctx, a: Json, cartao = false): Promise<Resultado> {
  const acao = a.acao;
  if (acao !== "limpar" && acao !== "limpar_comprados" && acao !== "substituir") return texto("acao: limpar, limpar_comprados ou substituir.", true) as Resultado;
  const pedida = typeof a.lista === "string" ? a.lista.trim().slice(0, 40) : "";
  const mercado = !pedida || normalizar(pedida) === "mercado" || normalizar(pedida) === "compras";
  let atuais: ItemLido[] = [], nomeLista = "mercado", privada = true;
  if (mercado) {
    const { data, error } = await c.db.from("shopping_items").select("id,title,quantity").eq("household_id", c.casa).eq("checked", acao === "limpar_comprados").limit(1000);
    if (error) return texto("Não deu para ler a lista agora.", true) as Resultado;
    atuais = (data ?? []).map((x: Json) => ({ id: String(x.id), nome: String(x.title), quantidade: (x.quantity as string | null) ?? null }));
  } else {
    const { data: todas, error } = await c.db.from("shop_others").select("id,title,list,done,private").eq("household_id", c.casa).limit(2000);
    if (error) return texto("Não deu para ler as listas agora.", true) as Resultado;
    const achada = (todas ?? []).find((x: Json) => normalizar(String(x.list)) === normalizar(pedida));
    if (!achada && acao !== "substituir") return texto(`Não achei a lista "${pedida}". Veja ver_outras_listas.`, true) as Resultado;
    nomeLista = achada ? String(achada.list) : pedida;
    privada = achada ? !!achada.private : true;
    atuais = (todas ?? []).filter((x: Json) => x.list === nomeLista && !!x.done === (acao === "limpar_comprados"))
      .map((x: Json) => ({ id: String(x.id), nome: String(x.title), quantidade: null }));
  }
  let plano: ReturnType<typeof planoDaTroca>;
  if (acao === "substituir") {
    const novos = lerItensNovos(a.itens);
    if ("erro" in novos) return texto(novos.erro, true) as Resultado;
    plano = planoDaTroca(atuais, novos);
  } else plano = { sai: atuais, entra: [], muda: [] };
  if (!plano.sai.length && !plano.entra.length && !plano.muda.length) return texto(`A lista "${nomeLista}" já está assim: nada mudou.`) as Resultado;
  const o_que = [nomeLista, acao, plano.sai.map(x => x.id).sort(), plano.entra.map(x => x.nome)];
  if (plano.sai.length >= LIMITE_EM_MASSA && !cartao && !(await codigoConfere(c, o_que, a.codigo_confirmacao))) {
    const codigo = await codigoDe(c, o_que);
    return dados(
      `Prévia (nada foi feito ainda) da lista "${nomeLista}": saem ${plano.sai.length} (${plano.sai.slice(0, 30).map(x => x.nome).join(", ")}${plano.sai.length > 30 ? "…" : ""})` +
        (plano.entra.length ? `; entram ${plano.entra.length} (${plano.entra.map(x => x.nome).join(", ")})` : "") +
        `. Mostre à pessoa e, com o sim, chame de novo igual com codigo_confirmacao="${codigo}".`,
      { previa: true, codigo, sai: plano.sai.map(x => x.nome), entra: plano.entra.map(x => x.nome) },
    ) as Resultado;
  }
  // com a v223, numa transação só (ou muda tudo, ou nada); sem ela, o jeito antigo abaixo
  const t = await c.db.rpc("h2_trocar_lista", {
    p_casa: c.casa, p_lista: mercado ? "mercado" : nomeLista, p_sai: plano.sai.map(x => x.id),
    p_entra: plano.entra.map(x => ({ nome: x.nome, quantidade: x.quantidade })), p_muda: plano.muda, p_privada: privada,
  });
  if (!t.error) {
    const feito = (t.data ?? {}) as { postos?: number; tirados?: number };
    return await fimDaTroca(c, mercado, nomeLista, acao, feito.tirados ?? 0, plano);
  }
  if (t.error.code !== "PGRST202" && !/h2_trocar_lista/.test(t.error.message ?? "")) return texto("O Homya recusou a troca: nada mudou.", true) as Resultado;
  // primeiro entra o novo, depois sai o velho: se algo falhar no meio, nada some sem o novo estar lá
  if (plano.entra.length) {
    const { error } = mercado
      ? await c.db.from("shopping_items").insert(plano.entra.map(x => linhaCompra({ nome: x.nome.slice(0, 60), quantidade: x.quantidade }, c.casa, c.eu)))
      : await c.db.from("shop_others").insert(plano.entra.map(x => linhaOutro(x.nome, nomeLista, privada, c.casa, c.eu)));
    if (error) return texto("O Homya recusou os itens novos: nada foi tirado.", true) as Resultado;
  }
  for (const m of plano.muda) await c.db.from("shopping_items").update({ quantity: m.quantidade, updated_at: new Date().toISOString() }).eq("id", m.id);
  let tirados = 0;
  if (plano.sai.length) {
    const { data, error } = await c.db.from(mercado ? "shopping_items" : "shop_others").delete().in("id", plano.sai.map(x => x.id)).select("id");
    if (error) return texto(`Pus os novos, mas o Homya recusou tirar os antigos (${plano.sai.length}). Tente de novo.`, true) as Resultado;
    tirados = data?.length ?? 0;
  }
  return await fimDaTroca(c, mercado, nomeLista, acao, tirados, plano);
}
async function fimDaTroca(c: Ctx, mercado: boolean, nomeLista: string, acao: string, tirados: number, plano: ReturnType<typeof planoDaTroca>): Promise<Resultado> {
  const resumo = `Lista "${nomeLista}" (${acao}): saíram ${tirados}, entraram ${plano.entra.length}${plano.muda.length ? `, ${plano.muda.length} com quantidade nova` : ""}`;
  await registrar(c, "trocar_lista", resumo, mercado ? "shopping_items" : undefined);
  return texto(resumo + (tirados < plano.sai.length ? ` (${plano.sai.length - tirados} não puderam sair: são de outra pessoa).` : ".")) as Resultado;
}

/* ---------------- ver_registro ---------------- */

async function verRegistro(c: Ctx, a: Json): Promise<Resultado> {
  const ler = (cols: string) => {
    let q = c.db.from("h2_registro").select(cols).eq("owner_id", c.eu).order("created_at", { ascending: false }).limit(500);
    if (typeof a.bloco === "string" && /^[a-z_]{2,40}$/.test(a.bloco)) q = q.eq("bloco", a.bloco);
    return q;
  };
  let { data, error } = await ler("id,bloco,resumo,cliente,created_at,desfazer,desfeito_em");
  if (error) ({ data, error } = await ler("id,bloco,resumo,cliente,created_at")); // antes da v223
  if (error) return texto("Não deu para ler o registro agora.", true) as Resultado;
  const quem = (cl: string) => (cl === "homya-chat" ? "Mya no app" : cl === "homya-whatsapp" ? "Mya no WhatsApp" : "IA conectada");
  const lista = ((data ?? []) as unknown as Json[]).map(x => ({
    id: x.id ? String(x.id) : null, quando: String(x.created_at), bloco: String(x.bloco), resumo: String(x.resumo), quem: quem(String(x.cliente)),
    pode_desfazer: !!x.desfazer && !x.desfeito_em,
  }));
  return dados(
    lista.length
      ? `O que as IAs fizeram (${lista.length}):\n${lista.map(x => `- ${x.quando.slice(0, 16).replace("T", " ")} ${x.quem}: ${x.resumo}${x.pode_desfazer ? ` (dá para desfazer: registro_id ${x.id})` : ""}`).join("\n")}`
      : "Nenhuma ação de IA registrada.",
    { registro: lista },
  ) as Resultado;
}

/** O que um bloco cria e o Desfazer genérico pode apagar (as mesmas tabelas de restaurar_linhas). */
const CRIADOS_QUE_VOLTAM = new Set(["goal_entries", "goals", "tasks", "recipes"]);
/* ---------------- desfazer ---------------- */

/** Só volta com um bloco do conector (ou a rotina inteira do Desfazer do chat), sempre com o login da pessoa. */
export const voltaValida = (v: unknown): v is { bloco: string; args: Json } => {
  const x = v as { bloco?: unknown; args?: unknown } | null;
  return !!x && typeof x.bloco === "string" && (NOMES.has(x.bloco) || NOMES_MCP.has(x.bloco) || x.bloco === "restaurar_rotina" || x.bloco === "restaurar_linhas") &&
    x.bloco !== "fazer_varios" && x.bloco !== "desfazer" && typeof x.args === "object" && x.args !== null && !Array.isArray(x.args);
};
async function desfazer(c: Ctx, a: Json): Promise<Resultado> {
  if (a.confirmado !== true) return texto("Confirme com a pessoa antes e mande confirmado=true.", true) as Resultado;
  let q = c.db.from("h2_registro").select("id,resumo,desfazer,desfeito_em,created_at").eq("owner_id", c.eu);
  const id = lerId(a.registro_id);
  if (a.registro_id !== undefined && !id) return texto("registro_id: o id que ver_registro mostra.", true) as Resultado;
  q = id ? q.eq("id", id) : q.not("desfazer", "is", null).is("desfeito_em", null).order("created_at", { ascending: false });
  const { data, error } = await q.limit(1);
  if (error) return texto("O Desfazer pelo conector ainda não está ligado no banco.", true) as Resultado;
  const linha = (data as Json[] | null)?.[0];
  if (!linha) return texto("Não achei nada para desfazer.", true) as Resultado;
  if (linha.desfeito_em) return texto(`"${linha.resumo}" já foi desfeito.`, true) as Resultado;
  if (!voltaValida(linha.desfazer)) return texto(`"${linha.resumo}" não tem como desfazer por aqui.`, true) as Resultado;
  const v = linha.desfazer as { bloco: string; args: Json; casa?: unknown };
  if (v.casa !== c.casa) {
    const nome = c.casas.find(x => x.id === v.casa)?.name;
    return texto(nome ? `"${linha.resumo}" foi na casa "${nome}": peça o desfazer com casa="${nome}".` : `"${linha.resumo}" não foi nesta casa: não dá para desfazer daqui.`, true) as Resultado;
  }
  // marca antes de voltar: duas chamadas juntas não desfazem duas vezes
  const { data: marcada } = await c.db.from("h2_registro").update({ desfeito_em: new Date().toISOString() }).eq("id", linha.id).eq("owner_id", c.eu).is("desfeito_em", null).select("id");
  if (!marcada?.length) return texto(`"${linha.resumo}" já foi desfeito.`, true) as Resultado;
  c.criado = undefined;
  const r = (v.bloco === "restaurar_linhas" ? await restaurarLinhas(c, v.args) : v.bloco === "restaurar_rotina" ? await chamar(c, v.bloco, { ...v.args, confirmado: true }) : await executarSemChave(c, v.bloco, { ...v.args, confirmado: true }, false)) as Resultado;
  if (r.isError) await c.db.from("h2_registro").update({ desfeito_em: null }).eq("id", linha.id).eq("owner_id", c.eu);
  return r.isError ? r : texto(`Desfeito: "${linha.resumo}". ${r.content[0]?.text ?? ""}`) as Resultado;
}

/* ---------------- a Mya com os blocos do conector (Gus 13/12/2026: "Ligar os 18 blocos na Mya") ----------------
   O chat da Mya só via os blocos de blocos.ts. Agora vê também os dos módulos (avisos, planos pessoais, passos, quem está em casa, bolsos,
   combinados, votação, cômodos, resumo) e trocar_lista e ver_registro. Ficam fora: fazer_varios e desfazer (o cartão da Mya já junta
   várias mudanças e tem o próprio Desfazer) e o criar_habito daqui (a Mya tem o dela, que o app aplica). */
export const FORA_DA_MYA = new Set(["fazer_varios", "desfazer", "criar_habito", "ver_capacidades"]);
export const BLOCOS_DO_CONECTOR_NA_MYA: Ferramenta[] = [...FERRAMENTAS_PESSOAL, ...FERRAMENTAS_CASA, ...FERRAMENTAS_MAIS, ...FERRAMENTAS_NUCLEO].filter(f => !FORA_DA_MYA.has(f.name) && !FORA_DO_HOMYA.has(f.name));
/** Lê ou aplica um bloco no chat da Mya: o dos módulos, trocar_lista, ver_registro ou o de blocos.ts (sem a camada do conector). */
export async function chamarNaMya(c: Ctx, nome: string, a: Json): Promise<Resultado> {
  if (FORA_DA_MYA.has(nome)) return texto("Bloco desconhecido.", true) as Resultado;
  if (FORA_DO_HOMYA.has(nome)) return texto(SAIU_DO_HOMYA.has(nome) ? SAIU : NO_NIVO, true) as Resultado;
  a = soDaCasa(nome, a);
  // só o cartão aprovado chega aqui com confirmado (a IA do chat só propõe o que muda): ele vale como o sim da prévia em massa
  if (nome === "trocar_lista") return await trocarLista(c, a, a.confirmado === true);
  if (nome === "ver_registro") return await verRegistro(c, a);
  if (nome === "ver_capacidades") return verCapacidades(a);
  if (nome === "restaurar_linhas") return await restaurarLinhas(c, a); // só o Desfazer do cartão (o app manda o caminho que recebeu)
  return ((await chamarMais(c, nome, a)) ?? (await chamarPessoal(c, nome, a)) ?? (await chamarCasa(c, nome, a)) ?? (await chamar(c, nome, a))) as Resultado;
}

