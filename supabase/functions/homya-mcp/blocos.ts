// Homya 2 — os blocos que a IA da pessoa pode usar (como peças de Scratch): cada um é uma ferramenta MCP com entrada tipada.
// Este arquivo é puro (sem Deno, sem rede): valida a entrada, monta a linha que vai para o banco e o texto da resposta.
// Quem grava é o index.ts, com o token da própria pessoa: o RLS de sempre decide o que ela pode ver e mudar.
// Regras: a IA nunca recebe e-mail nem ids de outras pessoas; "só minha" (private) é o padrão do que a IA cria;
// nada de dinheiro é gravado aqui (contas só são lidas); cada bloco devolve um resumo curto que vai para o registro (h2_registro).

export type Json = Record<string, unknown>;
export type Ferramenta = { name: string; title: string; description: string; inputSchema: Json; outputSchema?: Json; annotations: Json };
export type Erro = { erro: string };

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const texto = (v: unknown, max: number): string | null => (typeof v === 'string' && v.trim() && v.trim().length <= max ? v.trim() : null);
const opcional = <T>(v: unknown, ok: (x: unknown) => x is T): T | undefined | Erro => (v === undefined || v === null ? undefined : ok(v) ? v : { erro: 'inválido' });
const ehDia = (x: unknown): x is string => typeof x === 'string' && DIA.test(x) && !Number.isNaN(Date.parse(x + 'T12:00:00Z'));
const ehHora = (x: unknown): x is string => typeof x === 'string' && HORA.test(x);
const ehErro = (x: unknown): x is Erro => typeof x === 'object' && x !== null && 'erro' in x;

export const FERRAMENTAS: Ferramenta[] = [
  {
    name: 'ver_dia',
    title: 'Ver o dia',
    description:
      'Mostra o dia da pessoa no Homya: tarefas abertas até a data (as atrasadas também), compromissos e a lista de compras. Use antes de planejar ou mudar algo.',
    inputSchema: { type: 'object', properties: { dia: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' } }, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'criar_tarefa',
    title: 'Criar tarefa',
    description: 'Cria uma tarefa no Homya. Por padrão só a pessoa vê (só minha); com so_minha=false a casa toda vê.',
    inputSchema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', maxLength: 80 },
        dia: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' },
        hora: { type: 'string', description: 'HH:MM, opcional' },
        repetir_a_cada_dias: { type: 'integer', minimum: 1, maximum: 90 },
        so_minha: { type: 'boolean', default: true },
      },
      required: ['titulo'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'concluir_tarefa',
    title: 'Concluir tarefa',
    description: 'Marca uma tarefa como feita hoje (dá os pontos e, se repete, cria a próxima). Pegue o id em ver_dia.',
    inputSchema: { type: 'object', properties: { tarefa_id: { type: 'string' } }, required: ['tarefa_id'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'criar_compromisso',
    title: 'Criar compromisso',
    description: 'Põe um compromisso na agenda do Homya (consulta, reunião, aniversário). Por padrão só a pessoa vê.',
    inputSchema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', maxLength: 80 },
        dia: { type: 'string', description: 'AAAA-MM-DD' },
        hora: { type: 'string', description: 'HH:MM, opcional' },
        hora_fim: { type: 'string', description: 'HH:MM, opcional' },
        local: { type: 'string', maxLength: 120 },
        so_minha: { type: 'boolean', default: true },
      },
      required: ['titulo', 'dia'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'adicionar_compras',
    title: 'Adicionar à lista de compras',
    description: 'Acrescenta itens à lista de compras da casa (a casa toda vê). Até 20 itens por vez; não repete o que já está na lista.',
    inputSchema: {
      type: 'object',
      properties: {
        itens: {
          type: 'array',
          minItems: 1,
          maxItems: 20,
          items: { type: 'object', properties: { nome: { type: 'string', maxLength: 60 }, quantidade: { type: 'string', maxLength: 20 } }, required: ['nome'], additionalProperties: false },
        },
      },
      required: ['itens'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'anotar',
    title: 'Anotar',
    description: 'Guarda uma anotação pessoal no Homya (só a pessoa vê). Bom para ideias, listas soltas e lembretes sem data.',
    inputSchema: { type: 'object', properties: { texto: { type: 'string', maxLength: 2000 } }, required: ['texto'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'ver_contas',
    title: 'Ver contas do mês',
    description: 'Lista as contas da casa no mês, com vencimento, valor e se já foram pagas. Só leitura.',
    inputSchema: { type: 'object', properties: { mes: { type: 'string', description: 'AAAA-MM; vazio = mês atual' } }, additionalProperties: false },
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
];

/* ---------- rodada 2 (Gus, 03/12, a partir do teste com o ChatGPT): mais leituras, editar e apagar, hábitos, metas, rotina e renda ----------
   Leitura: { true, false, false }. Editar, apagar e sobrescrever: destructiveHint true, e só com confirmado=true depois do "sim" da pessoa.
   As leituras devolvem também structuredContent (o outputSchema diz o formato). Hábitos, metas, rotina e renda são só leitura nesta rodada. */
const LEITURA = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
const DESTRUTIVO = { readOnlyHint: false, destructiveHint: true, openWorldHint: false };
const CONFIRMADO = { type: 'boolean', const: true, description: 'true só depois que a pessoa confirmou nesta conversa.' };
const obj = (properties: Json, required: string[] = []): Json => ({ type: 'object', properties, ...(required.length ? { required } : {}) });
const lista = (items: Json): Json => ({ type: 'array', items });
const S = { type: 'string' }, N = { type: 'number' }, B = { type: 'boolean' };
const SN = { type: ['string', 'null'] }, NN = { type: ['number', 'null'] };
const TAREFA_SAIDA = obj({ id: S, titulo: S, dia: S, hora: SN, repete_a_cada_dias: NN, so_minha: B, responsavel: S }, ['id', 'titulo', 'dia']);
const COMPROMISSO_SAIDA = obj({ id: S, titulo: S, dia: S, hora: SN, hora_fim: SN, local: SN }, ['id', 'titulo', 'dia']);

FERRAMENTAS.push(
  {
    name: 'ver_perfil',
    title: 'Ver o perfil',
    description: 'Quem é a pessoa no Homya: o nome na casa, as casas, quem mora junto (só os nomes), o fuso e a data de hoje. Bom para começar a conversa.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: obj({ nome: S, casa: S, casas: lista(S), moradores: lista(obj({ nome: S, papel: S })), fuso: S, hoje: S }, ['nome', 'casa', 'hoje']),
    annotations: LEITURA,
  },
  {
    name: 'ver_periodo',
    title: 'Ver vários dias',
    description: 'Tarefas e compromissos de vários dias de uma vez (até 31), dia a dia. Tarefa que repete aparece só na próxima data dela.',
    inputSchema: {
      type: 'object',
      properties: { de: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' }, ate: { type: 'string', description: 'AAAA-MM-DD; vazio = 6 dias depois de "de"' } },
      additionalProperties: false,
    },
    outputSchema: obj({ de: S, ate: S, atrasadas: N, dias: lista(obj({ dia: S, tarefas: lista(TAREFA_SAIDA), compromissos: lista(COMPROMISSO_SAIDA) })) }, ['de', 'ate', 'dias']),
    annotations: LEITURA,
  },
  {
    name: 'ver_tarefas',
    title: 'Ver tarefas',
    description: 'As tarefas abertas (todas, com data, quem faz e se repetem) ou as feitas num período (padrão: últimos 7 dias). Aceita uma busca por palavra.',
    inputSchema: {
      type: 'object',
      properties: {
        situacao: { type: 'string', enum: ['abertas', 'feitas'], default: 'abertas' },
        de: { type: 'string', description: 'AAAA-MM-DD, só para feitas' },
        ate: { type: 'string', description: 'AAAA-MM-DD, só para feitas' },
        busca: { type: 'string', maxLength: 60 },
      },
      additionalProperties: false,
    },
    outputSchema: obj({ situacao: S, tarefas: lista(obj({ id: SN, titulo: S, dia: S, hora: SN, feita_em: SN, feita_no_dia: SN, por: SN, repete_a_cada_dias: NN, responsavel: SN })) }, ['situacao', 'tarefas']),
    annotations: LEITURA,
  },
  {
    name: 'ver_anotacoes',
    title: 'Ver anotações',
    description: 'As anotações que a pessoa pode ver (as fixadas primeiro, depois as mais recentes). Aceita uma busca por palavra.',
    inputSchema: {
      type: 'object',
      properties: { busca: { type: 'string', maxLength: 60 }, incluir_arquivadas: { type: 'boolean', default: false } },
      additionalProperties: false,
    },
    outputSchema: obj({ anotacoes: lista(obj({ id: S, texto: S, fixada: B, arquivada: B, pasta: SN, so_minha: B, sua: B, atualizada: S })) }, ['anotacoes']),
    annotations: LEITURA,
  },
  {
    name: 'buscar',
    title: 'Buscar no Homya',
    description: 'Procura uma palavra nas tarefas abertas, compromissos, anotações, lista de compras, hábitos e metas.',
    inputSchema: { type: 'object', properties: { texto: { type: 'string', minLength: 2, maxLength: 60 } }, required: ['texto'], additionalProperties: false },
    outputSchema: obj({ texto: S, achados: lista(obj({ tipo: S, id: S, titulo: S, dia: SN })) }, ['texto', 'achados']),
    annotations: LEITURA,
  },
  {
    name: 'ver_habitos',
    title: 'Ver hábitos',
    description: 'Os hábitos ativos (treino, água, sono, estudo, leitura...) com o alvo e o que a pessoa registrou nos últimos 7 dias. Só leitura.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: obj({ habitos: lista(obj({ id: S, titulo: S, tipo: S, alvo: NN, unidade: SN, periodo: SN, registros_7_dias: N, soma_7_dias: N, ultimo_registro: SN })) }, ['habitos']),
    annotations: LEITURA,
  },
  {
    name: 'ver_metas',
    title: 'Ver metas',
    description: 'As metas, os objetivos de dinheiro (guardar, quitar dívida) e os projetos ativos, com o alvo, o prazo e quanto já foi. Só leitura.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: obj({ metas: lista(obj({ id: S, titulo: S, tipo: S, alvo: NN, unidade: SN, prazo: SN, feito: NN, etapas: NN })) }, ['metas']),
    annotations: LEITURA,
  },
  {
    name: 'ver_rotina',
    title: 'Ver a rotina',
    description: 'A rotina da pessoa num dia: o tipo do dia pela escala (trabalho, folga, dia livre...) e os blocos com hora, do acordar ao dormir. Só leitura.',
    inputSchema: { type: 'object', properties: { dia: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' } }, additionalProperties: false },
    outputSchema: obj({ dia: S, tem_rotina: B, tipo_do_dia: SN, blocos: lista(obj({ inicio: S, fim: S, titulo: S, papel: SN, itens: lista(S) })) }, ['dia', 'tem_rotina', 'blocos']),
    annotations: LEITURA,
  },
  {
    name: 'ver_renda',
    title: 'Ver a renda',
    description: 'A renda da pessoa no mês: a renda de costume (ou a daquele mês) e as entradas extras. Só leitura.',
    inputSchema: { type: 'object', properties: { mes: { type: 'string', description: 'AAAA-MM; vazio = mês atual' } }, additionalProperties: false },
    outputSchema: obj({ mes: S, renda: NN, moeda: SN, extras: lista(obj({ titulo: S, valor: N, moeda: SN, repete: B })), total: NN, totais_por_moeda: { type: 'object', additionalProperties: N } }, ['mes', 'extras', 'totais_por_moeda']),
    annotations: LEITURA,
  },
  {
    name: 'editar_tarefa',
    title: 'Editar tarefa',
    description: 'Muda título, data, hora, repetição ou quem vê de uma tarefa que a pessoa criou. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        tarefa_id: { type: 'string' },
        titulo: { type: 'string', maxLength: 80 },
        dia: { type: 'string', description: 'AAAA-MM-DD' },
        hora: { type: 'string', description: 'HH:MM; "" tira a hora' },
        repetir_a_cada_dias: { type: 'integer', minimum: 0, maximum: 90, description: '0 = não repete mais' },
        so_minha: { type: 'boolean' },
        confirmado: CONFIRMADO,
      },
      required: ['tarefa_id', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'apagar_tarefa',
    title: 'Apagar tarefa',
    description: 'Apaga uma tarefa que a pessoa criou. Não tem desfazer: confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { tarefa_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['tarefa_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'editar_compromisso',
    title: 'Editar compromisso',
    description: 'Muda título, data, horas ou local de um compromisso que a pessoa criou. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        compromisso_id: { type: 'string' },
        titulo: { type: 'string', maxLength: 80 },
        dia: { type: 'string', description: 'AAAA-MM-DD' },
        hora: { type: 'string', description: 'HH:MM; "" tira a hora' },
        hora_fim: { type: 'string', description: 'HH:MM; "" tira a hora de fim' },
        local: { type: 'string', maxLength: 120, description: '"" tira o local' },
        confirmado: CONFIRMADO,
      },
      required: ['compromisso_id', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'apagar_compromisso',
    title: 'Apagar compromisso',
    description: 'Apaga um compromisso que a pessoa criou. Não tem desfazer: confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { compromisso_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['compromisso_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'editar_anotacao',
    title: 'Editar anotação',
    description: 'Troca o texto, fixa ou arquiva uma anotação que a pessoa criou. Trocar o texto apaga o anterior: confirme antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        anotacao_id: { type: 'string' },
        texto: { type: 'string', maxLength: 2000 },
        fixada: { type: 'boolean' },
        arquivada: { type: 'boolean' },
        confirmado: CONFIRMADO,
      },
      required: ['anotacao_id', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'apagar_anotacao',
    title: 'Apagar anotação',
    description: 'Apaga uma anotação que a pessoa criou. Não tem desfazer: confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { anotacao_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['anotacao_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'tirar_da_lista',
    title: 'Tirar da lista de compras',
    description: 'Tira itens da lista de compras da casa pelo nome (a casa toda vê a lista). Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: { itens: { type: 'array', minItems: 1, maxItems: 20, items: { type: 'string', maxLength: 60 } }, confirmado: CONFIRMADO },
      required: ['itens', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
);
for (const f of FERRAMENTAS) if (['ver_dia', 'ver_contas'].includes(f.name)) f.annotations = LEITURA;
FERRAMENTAS.find(f => f.name === 'ver_dia')!.outputSchema = obj(
  { dia: S, tarefas: lista(TAREFA_SAIDA), atrasadas: lista(TAREFA_SAIDA), compromissos: lista(COMPROMISSO_SAIDA), compras: lista(obj({ nome: S, quantidade: SN })) },
  ['dia', 'tarefas', 'atrasadas', 'compromissos', 'compras'],
);
FERRAMENTAS.find(f => f.name === 'ver_contas')!.outputSchema = obj(
  { mes: S, contas: lista(obj({ titulo: S, vence_dia: N, valor: NN, moeda: SN, varia: B, paga: B })), a_pagar: N },
  ['mes', 'contas', 'a_pagar'],
);

/* Quem tem mais de uma casa diz em qual (o app guarda a escolha só no aparelho; o conector não sabe qual está aberta). */
const CAMPO_CASA = { type: 'string', maxLength: 80, description: 'Nome da casa. Obrigatório se a pessoa tiver mais de uma (veja ver_casas).' };
for (const f of FERRAMENTAS) (f.inputSchema.properties as Json).casa = CAMPO_CASA;
FERRAMENTAS.unshift({
  name: 'ver_casas',
  title: 'Ver as casas',
  description: 'Lista as casas da pessoa no Homya. Com mais de uma, pergunte em qual mexer e passe o nome em "casa" nos outros blocos.',
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  outputSchema: { type: 'object', properties: { casas: { type: 'array', items: { type: 'string' } } }, required: ['casas'] },
  annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
});

export const NOMES = new Set(FERRAMENTAS.map(f => f.name));

export type Casa = { id: string; name: string };
/** A casa em que o bloco mexe: a única, ou a que a IA nomeou. Nunca adivinha entre duas. */
export function escolherCasa(casas: Casa[], pedido: unknown): Casa | Erro {
  if (!casas.length) return { erro: 'Esta conta ainda não tem casa no Homya. Abra o app uma vez para criar.' };
  const nomes = casas.map(c => `"${c.name}"`).join(', ');
  if (pedido === undefined || pedido === null || pedido === '') {
    return casas.length === 1 ? casas[0] : { erro: `A pessoa tem ${casas.length} casas (${nomes}). Pergunte em qual mexer e passe o nome em "casa".` };
  }
  if (typeof pedido !== 'string') return { erro: 'casa: mande o nome da casa.' };
  const k = normalizar(pedido);
  const achadas = casas.filter(c => normalizar(c.name) === k || c.id === pedido.trim().toLowerCase());
  return achadas.length === 1 ? achadas[0] : { erro: `Não achei uma casa só com esse nome. As casas são: ${nomes}.` };
}

/* ---------- as mesmas regras do app (src/dados/regras/hoje.ts), conferidas lado a lado no teste ---------- */

/** compromissoHoje: o anual cai todo ano no mesmo dia (a partir do primeiro); o de vários dias vale do início ao fim. */
export function compromissoNoDia(e: { on_day: string; end_day?: string | null; yearly?: boolean | null }, dia: string): boolean {
  if (e.yearly) return e.on_day.slice(5, 10) === dia.slice(5, 10) && e.on_day.slice(0, 10) <= dia;
  const fim = (e.end_day ?? e.on_day).slice(0, 10);
  return e.on_day.slice(0, 10) <= dia && dia <= fim;
}

export type ContaVigencia = {
  id: string; recurring?: boolean | null; month?: string | null; active?: boolean | null; installments?: number | null;
  start_month?: string | null; created_at?: string | null; yearly?: boolean | null;
};
const mesDeDataHora = (iso: string | null | undefined) => {
  const d = iso ? new Date(iso) : new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};
/** contaNoMes: a conta vale neste mês? (avulsa no mês dela, parcelada dentro das parcelas, anual no mês dela, desde o início; inativa só se tem pagamento no mês) */
export function contaValeNoMes(c: ContaVigencia, mes: string, pagamentos: { bill_id: string; month?: string | null }[]): boolean {
  const temPg = pagamentos.some(p => p.bill_id === c.id && String(p.month ?? mes).slice(0, 10) === mes);
  if (!c.recurring) return String(c.month ?? '').slice(0, 10) === mes && (c.active !== false || temPg);
  const ini = c.start_month ? String(c.start_month).slice(0, 10) : mesDeDataHora(c.created_at);
  if (c.installments) {
    const n = (Number(mes.slice(0, 4)) - Number(ini.slice(0, 4))) * 12 + Number(mes.slice(5, 7)) - Number(ini.slice(5, 7)) + 1;
    return n >= 1 && n <= c.installments && (!!c.active || temPg);
  }
  if (c.yearly && mes.slice(5, 7) !== ini.slice(5, 7)) return false;
  return mes >= ini && (!!c.active || temPg);
}

/* ---------- entradas ---------- */

export type NovaTarefa = { titulo: string; dia: string; hora: string | null; repetir: number | null; soMinha: boolean };
export function lerNovaTarefa(a: Json, hoje: string): NovaTarefa | Erro {
  const titulo = texto(a.titulo, 80);
  if (!titulo) return { erro: 'Dê um título de até 80 letras.' };
  const dia = opcional(a.dia, ehDia), hora = opcional(a.hora, ehHora);
  if (ehErro(dia)) return { erro: 'Dia no formato AAAA-MM-DD.' };
  if (ehErro(hora)) return { erro: 'Hora no formato HH:MM.' };
  const r = a.repetir_a_cada_dias;
  if (r !== undefined && r !== null && !(Number.isInteger(r) && (r as number) >= 1 && (r as number) <= 90)) return { erro: 'Repetir: de 1 a 90 dias.' };
  return { titulo, dia: dia ?? hoje, hora: hora ?? null, repetir: (r as number | undefined) ?? null, soMinha: a.so_minha !== false };
}

export type NovoCompromisso = { titulo: string; dia: string; hora: string | null; fim: string | null; local: string | null; soMinha: boolean };
export function lerNovoCompromisso(a: Json): NovoCompromisso | Erro {
  const titulo = texto(a.titulo, 80);
  if (!titulo) return { erro: 'Dê um título de até 80 letras.' };
  if (!ehDia(a.dia)) return { erro: 'Dia no formato AAAA-MM-DD.' };
  const hora = opcional(a.hora, ehHora), fim = opcional(a.hora_fim, ehHora);
  if (ehErro(hora) || ehErro(fim)) return { erro: 'Hora no formato HH:MM.' };
  if (fim && !hora) return { erro: 'Para ter hora de fim, diga a hora de início.' };
  if (fim && hora && fim <= hora) return { erro: 'A hora de fim vem depois da de início.' };
  const local = a.local === undefined || a.local === null ? null : texto(a.local, 120);
  if (a.local && !local) return { erro: 'Local de até 120 letras.' };
  return { titulo, dia: a.dia, hora: hora ?? null, fim: fim ?? null, local, soMinha: a.so_minha !== false };
}

export type ItemCompra = { nome: string; quantidade: string | null };
export function lerCompras(a: Json, naLista: string[]): { novos: ItemCompra[]; repetidos: string[] } | Erro {
  if (!Array.isArray(a.itens) || !a.itens.length || a.itens.length > 20) return { erro: 'Mande de 1 a 20 itens.' };
  const ja = new Set(naLista.map(normalizar));
  const novos: ItemCompra[] = [], repetidos: string[] = [];
  for (const i of a.itens) {
    const nome = texto((i as Json)?.nome, 60);
    if (!nome) return { erro: 'Cada item precisa de um nome de até 60 letras.' };
    const q = (i as Json).quantidade;
    const quantidade = q === undefined || q === null || q === '' ? null : texto(q, 20);
    if (q && !quantidade) return { erro: 'Quantidade de até 20 letras.' };
    const k = normalizar(nome);
    if (ja.has(k)) { repetidos.push(nome); continue; }
    ja.add(k);
    novos.push({ nome, quantidade });
  }
  return { novos, repetidos };
}

export const lerId = (v: unknown): string | null => (typeof v === 'string' && UUID.test(v) ? v.toLowerCase() : null);
export const lerDia = (v: unknown, hoje: string): string | null => (v === undefined || v === null || v === '' ? hoje : ehDia(v) ? v : null);
export const lerMes = (v: unknown, hoje: string): string | null =>
  v === undefined || v === null || v === '' ? hoje.slice(0, 7) + '-01' : typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v) ? v + '-01' : null;

/* ---------- linhas para o banco (colunas reais de produção) ---------- */

export const linhaTarefa = (t: NovaTarefa, casa: string, eu: string) => ({
  household_id: casa,
  title: t.titulo,
  due_date: t.dia,
  due_time: t.hora,
  recurrence_days: t.repetir,
  private: t.soMinha,
  assigned_to: null, // "só minha" fica sem responsável, como no app (colunasDe)
  points: 10,
  created_by: eu,
});

export const linhaCompromisso = (c: NovoCompromisso, casa: string, eu: string) => ({
  household_id: casa,
  title: c.titulo,
  on_day: c.dia,
  at_time: c.hora,
  end_time: c.fim,
  place: c.local,
  private: c.soMinha,
  created_by: eu,
});

export const linhaCompra = (i: ItemCompra, casa: string, eu: string) => ({
  household_id: casa,
  title: i.nome,
  quantity: i.quantidade,
  added_by: eu,
  checked: false,
  checked_at: null,
  price: null,
});

export const linhaNota = (t: string, casa: string, eu: string) => ({ household_id: casa, body: t, private: true, created_by: eu });

/* ---------- respostas ---------- */

type TarefaLida = { id: string; title: string; due_date: string; due_time: string | null; private: boolean | null; recurrence_days: number | null };
type CompromissoLido = { id: string; title: string; on_day: string; at_time: string | null; end_time: string | null; place: string | null; yearly?: boolean | null; end_day?: string | null };
type CompraLida = { title: string; quantity: string | null };

const hm = (t: string | null) => (t ? t.slice(0, 5) : null);
/** AAAA-MM-DD → DD/MM, para as respostas e o registro. */
export const dm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

export function textoDoDia(dia: string, tarefas: TarefaLida[], compromissos: CompromissoLido[], compras: CompraLida[]): string {
  const ord = (a: TarefaLida, b: TarefaLida) => (a.due_date + (a.due_time ?? '99')).localeCompare(b.due_date + (b.due_time ?? '99'));
  const atrasadas = tarefas.filter(t => t.due_date < dia).sort(ord);
  const doDia = tarefas.filter(t => t.due_date === dia).sort(ord);
  const linhaT = (t: TarefaLida) =>
    `- ${hm(t.due_time) ? hm(t.due_time) + ' ' : ''}${t.title}${t.due_date < dia ? ` (desde ${dm(t.due_date)})` : ''}${t.recurrence_days ? ` (repete a cada ${t.recurrence_days} d)` : ''}${t.private ? ' [só minha]' : ''} · id ${t.id}`;
  const partes = [`Dia ${dm(dia)}`];
  partes.push(doDia.length ? `Tarefas do dia:\n${doDia.map(linhaT).join('\n')}` : 'Tarefas do dia: nenhuma.');
  if (atrasadas.length) partes.push(`Atrasadas:\n${atrasadas.slice(0, 20).map(linhaT).join('\n')}${atrasadas.length > 20 ? `\n(+${atrasadas.length - 20})` : ''}`);
  const cs = [...compromissos].sort((a, b) => (a.at_time ?? '99').localeCompare(b.at_time ?? '99'));
  partes.push(
    cs.length
      ? `Compromissos:\n${cs.map(c => `- ${hm(c.at_time) ? hm(c.at_time) + (hm(c.end_time) ? '–' + hm(c.end_time) : '') + ' ' : ''}${c.title}${c.place ? ` (${c.place})` : ''}`).join('\n')}`
      : 'Compromissos: nenhum.',
  );
  partes.push(
    compras.length
      ? `Lista de compras (${compras.length}): ${compras.slice(0, 30).map(c => c.title + (c.quantity ? ` (${c.quantity})` : '')).join(', ')}${compras.length > 30 ? '…' : ''}`
      : 'Lista de compras: vazia.',
  );
  return partes.join('\n\n');
}

type Conta = { id: string; title: string; amount: number | null; due_day: number; variable: boolean | null; currency: string | null };
type Pagamento = { bill_id: string; amount: number; paid: boolean | null };
const reais = (v: number, moeda: string | null) =>
  (moeda && moeda !== 'BRL' ? moeda + ' ' : 'R$ ') + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function textoDasContas(mes: string, contas: Conta[], pagamentos: Pagamento[]): string {
  if (!contas.length) return `Nenhuma conta cadastrada para ${mes.slice(5, 7)}/${mes.slice(0, 4)}.`;
  const pago = new Map(pagamentos.filter(p => p.paid !== false).map(p => [p.bill_id, p]));
  const linhas = [...contas]
    .sort((a, b) => a.due_day - b.due_day)
    .map(c => {
      const p = pago.get(c.id);
      const valor = p ? reais(Number(p.amount), c.currency) : c.amount !== null ? reais(Number(c.amount), c.currency) + (c.variable ? ' (varia)' : '') : 'sem valor';
      return `- dia ${String(c.due_day).padStart(2, '0')}: ${c.title}, ${valor}, ${p ? 'paga' : 'a pagar'}`;
    });
  const falta = contas.filter(c => !pago.has(c.id)).length;
  return `Contas de ${mes.slice(5, 7)}/${mes.slice(0, 4)} (${falta} a pagar):\n${linhas.join('\n')}`;
}

/** Comparar itens da lista sem diferença de maiúscula, acento ou espaço. */
export function normalizar(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** A data de hoje no fuso da casa (padrão São Paulo). */
export function hojeNoFuso(tz: string | null | undefined, agora = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora);
  } catch {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(agora);
  }
}

/* ---------- rodada 2: entradas ---------- */

/** Somar dias a AAAA-MM-DD (em UTC, sem fuso). */
export const somarDias = (d: string, n: number) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const diasEntre = (de: string, ate: string) => Math.round((Date.parse(ate + 'T12:00:00Z') - Date.parse(de + 'T12:00:00Z')) / 864e5);

export const MAX_DIAS = 31;
/** O período de ver_periodo e das tarefas feitas: de..ate, no máximo 31 dias. */
export function lerPeriodo(a: Json, hoje: string, padrao: { de: string; dias: number }): { de: string; ate: string } | Erro {
  const de = a.de === undefined || a.de === null || a.de === '' ? padrao.de : ehDia(a.de) ? a.de : null;
  if (!de) return { erro: 'de: AAAA-MM-DD.' };
  const ate = a.ate === undefined || a.ate === null || a.ate === '' ? somarDias(de, padrao.dias - 1) : ehDia(a.ate) ? a.ate : null;
  if (!ate) return { erro: 'ate: AAAA-MM-DD.' };
  if (ate < de) return { erro: '"ate" vem depois de "de".' };
  if (diasEntre(de, ate) + 1 > MAX_DIAS) return { erro: `No máximo ${MAX_DIAS} dias por vez.` };
  return { de, ate };
}
export const diasDe = (de: string, ate: string) => Array.from({ length: diasEntre(de, ate) + 1 }, (_, i) => somarDias(de, i));

const fuso = (tz: string) => tz || 'America/Sao_Paulo';
/** O dia (AAAA-MM-DD) de um instante, no fuso da pessoa. */
export const diaNoFuso = (iso: string, tz: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: fuso(tz), year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
/* quanto o relógio do fuso está à frente do UTC (ms), naquele instante */
function adiantamento(ms: number, tz: string) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: fuso(tz), hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(new Date(ms)).map(x => [x.type, x.value]),
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000;
}
/** A meia-noite local de um dia, no fuso da pessoa, como instante UTC (ISO). */
export function meiaNoiteNoFuso(dia: string, tz: string) {
  const local = Date.parse(dia + 'T00:00:00Z');
  let ms = local - adiantamento(local, tz);
  ms = local - adiantamento(ms, tz);
  return new Date(ms).toISOString();
}

/** A busca vai num ilike: sem os curingas do SQL nem a vírgula e os parênteses do filtro do PostgREST. */
export const lerBusca = (v: unknown): string | null | Erro => {
  if (v === undefined || v === null || v === '') return null;
  const t = typeof v === 'string' ? v.replace(/[%_\\,()*]/g, ' ').replace(/\s+/g, ' ').trim() : '';
  return t.length >= 2 && t.length <= 60 ? t : { erro: 'Busca de 2 a 60 letras.' };
};

const confirmou = (a: Json) => a.confirmado === true;
const SEM_CONFIRMAR: Erro = { erro: 'Confirme com a pessoa antes e mande confirmado=true.' };
const vazio = (v: unknown) => v === '';
const tem = (a: Json, k: string) => a[k] !== undefined && a[k] !== null;

/** O que mudar numa tarefa (só os campos que vieram). */
export function lerEdicaoTarefa(a: Json): { id: string; mudar: Json; resumo: string[] } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  const id = lerId(a.tarefa_id);
  if (!id) return { erro: 'tarefa_id inválido: pegue o id em ver_dia ou ver_tarefas.' };
  const mudar: Json = {}, resumo: string[] = [];
  if (tem(a, 'titulo')) {
    const t = texto(a.titulo, 80);
    if (!t) return { erro: 'Título de até 80 letras.' };
    mudar.title = t;
    resumo.push(`título "${t}"`);
  }
  if (tem(a, 'dia')) {
    if (!ehDia(a.dia)) return { erro: 'Dia no formato AAAA-MM-DD.' };
    mudar.due_date = a.dia;
    resumo.push(`dia ${dm(a.dia)}`);
  }
  if (tem(a, 'hora')) {
    if (vazio(a.hora)) { mudar.due_time = null; resumo.push('sem hora'); }
    else if (ehHora(a.hora)) { mudar.due_time = a.hora; resumo.push(`às ${a.hora}`); }
    else return { erro: 'Hora no formato HH:MM ("" tira a hora).' };
  }
  if (tem(a, 'repetir_a_cada_dias')) {
    const r = a.repetir_a_cada_dias;
    if (!(Number.isInteger(r) && (r as number) >= 0 && (r as number) <= 90)) return { erro: 'Repetir: de 0 (não repete) a 90 dias.' };
    mudar.recurrence_days = r === 0 ? null : r; resumo.push(r === 0 ? 'não repete' : `repete a cada ${r} d`);
  }
  if (tem(a, 'so_minha')) {
    if (typeof a.so_minha !== 'boolean') return { erro: 'so_minha: true ou false.' };
    mudar.private = a.so_minha;
    resumo.push(a.so_minha ? 'só sua' : 'a casa vê');
  }
  if (!resumo.length) return { erro: 'Diga o que mudar (titulo, dia, hora, repetir_a_cada_dias ou so_minha).' };
  return { id, mudar, resumo };
}

/** O que mudar num compromisso; confere a hora de fim com a de início que fica (a nova ou a de antes). */
export function lerEdicaoCompromisso(a: Json, antes: { at_time: string | null; end_time: string | null }): { id: string; mudar: Json; resumo: string[] } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  const id = lerId(a.compromisso_id);
  if (!id) return { erro: 'compromisso_id inválido: pegue o id em ver_dia ou ver_periodo.' };
  const mudar: Json = {}, resumo: string[] = [];
  if (tem(a, 'titulo')) {
    const t = texto(a.titulo, 80);
    if (!t) return { erro: 'Título de até 80 letras.' };
    mudar.title = t;
    resumo.push(`título "${t}"`);
  }
  if (tem(a, 'dia')) {
    if (!ehDia(a.dia)) return { erro: 'Dia no formato AAAA-MM-DD.' };
    mudar.on_day = a.dia;
    resumo.push(`dia ${dm(a.dia)}`);
  }
  for (const [k, col, rot] of [['hora', 'at_time', 'início'], ['hora_fim', 'end_time', 'fim']] as const) {
    if (!tem(a, k)) continue;
    if (vazio(a[k])) mudar[col] = null;
    else if (ehHora(a[k])) mudar[col] = a[k];
    else return { erro: `${k}: HH:MM ("" tira).` };
    resumo.push(mudar[col] ? `${rot} ${mudar[col]}` : `sem ${rot}`);
  }
  if (mudar.at_time === null && !('end_time' in mudar)) mudar.end_time = null; // sem início, sem fim
  const ini = 'at_time' in mudar ? (mudar.at_time as string | null) : antes.at_time?.slice(0, 5) ?? null;
  const fim = 'end_time' in mudar ? (mudar.end_time as string | null) : antes.end_time?.slice(0, 5) ?? null;
  if (fim && !ini) return { erro: 'Para ter hora de fim, diga a hora de início.' };
  if (fim && ini && fim <= ini) return { erro: 'A hora de fim vem depois da de início.' };
  if (tem(a, 'local')) {
    const l = vazio(a.local) ? null : texto(a.local, 120);
    if (!vazio(a.local) && !l) return { erro: 'Local de até 120 letras.' };
    mudar.place = l;
    resumo.push(mudar.place ? `local ${mudar.place}` : 'sem local');
  }
  if (!resumo.length) return { erro: 'Diga o que mudar (titulo, dia, hora, hora_fim ou local).' };
  return { id, mudar, resumo };
}

export function lerEdicaoAnotacao(a: Json): { id: string; mudar: Json; resumo: string[] } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  const id = lerId(a.anotacao_id);
  if (!id) return { erro: 'anotacao_id inválido: pegue o id em ver_anotacoes.' };
  const mudar: Json = {}, resumo: string[] = [];
  if (tem(a, 'texto')) {
    const t = texto(a.texto, 2000);
    if (!t) return { erro: 'Texto de até 2000 letras.' };
    mudar.body = t;
    resumo.push('texto novo');
  }
  if (tem(a, 'fixada')) {
    if (typeof a.fixada !== 'boolean') return { erro: 'fixada: true ou false.' };
    mudar.pinned = a.fixada;
    resumo.push(a.fixada ? 'fixada' : 'solta');
  }
  if (tem(a, 'arquivada')) {
    if (typeof a.arquivada !== 'boolean') return { erro: 'arquivada: true ou false.' };
    mudar.archived = a.arquivada;
    resumo.push(a.arquivada ? 'arquivada' : 'de volta');
  }
  if (!resumo.length) return { erro: 'Diga o que mudar (texto, fixada ou arquivada).' };
  return { id, mudar, resumo };
}

/** apagar_*: o id e a confirmação. */
export function lerApagar(a: Json, campo: string): string | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  return lerId(a[campo]) ?? { erro: `${campo} inválido.` };
}

/** tirar_da_lista: os nomes pedidos que estão na lista (sem diferença de acento e maiúscula) e os que não estão. */
export function lerTirar(a: Json, naLista: { id: string; title: string }[]): { ids: string[]; tirados: string[]; faltou: string[] } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  if (!Array.isArray(a.itens) || !a.itens.length || a.itens.length > 20) return { erro: 'Mande de 1 a 20 nomes.' };
  const ids: string[] = [], tirados: string[] = [], faltou: string[] = [];
  for (const v of a.itens) {
    const nome = texto(v, 60);
    if (!nome) return { erro: 'Cada item é um nome de até 60 letras.' };
    const achados = naLista.filter(i => normalizar(i.title) === normalizar(nome) && !ids.includes(i.id));
    if (!achados.length) { faltou.push(nome); continue; }
    for (const i of achados) { ids.push(i.id); tirados.push(i.title); }
  }
  return { ids, tirados, faltou };
}

/* ---------- rodada 2: hábitos, metas, rotina e renda (as mesmas regras do app) ---------- */

/** O que é hábito (FORA e vaiEmHabitos em src/dados/regras/habitos/base.ts). */
export const FORA_DOS_HABITOS = ['save', 'debt', 'steps', 'meta', 'rotina'];
export const ehHabitoDoApp = (g: { kind: string }) => !FORA_DOS_HABITOS.includes(g.kind);
export const ehMeta = (g: { kind: string }) => ['meta', 'save', 'debt', 'steps'].includes(g.kind);
const TIPOS: Record<string, string> = {
  habit: 'hábito', count: 'contar vezes', number: 'peso e medidas', tasks: 'tarefas da casa', water: 'beber água', calm: 'respirar',
  cycle: 'ciclo menstrual', run: 'corrida', diet: 'dieta', study: 'estudo', quit: 'parar de…', mood: 'humor', read: 'leitura',
  fight: 'luta', sleep: 'sono', gym: 'treino', fast: 'jejum intermitente',
  meta: 'meta', save: 'guardar dinheiro', debt: 'quitar dívida', steps: 'projeto',
};
export const tipoDoObjetivo = (k: string) => TIPOS[k] ?? k;

/** Renda do mês (rendaDoMes do app): o valor daquele mês, se a pessoa mudou, ou o de costume. mes = AAAA-MM-01. */
export function rendaNoMes(r: { amount: number | null; months: Record<string, unknown> | null } | null, mes: string): number | null {
  if (!r) return null;
  const m = r.months ?? {};
  const v = m[mes] ?? m[mes.slice(0, 7)];
  return v !== undefined && v !== null ? Number(v) : r.amount === null ? null : Number(r.amount);
}
/** Entradas extras do mês (extrasDoMes do app): a que repete vale desde o mês dela; a avulsa só no mês dela. */
export const extraNoMes = (x: { recurring: boolean | null; month: string | null }, mes: string) =>
  x.recurring ? String(x.month ?? '').slice(0, 10) <= mes : String(x.month ?? '').slice(0, 10) === mes;

/* a rotina (src/dados/regras/rotina.ts, v178): o tipo do dia pela escala e as trocas, e os blocos do acordar ao dormir */
type BlocoRotina = { id: string; t: string; papel?: string; h?: string | null; dur?: number | null; antes?: number | null; itens?: { t: string }[]; minimo?: string };
type TipoRotina = { id: string; nome: string; blocos: BlocoRotina[] };
type EscalaRotina = { desde: string; ciclo?: string[]; semana?: string[] };
export type CfgDaRotina = { tipos?: TipoRotina[]; escalas?: EscalaRotina[]; trocas?: Record<string, string> };
const minDe = (h: string | null | undefined) => { const m = h ? /^(\d{1,2}):(\d{2})/.exec(h) : null; return m ? +m[1] * 60 + +m[2] : null; };
const hmDe = (min: number) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const mod = (a: number, n: number) => ((a % n) + n) % n;
function tipoDaEscala(c: CfgDaRotina, dia: string): string | null {
  let e: EscalaRotina | null = null;
  for (const x of [...(c.escalas ?? [])].sort((a, b) => a.desde.localeCompare(b.desde))) if (x.desde <= dia) e = x;
  if (!e) return null;
  if (e.semana?.length === 7) return e.semana[new Date(dia + 'T12:00:00Z').getUTCDay()] || null;
  if (e.ciclo?.length) return e.ciclo[mod(diasEntre(e.desde, dia), e.ciclo.length)] || null;
  return null;
}
/** tipoDoDia do app: a troca do dia ou o da escala; 'livre' = Dia livre; 'dificil' = o tipo da escala só com os mínimos. */
export function tipoDoDiaDaRotina(c: CfgDaRotina, dia: string): TipoRotina | null {
  const porId = (id: string | null) => (id ? (c.tipos ?? []).find(t => t.id === id) ?? null : null);
  const id = c.trocas?.[dia] ?? tipoDaEscala(c, dia);
  if (id === 'livre') return { id: 'livre', nome: 'Dia livre', blocos: [] };
  if (id === 'dificil') {
    const t = porId(tipoDaEscala(c, dia));
    return t && { ...t, id: 'dificil', nome: 'Dia difícil', blocos: t.blocos.filter(b => b.papel || b.minimo).map(b => (b.minimo ? { ...b, itens: [{ t: b.minimo }] } : { ...b, itens: [] })) };
  }
  return porId(id);
}
/** linhaDoDia do app (sem o atraso): os blocos em ordem, com início e fim; o que passa da meia-noite segue no mesmo dia. */
export function blocosDaRotina(t: TipoRotina | null): { inicio: string; fim: string; titulo: string; papel: string | null; itens: string[] }[] {
  if (!t) return [];
  const a = minDe(t.blocos.find(b => b.papel === 'acordar')?.h) ?? 7 * 60;
  let d = minDe(t.blocos.find(b => b.papel === 'dormir')?.h) ?? 23 * 60;
  if (d <= a) d += 1440;
  const ordem = (b: BlocoRotina) => (b.papel === 'acordar' ? 0 : b.papel === 'dormir' ? 3 : b.papel === 'antes' ? 2 : 1);
  const ini = (b: BlocoRotina) => {
    if (b.papel === 'dormir') return d;
    if (b.papel === 'antes') return d - (b.antes ?? 45);
    const m = minDe(b.h);
    return m == null ? null : m < a - 60 ? m + 1440 : m;
  };
  const com = t.blocos.map(b => ({ b, s: ini(b) })).filter((x): x is { b: BlocoRotina; s: number } => x.s != null).sort((x, y) => x.s - y.s || ordem(x.b) - ordem(y.b));
  return com.map(({ b, s }, i) => {
    const prox = com[i + 1]?.s;
    const e = b.dur ? s + b.dur : prox != null && prox > s ? prox : s + 30;
    return { inicio: hmDe(s), fim: hmDe(e), titulo: b.t, papel: b.papel ?? null, itens: (b.itens ?? []).map(x => x.t).filter(Boolean) };
  });
}

/* ---------- rodada 2: respostas estruturadas ---------- */

export type Quem = { eu: string; nomes: Map<string, string> };
const responsavelDe = (t: { assigned_to?: string | null; private?: boolean | null }, q?: Quem) =>
  !t.assigned_to ? (t.private ? 'você' : 'sem responsável') : t.assigned_to === q?.eu ? 'você' : q?.nomes.get(t.assigned_to) ?? 'outra pessoa da casa';
export const tarefaSaida = (t: TarefaLida & { assigned_to?: string | null }, q?: Quem) => ({
  id: t.id, titulo: t.title, dia: t.due_date, hora: hm(t.due_time), repete_a_cada_dias: t.recurrence_days ?? null, so_minha: !!t.private, responsavel: responsavelDe(t, q),
});
export const compromissoSaida = (c: CompromissoLido) => ({ id: c.id, titulo: c.title, dia: c.on_day.slice(0, 10), hora: hm(c.at_time), hora_fim: hm(c.end_time), local: c.place ?? null });

export function estruturaDoDia(dia: string, tarefas: (TarefaLida & { assigned_to?: string | null })[], compromissos: CompromissoLido[], compras: CompraLida[], q?: Quem) {
  const ord = (a: TarefaLida, b: TarefaLida) => (a.due_date + (a.due_time ?? '99')).localeCompare(b.due_date + (b.due_time ?? '99'));
  return {
    dia,
    tarefas: tarefas.filter(t => t.due_date === dia).sort(ord).map(t => tarefaSaida(t, q)),
    atrasadas: tarefas.filter(t => t.due_date < dia).sort(ord).map(t => tarefaSaida(t, q)),
    compromissos: [...compromissos].sort((a, b) => (a.at_time ?? '99').localeCompare(b.at_time ?? '99')).map(compromissoSaida),
    compras: compras.map(c => ({ nome: c.title, quantidade: c.quantity ?? null })),
  };
}

export function estruturaDasContas(mes: string, contas: Conta[], pagamentos: Pagamento[]) {
  const pago = new Map(pagamentos.filter(p => p.paid !== false).map(p => [p.bill_id, p]));
  const lista = [...contas].sort((a, b) => a.due_day - b.due_day).map(c => {
    const p = pago.get(c.id);
    return { titulo: c.title, vence_dia: c.due_day, valor: p ? Number(p.amount) : c.amount === null ? null : Number(c.amount), moeda: c.currency ?? null, varia: !!c.variable, paga: !!p };
  });
  return { mes: mes.slice(0, 7), contas: lista, a_pagar: lista.filter(c => !c.paga).length };
}

/** O período dia a dia: as tarefas de cada data e os compromissos que caem nela (anual e de vários dias, como no app). */
export function estruturaDoPeriodo(de: string, ate: string, tarefas: (TarefaLida & { assigned_to?: string | null })[], compromissos: CompromissoLido[], q?: Quem) {
  const ord = (a: TarefaLida, b: TarefaLida) => (a.due_time ?? '99').localeCompare(b.due_time ?? '99');
  return {
    de, ate,
    atrasadas: tarefas.filter(t => t.due_date < de).length,
    dias: diasDe(de, ate).map(dia => ({
      dia,
      tarefas: tarefas.filter(t => t.due_date === dia).sort(ord).map(t => tarefaSaida(t, q)),
      compromissos: compromissos.filter(c => compromissoNoDia(c, dia))
        .sort((a, b) => (a.at_time ?? '99').localeCompare(b.at_time ?? '99')).map(compromissoSaida),
    })),
  };
}

export function textoDoPeriodo(p: ReturnType<typeof estruturaDoPeriodo>): string {
  const linhas = p.dias
    .filter(d => d.tarefas.length || d.compromissos.length)
    .map(d => `${dm(d.dia)}:\n${[
      ...d.compromissos.map(c => `- ${c.hora ? c.hora + (c.hora_fim ? '–' + c.hora_fim : '') + ' ' : ''}${c.titulo}${c.local ? ` (${c.local})` : ''} [compromisso]`),
      ...d.tarefas.map(t => `- ${t.hora ? t.hora + ' ' : ''}${t.titulo}${t.repete_a_cada_dias ? ` (repete a cada ${t.repete_a_cada_dias} d)` : ''} · id ${t.id}`),
    ].join('\n')}`);
  return `De ${dm(p.de)} a ${dm(p.ate)}${p.atrasadas ? ` (${p.atrasadas} tarefa${p.atrasadas > 1 ? 's' : ''} atrasada${p.atrasadas > 1 ? 's' : ''} de antes)` : ''}:\n\n${linhas.length ? linhas.join('\n\n') : 'Nada marcado nesses dias.'}`;
}

export const moeda = reais;

/** Renda e extras somados por moeda (sem cotação aqui, nada de somar real com dólar). Moeda vazia = BRL. */
export function totaisPorMoeda(renda: number | null, moedaDaRenda: string | null, extras: { valor: number; moeda: string | null }[]) {
  const t: Record<string, number> = {};
  const por = (v: number, m: string | null) => {
    const k = m || 'BRL';
    t[k] = Math.round(((t[k] ?? 0) + v) * 100) / 100;
  };
  if (renda !== null) por(renda, moedaDaRenda);
  extras.forEach(e => por(e.valor, e.moeda));
  return t;
}

/** O que a meta já tem, como no app: guardar e quitar = lançamentos + pagamentos feitos da conta ligada (guardar.ts, sem start_value);
 *  as outras = start_value + lançamentos (habitos/progresso.ts). Etapas não têm número. */
export function feitoDaMeta(
  m: { id: string; kind: string; start_value?: number | null; bill_id?: string | null },
  lancs: { goal_id: string; amount: number | null }[],
  pagamentos: { bill_id: string; amount: number | null; paid: boolean | null }[],
): number | null {
  if (m.kind === 'steps') return null;
  const l = lancs.filter(x => x.goal_id === m.id).reduce((s, x) => s + Number(x.amount ?? 0), 0);
  if (m.kind === 'save' || m.kind === 'debt') {
    const p = m.bill_id ? pagamentos.filter(x => x.bill_id === m.bill_id && x.paid !== false).reduce((s, x) => s + Number(x.amount ?? 0), 0) : 0;
    return Math.round((l + p) * 100) / 100;
  }
  return Number(m.start_value ?? 0) + l;
}
