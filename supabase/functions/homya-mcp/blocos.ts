// Homya 2 — os blocos que a IA da pessoa pode usar (como peças de Scratch): cada um é uma ferramenta MCP com entrada tipada.
// Este arquivo é puro (sem Deno, sem rede): valida a entrada, monta a linha que vai para o banco e o texto da resposta.
// Quem grava é o index.ts, com o token da própria pessoa: o RLS de sempre decide o que ela pode ver e mudar.
// Regras: a IA nunca recebe e-mail nem ids de outras pessoas; "só minha" (private) é o padrão do que a IA cria;
// dinheiro só pelos blocos da rodada 3 (contas e gastos, com confirmação); cada bloco devolve um resumo curto que vai para o registro (h2_registro).

// @ts-ignore o Deno exige a extensão .ts
import { CAMPOS_DE_DETALHE, FILTROS_RECEITAS } from './esquemas-receita.ts';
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

/* quem faz a tarefa da casa e o revezamento (o mesmo do app: opts.r com a ordem, assigned_to = de quem é a vez; o banco passa a vez ao concluir) */
const QUEM_FAZ = { type: 'string', maxLength: 60, description: 'nome de quem mora na casa, ou "eu"; deixa a tarefa da casa (so_minha=false)' };
/* o cômodo da tarefa (Gus 08/12/2026: "a IA não consegue atribuir cômodos"): o mesmo opts.c do app; o nome vem de ver_perfil */
/* os passos dentro da tarefa (tasks.subtasks: [{ id, t, done }], como a janela da tarefa grava; Gus 08/12/2026: subtarefas) */
const PASSOS = { type: 'array', items: { type: 'string', maxLength: 60 }, maxItems: 20, description: 'os passos dentro da tarefa, na ordem (ex.: ["Separar as caixas", "Desligar a luz"])' };
export type PassoDaTarefa = { id: string; t: string; done: boolean; [k: string]: unknown };
/** Os passos pedidos; o passo de mesmo nome que já existia fica como estava (feito, cômodo). [] = sem passos (null). */
export function lerPassos(v: unknown, antes: PassoDaTarefa[] = []): PassoDaTarefa[] | null | Erro {
  if (!Array.isArray(v)) return { erro: 'passos: a lista dos passos, cada um com até 60 letras.' };
  if (v.length > 20) return { erro: 'No máximo 20 passos.' };
  const out: PassoDaTarefa[] = [];
  for (const x of v) {
    // o Desfazer manda os passos inteiros de antes ({ id, t, done… }): voltam exatamente como estavam
    if (x && typeof x === 'object' && !Array.isArray(x) && typeof (x as Json).id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test((x as Json).id as string)) {
      const t0 = texto((x as Json).t, 60);
      if (!t0) return { erro: 'Cada passo tem de 1 a 60 letras.' };
      out.push({ ...(x as PassoDaTarefa), t: t0, done: (x as Json).done === true });
      continue;
    }
    const t = texto(x, 60);
    if (!t) return { erro: 'Cada passo tem de 1 a 60 letras.' };
    if (out.some(p => normalizar(p.t) === normalizar(t))) continue;
    const ja = antes.find(p => normalizar(String(p.t ?? '')) === normalizar(t) && !out.includes(p));
    out.push(ja ? { ...ja, t } : { id: crypto.randomUUID().replace(/-/g, '').slice(0, 8), t, done: false });
  }
  return out.length ? out : null;
}
const COMODO = { type: 'string', maxLength: 40, description: 'o cômodo da casa, pelo nome (ex.: Cozinha, Banheiro; a lista está em ver_perfil)' };
export const DIVIDIR = {
  type: 'object',
  properties: {
    modo: { type: 'string', enum: ['igual', 'valor', 'porcentagem'] },
    partes: {
      type: 'array', maxItems: 6,
      items: { type: 'object', properties: { quem: { type: 'string', maxLength: 60 }, valor: { type: 'number', minimum: 0, maximum: 999999.99 } }, required: ['quem'], additionalProperties: false },
      description: 'cada morador que entra na divisão; valor em reais (modo valor) ou em % (modo porcentagem); [] tira a divisão',
    },
  },
  required: ['modo', 'partes'],
  additionalProperties: false,
};
const REVEZAR = {
  type: 'array', items: { type: 'string', maxLength: 60 }, minItems: 2, maxItems: 6,
  description: 'nomes de quem reveza, na ordem (o primeiro começa, ou quem_faz se estiver na lista); só em tarefa que repete',
};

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
    description:
      'Cria uma tarefa no Homya. Por padrão só a pessoa vê (só minha); com so_minha=false a casa toda vê. Tarefa da casa pode ter quem faz ' +
      '(quem_faz, o nome de quem mora na casa) ou revezar entre moradores (revezar, só se repete: a vez passa ao próximo a cada vez que é feita).',
    inputSchema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', maxLength: 80 },
        dia: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' },
        hora: { type: 'string', description: 'HH:MM, opcional' },
        repetir_a_cada_dias: { type: 'integer', minimum: 1, maximum: 90 },
        so_minha: { type: 'boolean', default: true },
        quem_faz: QUEM_FAZ,
        revezar: REVEZAR,
        comodo: COMODO,
        passos: PASSOS,
        minutos: { type: 'integer', minimum: 1, maximum: 240, description: 'quanto tempo leva uma vez, em minutos (estimativa; o cartão mostra, o Homya não guarda)' },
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
    description: 'Põe um compromisso na agenda do Homya (consulta, reunião, aniversário). Por padrão só a pessoa vê. Aniversário e data especial: todo_ano=true, que repete no mesmo dia todo ano (dia = a próxima vez que cai).',
    inputSchema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', maxLength: 80 },
        dia: { type: 'string', description: 'AAAA-MM-DD' },
        hora: { type: 'string', description: 'HH:MM, opcional' },
        hora_fim: { type: 'string', description: 'HH:MM, opcional' },
        local: { type: 'string', maxLength: 120 },
        so_minha: { type: 'boolean', default: true },
        todo_ano: { type: 'boolean', default: false, description: 'true = repete todo ano no mesmo dia (aniversário)' },
      },
      required: ['titulo', 'dia'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'adicionar_compras',
    title: 'Adicionar à lista de compras',
    description: 'Acrescenta itens à lista de compras da casa (a casa toda vê). Até 20 itens por vez; não repete o que já está na lista. Use o nome como a casa já compra (ver_precos): assim o app mostra o preço da última vez.',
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
    description: 'Procura uma palavra nas tarefas abertas, compromissos, anotações, lista de compras, hábitos, metas, projetos, contas, gastos, receitas, pets, filmes e recados do mural. Para ver tudo de um achado: ver_detalhe.',
    inputSchema: { type: 'object', properties: { texto: { type: 'string', minLength: 2, maxLength: 60 } }, required: ['texto'], additionalProperties: false },
    outputSchema: obj({ texto: S, achados: lista(obj({ tipo: S, id: S, titulo: S, dia: SN })) }, ['texto', 'achados']),
    annotations: LEITURA,
  },
  {
    name: 'ver_habitos',
    title: 'Ver hábitos',
    description: 'Os hábitos ativos (treino, água, sono, estudo, leitura...) com o alvo e o que a pessoa registrou nos últimos 7 dias. Só leitura.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: obj({ habitos: lista(obj({ id: S, titulo: S, tipo: S, alvo: NN, unidade: SN, periodo: SN, registros_7_dias: N, soma_7_dias: N, ultimo_registro: SN, pausado: B, pausado_ate: SN })) }, ['habitos']),
    annotations: LEITURA,
  },
  {
    name: 'ver_metas',
    title: 'Ver metas',
    description: 'As metas, os objetivos de dinheiro (guardar, quitar dívida) e os projetos ativos ou pausados, com o alvo, o prazo e quanto já foi. Só leitura.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: obj({ metas: lista(obj({ id: S, titulo: S, tipo: S, alvo: NN, unidade: SN, prazo: SN, feito: NN, etapas: NN, pausada: B })) }, ['metas']),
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
    description:
      'Muda título, data, hora, repetição, quem vê, quem faz ou o revezamento de uma tarefa que a pessoa criou. Para dividir as tarefas da casa, ' +
      'mande uma edição por tarefa com quem_faz (ou revezar, nas que repetem). Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        tarefa_id: { type: 'string' },
        titulo: { type: 'string', maxLength: 80 },
        dia: { type: 'string', description: 'AAAA-MM-DD' },
        hora: { type: 'string', description: 'HH:MM; "" tira a hora' },
        repetir_a_cada_dias: { type: 'integer', minimum: 0, maximum: 90, description: '0 = não repete mais' },
        so_minha: { type: 'boolean' },
        quem_faz: { ...QUEM_FAZ, description: QUEM_FAZ.description + '; "" = sem responsável' },
        revezar: { ...REVEZAR, minItems: 0, description: REVEZAR.description + '; [] tira o revezamento' },
        comodo: { ...COMODO, description: COMODO.description + '; "" tira o cômodo' },
        passos: { ...PASSOS, description: PASSOS.description + "; a lista inteira, como fica; [] tira os passos" },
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

/* o enxugamento (Gus 27/12/2026, DEC-M-249): o mural, os pets, o Em casa do Mercado da casa, os objetivos, o pausar e o fechar o dia
   saíram do app, então saem da Mya e do conector; os dados ficam no banco. O Para assistir VOLTA (o Gus decidiu que é da casa) */
export const SAIU_DO_HOMYA = new Set([
  'ver_mural', 'escrever_no_mural', 'apagar_do_mural',
  'ver_pets', 'salvar_pet', 'criar_cuidado_do_pet', 'cuidado_do_pet_feito', 'comprei_racao', 'apagar_pet',
  'ver_em_casa', 'mudar_em_casa', 'criar_meta', 'ver_metas', 'pausar_dias', 'fechar_o_dia',
]);
export const SAIU = 'Isso saiu do Homya, que ficou só com o essencial da casa: contas e gastos, tarefas, compras e quem mora. Os dados antigos continuam guardados.';

/* O Homya é só da casa (Gus, 22/12/2026, DEC-M-228): hábitos, treino, dieta, remédios, rotina pessoal e escala, carro e planos pessoais
   vão para o app pessoal (Nivo). Os blocos deles saem do conector e da Mya; os dados ficam no banco. */
export const FORA_DO_HOMYA = new Set([
  'ver_habitos', 'editar_habito', 'pausar_habito', 'apagar_habito', 'anotar_habito', 'criar_habito', 'fazer_junto',
  'ver_treino_e_dieta', 'montar_treino', 'montar_dieta', 'anotar_treino', 'anotar_comida',
  'ver_remedios', 'criar_remedio', 'parar_remedio', 'retomar_remedio', 'apagar_remedio',
  'ver_carro', 'abastecer', 'apagar_abastecimento', 'ver_rotina', 'montar_escala', 'mudar_dia_da_rotina',
  'ver_planos_pessoais', 'mudar_plano_pessoal',
  // o dinheiro só da pessoa (bolsos e dívidas) também sai (Gus, 22/12: "no Homya tudo será compartilhado")
  'ver_bolsos', 'mudar_bolso', 'ver_dividas', 'mudar_divida',
  // o salário é de cada um e foi para o Nivo; na casa conta quanto cada um põe (mudar_quanto_ponho, Gus 24/12/2026, DEC-M-231)
  'mudar_renda',
  ...SAIU_DO_HOMYA,
]);
export const NO_NIVO = 'Isso não fica mais no Homya, que agora é só da casa e tudo nele é compartilhado: o que é só da pessoa (hábitos, saúde, rotina, carro, dinheiro pessoal) vai para o Nivo, o app pessoal.';
/* No Homya tudo é compartilhado (Gus, 22/12/2026, DEC-M-228): nada nasce "só meu". O que cria nasce da casa (so_minha=false,
   da_casa=true); o que muda não troca quem vê. A IA nem vê os campos (semCamposDeQuemVe). */
const CRIA_ALGO = /^(criar|anotar|adicionar|salvar|registrar|repetir)(_|$)/;
export function soDaCasa(nome: string, a: Json): Json {
  const r: Json = { ...a };
  const cria = CRIA_ALGO.test(nome);
  if ('so_minha' in r || cria) { delete r.so_minha; if (cria) r.so_minha = false; }
  if ('da_casa' in r || cria) { delete r.da_casa; if (cria) r.da_casa = true; }
  return r;
}
export function semCamposDeQuemVe(schema: Json): Json {
  const p = schema.properties as Json | undefined;
  if (p) { delete p.so_minha; delete p.da_casa; }
  return schema;
}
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

export type Morador = { user_id: string; nome: string };
export type Comodo = { id: string; n: string };
/* os cômodos de fábrica do app (regras/casa.ts), quando a casa não mexeu na lista */
export const COMODOS_PADRAO: Comodo[] = [
  { id: 'cozinha', n: 'Cozinha' }, { id: 'sala', n: 'Sala' }, { id: 'banheiro', n: 'Banheiro' },
  { id: 'quartos', n: 'Quartos' }, { id: 'servico', n: 'Área de serviço' }, { id: 'varanda', n: 'Varanda' },
];
export const comodosDaCasa = (rooms: unknown): Comodo[] =>
  Array.isArray(rooms)
    ? rooms.filter(r => r && typeof r === 'object' && typeof (r as Json).id === 'string').map(r => ({ id: String((r as Json).id), n: String((r as Json).n ?? (r as Json).id) }))
    : COMODOS_PADRAO;
/** O cômodo pedido, pelo nome (sem acento nem maiúscula) ou pelo id; "" = tirar. */
export function lerComodo(v: unknown, comodos: Comodo[]): string | null | Erro {
  if (v === '') return null;
  const k = typeof v === 'string' ? normalizar(v) : '';
  const c = k ? comodos.find(x => normalizar(x.n) === k || x.id === v) ?? comodos.find(x => normalizar(x.n).startsWith(k) || k.startsWith(normalizar(x.n))) : undefined;
  return c ? c.id : { erro: `Cômodo não encontrado. Os da casa: ${comodos.map(x => x.n).join(', ')}.` };
}
export const nomeDoComodo = (id: unknown, comodos: Comodo[]) => (typeof id === 'string' ? comodos.find(x => x.id === id)?.n ?? null : null);

export type NovaTarefa = { titulo: string; dia: string; hora: string | null; repetir: number | null; soMinha: boolean; quem?: string | null; revezar?: string[] | null; comodo?: string | null; passos?: PassoDaTarefa[] | null };
export function lerNovaTarefa(a: Json, hoje: string, moradores: Morador[] = [], eu = '', comodos: Comodo[] = COMODOS_PADRAO): NovaTarefa | Erro {
  const titulo = texto(a.titulo, 80);
  if (!titulo) return { erro: 'Dê um título de até 80 letras.' };
  const dia = opcional(a.dia, ehDia), hora = opcional(a.hora, ehHora);
  if (ehErro(dia)) return { erro: 'Dia no formato AAAA-MM-DD.' };
  if (ehErro(hora)) return { erro: 'Hora no formato HH:MM.' };
  const r = a.repetir_a_cada_dias;
  if (r !== undefined && r !== null && !(Number.isInteger(r) && (r as number) >= 1 && (r as number) <= 90)) return { erro: 'Repetir: de 1 a 90 dias.' };
  const repetir = (r as number | undefined) ?? null;
  const vez = lerVez(a, moradores, eu, !!repetir);
  if (ehErro(vez)) return vez;
  /* quem faz ou revezar já dizem que é da casa; "só minha" com alguém fazendo seria uma contradição */
  if (vez && a.so_minha === true && (vez.rot || vez.quem)) return { erro: 'Tarefa só sua não tem quem faz nem revezamento: mande so_minha=false.' };
  const comodo = a.comodo === undefined || a.comodo === null || a.comodo === '' ? null : lerComodo(a.comodo, comodos);
  if (ehErro(comodo)) return comodo;
  /* tarefa com cômodo é da casa (a limpeza da sala não é "só minha"), a não ser que venha so_minha=true de propósito: quem mora
     sozinho(a) ficava sem pontos na Liga, porque a tarefa "Só eu" não conta (Gus 21/12/2026: "quem mora sozinho não pontua na liga?") */
  const soMinha = vez ? false : comodo ? a.so_minha === true : a.so_minha !== false;
  const passos = a.passos === undefined || a.passos === null ? null : lerPassos(a.passos);
  if (ehErro(passos)) return passos;
  return { titulo, dia: dia ?? hoje, hora: hora ?? null, repetir, soMinha, quem: vez?.quem ?? null, revezar: vez?.rot ?? null, comodo, passos };
}

/** quem_faz e revezar (os dois opcionais): de quem é a vez e a ordem do revezamento, em user_id. null = nada pedido. */
function lerVez(a: Json, moradores: Morador[], eu: string, repete: boolean): { quem: string | null; rot: string[] | null } | null | Erro {
  const temQuem = a.quem_faz !== undefined && a.quem_faz !== null && a.quem_faz !== '';
  const temRot = Array.isArray(a.revezar) && a.revezar.length > 0;
  if (a.revezar !== undefined && a.revezar !== null && !Array.isArray(a.revezar)) return { erro: 'revezar: a lista de nomes, na ordem.' };
  if (!temQuem && !temRot) return null;
  let quem: string | null = null;
  if (temQuem) {
    const q = lerQuem(a.quem_faz, moradores, eu, 'quem_faz');
    if (ehErro(q)) return q;
    quem = q;
  }
  if (!temRot) return { quem, rot: null };
  if (!repete) return { erro: 'Revezar só vale em tarefa que repete (repetir_a_cada_dias).' };
  const rot: string[] = [];
  for (const n of a.revezar as unknown[]) {
    const q = lerQuem(n, moradores, eu, 'revezar');
    if (ehErro(q)) return q;
    if (!q) return { erro: 'revezar: só nomes de quem mora na casa.' };
    if (!rot.includes(q)) rot.push(q);
  }
  if (rot.length < 2) return { erro: 'Revezar pede pelo menos duas pessoas diferentes.' };
  if (rot.length > 6) return { erro: 'Revezar: no máximo 6 pessoas.' };
  return { quem: quem && rot.includes(quem) ? quem : rot[0], rot }; // o revezamento começa pela primeira da ordem, como no app
}

export type NovoCompromisso = { titulo: string; dia: string; hora: string | null; fim: string | null; local: string | null; soMinha: boolean; todoAno: boolean };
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
  return { titulo, dia: a.dia, hora: hora ?? null, fim: fim ?? null, local, soMinha: a.so_minha !== false, todoAno: a.todo_ano === true };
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
  assigned_to: t.soMinha ? null : t.quem ?? null, // "só minha" fica sem responsável, como no app (colunasDe)
  opts: !t.soMinha && t.revezar ? { r: t.revezar, ...(t.comodo ? { c: t.comodo } : {}) } : t.comodo ? { c: t.comodo } : null,
  ...(t.passos?.length ? { subtasks: t.passos } : {}),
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
  yearly: c.todoAno, // aniversário: o app e o compromissoNoDia repetem no mesmo dia todo ano (teste de 10/12/2026)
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

export const linhaNota = (t: string, casa: string, eu: string) => ({ household_id: casa, body: t, private: false, created_by: eu });

/* ---------- respostas ---------- */

type TarefaLida = { id: string; title: string; due_date: string; due_time: string | null; private: boolean | null; recurrence_days: number | null };
type CompromissoLido = { id: string; title: string; on_day: string; at_time: string | null; end_time: string | null; place: string | null; yearly?: boolean | null; end_day?: string | null };
type CompraLida = { title: string; quantity: string | null };

const hm = (t: string | null) => (t ? t.slice(0, 5) : null);
/** AAAA-MM-DD → DD/MM, para as respostas e o registro. */
export const dm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/** " (revezando: Ana, você)" quando a tarefa tem revezamento (opts.r), para a IA saber como está dividida. */
export function revezandoTexto(opts: unknown, q?: Quem): string {
  const r = opts && typeof opts === 'object' && Array.isArray((opts as { r?: unknown }).r) ? ((opts as { r: unknown[] }).r.filter(x => typeof x === 'string') as string[]) : [];
  return r.length >= 2 ? ` (revezando: ${r.map(u => (u === q?.eu ? 'você' : q?.nomes.get(u) ?? 'quem saiu')).join(', ')})` : '';
}

export function textoDoDia(dia: string, tarefas: (TarefaLida & { assigned_to?: string | null; opts?: unknown })[], compromissos: CompromissoLido[], compras: CompraLida[], q?: Quem): string {
  const ord = (a: TarefaLida, b: TarefaLida) => (a.due_date + (a.due_time ?? '99')).localeCompare(b.due_date + (b.due_time ?? '99'));
  const atrasadas = tarefas.filter(t => t.due_date < dia).sort(ord);
  const doDia = tarefas.filter(t => t.due_date === dia).sort(ord);
  const linhaT = (t: TarefaLida & { assigned_to?: string | null; opts?: unknown }) =>
    `- ${hm(t.due_time) ? hm(t.due_time) + ' ' : ''}${t.title}${t.due_date < dia ? ` (desde ${dm(t.due_date)})` : ''}${t.recurrence_days ? ` (repete a cada ${t.recurrence_days} d)` : ''}${t.private ? ' [só minha]' : q ? ` · ${responsavelDe(t, q)}${revezandoTexto(t.opts, q)}` : ''} · id ${t.id}`;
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

type Conta = { id: string; title: string; amount: number | null; due_day: number; variable: boolean | null; currency: string | null; assigned_to?: string | null; private?: boolean | null };
/** Quem paga a conta: o nome ("você" é a pessoa); a só sua é sua; a da casa sem responsável, null. */
const quemPaga = (c: Conta, q?: Quem): string | null =>
  c.private ? 'você' : !c.assigned_to ? null : c.assigned_to === q?.eu ? 'você' : q?.nomes.get(c.assigned_to) ?? 'outra pessoa da casa';
type Pagamento = { bill_id: string; amount: number; paid: boolean | null; left_unpaid?: boolean | null };
/** a deixada sem pagar no mês ("Deixar em outubro"): fica na lista, mas não falta pagar nem fica atrasada (deixada do app, pente fino da Finanças) */
const deixadas = (ps: Pagamento[]) => new Set(ps.filter(p => p.paid === false && !!p.left_unpaid).map(p => p.bill_id));
const reais = (v: number, moeda: string | null) =>
  (moeda && moeda !== 'BRL' ? moeda + ' ' : 'R$ ') + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function textoDasContas(mes: string, contas: Conta[], pagamentos: Pagamento[], q?: Quem): string {
  if (!contas.length) return `Nenhuma conta cadastrada para ${mes.slice(5, 7)}/${mes.slice(0, 4)}.`;
  const pago = new Map(pagamentos.filter(p => p.paid !== false).map(p => [p.bill_id, p]));
  const deix = deixadas(pagamentos);
  const linhas = [...contas]
    .sort((a, b) => a.due_day - b.due_day)
    .map(c => {
      const p = pago.get(c.id);
      const valor = p ? reais(Number(p.amount), c.currency) : c.amount !== null ? reais(Number(c.amount), c.currency) + (c.variable ? ' (varia)' : '') : 'sem valor';
      const quem = q ? quemPaga(c, q) : null;
      return `- dia ${String(c.due_day).padStart(2, '0')}: ${c.title}, ${valor}, ${p ? 'paga' : deix.has(c.id) ? 'deixada sem pagar' : 'a pagar'}${quem ? ` (paga: ${quem})` : ''}${q ? ` · id ${c.id}` : ''}`;
    });
  const falta = contas.filter(c => !pago.has(c.id) && !deix.has(c.id)).length;
  return `Contas de ${mes.slice(5, 7)}/${mes.slice(0, 4)} (${falta} a pagar):\n${linhas.join('\n')}`;
}

/** Comparar itens da lista sem diferença de maiúscula, acento ou espaço. */
export function normalizar(s: string): string {
  // \p{M} (marcas de acento) em vez do intervalo com escape: a publicação pelo MCP do Supabase altera o escape
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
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

type TarefaAntes = { private: boolean | null; recurrence_days: number | null; assigned_to?: string | null; opts?: Record<string, unknown> | null; subtasks?: PassoDaTarefa[] | null };
const nomeDe = (id: string, moradores: Morador[], eu: string) => (id === eu ? 'você' : moradores.find(m => m.user_id === id)?.nome ?? 'outra pessoa');

/** O que mudar numa tarefa (só os campos que vieram). Quem faz e revezar precisam de antes (a tarefa como está) e dos moradores. */
export function lerEdicaoTarefa(a: Json, antes?: TarefaAntes, moradores: Morador[] = [], eu = '', comodos: Comodo[] = COMODOS_PADRAO): { id: string; mudar: Json; resumo: string[] } | Erro {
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
  const pedeQuem = a.quem_faz !== undefined && a.quem_faz !== null, pedeRot = a.revezar !== undefined && a.revezar !== null;
  if (pedeQuem || pedeRot) {
    if (!antes) return { erro: 'Tarefa não encontrada.' };
    const repete = 'recurrence_days' in mudar ? !!mudar.recurrence_days : !!antes.recurrence_days;
    const vez = lerVez(a, moradores, eu, repete);
    if (ehErro(vez)) return vez;
    const opts = { ...(antes.opts ?? {}) };
    const rotAntes = Array.isArray(opts.r) ? (opts.r as string[]) : null;
    const tirarRot = () => { delete opts.r; delete opts.rj; };
    let quem: string | null;
    if (vez?.rot) {
      opts.r = vez.rot; delete opts.rj; // a ordem escolhida aqui vale no lugar do "revezar ao entrar"
      quem = vez.quem;
    } else if (pedeQuem) {
      quem = vez?.quem ?? null; // "" = sem responsável
      // sem ninguém, ou alguém de fora da ordem, fica sem revezamento (como no app); alguém da ordem só passa a vez para essa pessoa
      if (!quem || (rotAntes && !rotAntes.includes(quem))) tirarRot();
    } else quem = antes.assigned_to ?? null; // só tirou o revezamento: fica com quem estava
    if (pedeRot && !vez?.rot) tirarRot(); // revezar: [] tira o revezamento
    if (a._rj === true && !opts.r) opts.rj = true; // só o desfazer manda: volta o "revezar com quem entrar" das boas-vindas (v197)
    const soMinha = 'private' in mudar ? !!mudar.private : !!antes.private;
    if (soMinha && (quem || opts.r)) {
      if (a.so_minha === true) return { erro: 'Tarefa só sua não tem quem faz nem revezamento.' };
      mudar.private = false;
      if (!resumo.includes('a casa vê')) resumo.push('a casa vê');
    }
    mudar.assigned_to = ('private' in mudar ? mudar.private : antes.private) ? null : quem; // a só sua fica sem responsável, como no app
    mudar.opts = Object.keys(opts).length ? opts : null;
    if (vez?.rot) resumo.push(`revezando: ${vez.rot.map(u => nomeDe(u, moradores, eu)).join(', ')}`);
    else if (pedeRot) resumo.push('sem revezamento');
    if (pedeQuem && !vez?.rot) resumo.push(quem ? `quem faz: ${nomeDe(quem, moradores, eu)}` : 'sem responsável');
  }
  if (tem(a, 'comodo')) {
    if (!antes) return { erro: 'Tarefa não encontrada.' };
    const cm = lerComodo(a.comodo, comodos);
    if (ehErro(cm)) return cm;
    const opts = { ...(('opts' in mudar ? (mudar.opts as Record<string, unknown> | null) : antes.opts) ?? {}) }; // opts: null = o bloco de cima tirou tudo; não volta às antigas
    delete opts.cs; // a tarefa em vários cômodos passa a ficar só no pedido
    if (cm) opts.c = cm; else delete opts.c;
    mudar.opts = Object.keys(opts).length ? opts : null;
    resumo.push(cm ? `cômodo: ${nomeDoComodo(cm, comodos)}` : 'sem cômodo');
  }
  if (tem(a, 'passos')) {
    if (!antes) return { erro: 'Tarefa não encontrada.' };
    const ps = lerPassos(a.passos, Array.isArray(antes.subtasks) ? antes.subtasks : []);
    if (ehErro(ps)) return ps;
    mudar.subtasks = ps;
    resumo.push(ps ? `passos: ${ps.map(p => p.t).join(', ')}` : 'sem passos');
  }
  if (!resumo.length) return { erro: 'Diga o que mudar (titulo, dia, hora, repetir_a_cada_dias, so_minha, quem_faz, revezar, comodo ou passos).' };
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
/* o humor (mood) saiu do app (Gus 14/12/2026, DEC-M-200): os registros antigos ficam no banco, mas a Mya não os mostra nem mexe */
export const FORA_DOS_HABITOS = ['save', 'debt', 'steps', 'meta', 'rotina', 'mood'];
export const ehHabitoDoApp = (g: { kind: string }) => !FORA_DOS_HABITOS.includes(g.kind);
export const ehMeta = (g: { kind: string }) => ['meta', 'save', 'debt', 'steps'].includes(g.kind);
const TIPOS: Record<string, string> = {
  habit: 'hábito', count: 'contar vezes', number: 'peso e medidas', tasks: 'tarefas da casa', water: 'beber água', calm: 'respirar',
  cycle: 'ciclo menstrual', run: 'corrida', diet: 'dieta', study: 'estudo', quit: 'parar de…', read: 'leitura',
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

export function estruturaDasContas(mes: string, contas: Conta[], pagamentos: Pagamento[], q?: Quem) {
  const pago = new Map(pagamentos.filter(p => p.paid !== false).map(p => [p.bill_id, p]));
  const deix = deixadas(pagamentos);
  const lista = [...contas].sort((a, b) => a.due_day - b.due_day).map(c => {
    const p = pago.get(c.id);
    return { id: c.id, titulo: c.title, vence_dia: c.due_day, valor: p ? Number(p.amount) : c.amount === null ? null : Number(c.amount), moeda: c.currency ?? null, varia: !!c.variable, paga: !!p, deixada: !p && deix.has(c.id), quem_paga: quemPaga(c, q) };
  });
  return { mes: mes.slice(0, 7), contas: lista, a_pagar: lista.filter(c => !c.paga && !c.deixada).length };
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

/* ---------- rodada 3 (Gus, 04/12/2026, DEC-M-019): o dinheiro da casa ----------
   Ver gastos, pagar conta (o gatilho push_bill_paid do banco avisa a casa), criar e mudar conta (com quem paga), apagar conta sem
   pagamento, anotar e apagar gasto. Pagar, mudar e apagar pedem confirmado=true: mexem no mês e avisam a casa.
   As linhas seguem o app (salvarConta, pagarMes e anotarGasto em src/dados/dinheiro.ts), conferidas no teste. */

/** GASTO_TIPOS do app (src/dados/regras/dinheiro.ts): o tipo do gasto pelo nome. O teste confere que é a mesma lista. */
export const GASTO_TIPOS: [string, RegExp][] = [
  ['🍽️ Comer fora', /\b(ifood|restaurante|lanche|padaria|almo[çc]o|jantar|pizza|caf[eé]|bar\b|delivery|rappi|sorvete|a[çc]a[ií])/i],
  ['Mercado', /\b(supermercado|mercado(?! livre)|feira|hortifr|a[çc]ougue|sacol[ãa]o|atacad)/i],
  ['✈️ Viagem', /\b(viagem|hotel|pousada|airbnb|hospedagem|passagem a[ée]rea)/i],
  ['Transporte', /\b(uber|99\b|[ôo]nibus|metr[ôo]|gasolina|combust[íi]vel|estacionamento|ped[áa]gio|t[áa]xi|passagem)/i],
  ['Saúde', /\b(farm[áa]cia|rem[ée]dio|consulta|exame|dentista|drogaria|academia)/i],
  ['🏠 Casa', /\b(m[óo]ve(l|is)|reforma|conserto|encanador|eletricista|botij[ãa]o|g[áa]s\b|diarista|faxina|material de constru|leroy)/i],
  ['🐶 Pet', /\b(pet|ra[çc][ãa]o|veterin[áa]ri|banho e tosa|cobasi|petz)/i],
  ['💅 Beleza', /\b(cabel|sal[ãa]o|manicure|unha|barb(eiro|earia)|maquiagem|perfume|est[ée]tica|depila)/i],
  ['Educação', /\b(curso|apostila|material escolar|escola|faculdade|mensalidade)/i],
  ['🎁 Presentes', /\b(presente|anivers[áa]rio|lembrancinha)/i],
  ['🎉 Lazer', /\b(cinema|show|ingresso|festa|passeio|jogo|livro)/i],
  ['🛍️ Compras', /\b(roupa|sapato|t[êe]nis|loja|shopping|amazon|shopee|mercado livre)/i],
];
export const tipoDoGasto = (t: string) => GASTO_TIPOS.find(([, re]) => re.test(t))?.[0] ?? 'Outros';
export const TIPOS_DE_GASTO = [...GASTO_TIPOS.map(([t]) => t), 'Outros'];

/** O tipo da conta pelo nome, como o tipoDaConta do app (src/dados/regras/plano.ts: ADIVINHA). O teste confere que dá o mesmo. */
const CONTA_TIPOS: [RegExp, string][] = [
  [/^guardar\b|\b(poupan[çc]a|reserva de emerg)/i, 'Guardar'],
  [/\b(iptu|ipva|irpf|imposto|darf|das\b|mei\b|taxa do lixo|licenciamento)/i, 'Impostos'],
  [/\b(luz|energia|enel|light|cemig|copel|cpfl)/i, 'Energia'],
  [/(água|agua|cedae|sabesp|esgoto)/i, 'Água'],
  [/\b(internet|net|fibra|wi-?fi)\b/i, 'Internet'],
  [/\b(aluguel|condom[ií]nio|financiamento)/i, 'Moradia'],
  [/\b(netflix|spotify|disney|prime|max\b|globoplay|youtube)/i, 'Streaming'],
  [/\b(cart[ãa]o|fatura|nubank)/i, 'Cartão'],
  [/\b(celular|tim\b|vivo\b|claro\b)/i, 'Celular'],
  [/\b(plano de sa[úu]de|unimed|amil|farm[áa]cia)/i, 'Saúde'],
  [/\b(escola|faculdade|curso|mensalidade)/i, 'Educação'],
];
export const tipoDaConta = (t: string) => CONTA_TIPOS.find(([re]) => re.test(t || ''))?.[1] ?? null;

const VALOR = { type: 'number', exclusiveMinimum: 0, maximum: 999999.99, description: 'em reais, com centavos (ex.: 129.9)' };
FERRAMENTAS.push(
  {
    name: 'ver_gastos',
    title: 'Ver gastos do mês',
    description: 'Os gastos do dia a dia anotados no mês (da casa e os seus), com o total por tipo. Aceita uma busca por palavra. Só leitura.',
    inputSchema: {
      type: 'object',
      properties: { mes: { type: 'string', description: 'AAAA-MM; vazio = mês atual' }, busca: { type: 'string', maxLength: 60 } },
      additionalProperties: false,
    },
    outputSchema: obj(
      { mes: S, total: N, por_tipo: lista(obj({ tipo: S, total: N })), gastos: lista(obj({ id: S, titulo: S, valor: N, tipo: S, dia: S, da_casa: B, seu: B })) },
      ['mes', 'total', 'por_tipo', 'gastos'],
    ),
    annotations: LEITURA,
  },
  {
    name: 'pagar_conta',
    title: 'Marcar conta como paga',
    description: 'Marca a conta como paga no mês (por você, hoje). A casa recebe o aviso de que foi paga. Pegue o id em ver_contas. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: { conta_id: { type: 'string' }, mes: { type: 'string', description: 'AAAA-MM; vazio = mês atual' }, valor: { ...VALOR, description: 'o valor pago; vazio = o da conta' }, confirmado: CONFIRMADO },
      required: ['conta_id', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'desmarcar_conta',
    title: 'Desmarcar conta paga',
    description: 'Volta a conta para "a pagar" no mês (marcada como paga por engano). Pegue o id em ver_contas. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: { conta_id: { type: 'string' }, mes: { type: 'string', description: 'AAAA-MM; vazio = mês atual' }, confirmado: CONFIRMADO },
      required: ['conta_id', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'criar_conta',
    title: 'Criar conta',
    description:
      'Cria uma conta a pagar (aluguel, luz, internet, cartão). Por padrão repete todo mês. Com so_minha=false é da casa, e quem_paga diz o nome de quem paga (a pessoa recebe o lembrete). Conta que varia (luz, água): varia=true, e o valor é a estimativa.',
    inputSchema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', maxLength: 60 },
        valor: VALOR,
        dia_vencimento: { type: 'integer', minimum: 1, maximum: 31 },
        varia: { type: 'boolean', default: false },
        repete: { type: 'string', enum: ['todo_mes', 'uma_vez'], default: 'todo_mes' },
        mes: { type: 'string', description: 'AAAA-MM: o mês da conta (uma_vez) ou o primeiro mês (todo_mes); vazio = mês atual' },
        so_minha: { type: 'boolean', default: true },
        quem_paga: { type: 'string', maxLength: 60, description: 'nome de quem mora na casa, ou "eu"; só com so_minha=false' },
      },
      required: ['titulo', 'dia_vencimento'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'editar_conta',
    title: 'Mudar conta',
    description:
      'Muda o nome, o valor, o dia do vencimento, quem paga ("" tira o responsável) ou como a conta da casa é dividida entre os moradores ' +
      '(dividir: igual entre os nomes, ou o valor ou a porcentagem de cada um; partes vazias tira a divisão). Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        conta_id: { type: 'string' },
        titulo: { type: 'string', maxLength: 60 },
        valor: VALOR,
        dia_vencimento: { type: 'integer', minimum: 1, maximum: 31 },
        quem_paga: { type: 'string', maxLength: 60 },
        dividir: DIVIDIR,
        confirmado: CONFIRMADO,
      },
      required: ['conta_id', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'apagar_conta',
    title: 'Apagar conta',
    description: 'Apaga uma conta que nunca foi paga (a que já tem pagamento se encerra no app, para não perder o histórico). Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { conta_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['conta_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'anotar_gasto',
    title: 'Anotar gasto',
    description: 'Anota um gasto do dia a dia (padaria, farmácia, uber). Por padrão é só seu; com da_casa=true entra no gasto da casa. O tipo sai do nome se não vier.',
    inputSchema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', maxLength: 40 },
        valor: VALOR,
        dia: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' },
        tipo: { type: 'string', enum: TIPOS_DE_GASTO },
        da_casa: { type: 'boolean', default: false },
      },
      required: ['titulo', 'valor'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'apagar_gasto',
    title: 'Apagar gasto',
    description: 'Apaga um gasto que a pessoa anotou. Pegue o id em ver_gastos. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { gasto_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['gasto_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
);

/* ---------- rodada 3b (Gus, 04/12/2026, DEC-M-019): o plano do mês da casa ----------
   O mesmo households.money_plan de Finanças › Plano (src/dados/regras/plano.ts): a divisão da renda em Essencial, Desejos e Guardar,
   a parte de cada tipo e o limite por tipo; e a verba do mercado de Compras (households.market_budget). Vale para a casa toda. */
/** TIPOS_CONTA e PADRAO do app (src/dados/regras/plano.ts). O teste confere que são os mesmos. */
export const TIPOS_CONTA = ['Moradia', 'Energia', 'Água', 'Internet', 'Celular', 'Cartão', 'Streaming', 'Transporte', 'Saúde', 'Educação', 'Impostos', 'Guardar', 'Outros'];
export const PADRAO_PARTE: Record<string, 'n' | 'w' | 's'> = {
  Moradia: 'n', Energia: 'n', Água: 'n', Internet: 'n', Celular: 'n', Transporte: 'n', Saúde: 'n', Educação: 'n', Impostos: 'n', Mercado: 'n', Carro: 'n',
  'Sua parte da casa': 'n', Cartão: 'w', Streaming: 'w', Outros: 'w', Guardar: 's',
};
/** Como a janela do limite do app: Guardar é alvo e o mercado tem a verba dele. */
export const TIPOS_DO_LIMITE = [...new Set([...TIPOS_DE_GASTO, ...TIPOS_CONTA])].filter(t => t !== 'Guardar' && t !== 'Mercado');
export const TIPOS_DA_PARTE = [...new Set([...Object.keys(PADRAO_PARTE), ...TIPOS_DE_GASTO, ...TIPOS_CONTA])];
const PARTE_POR_NOME = { essencial: 'n', desejos: 'w', guardar: 's' } as const;
const NOME_DA_PARTE = { n: 'Essencial', w: 'Desejos', s: 'Guardar' } as const;
const PERIODO_VERBA = { viagem: 'trip', semana: 'week', quinzena: 'fortnight', mes: 'month' } as const;
const NOME_DO_PERIODO: Record<string, string> = { viagem: 'ida ao mercado', semana: 'semana', quinzena: 'quinzena', mes: 'mês' };
const PCT = { type: 'integer', minimum: 0, maximum: 100 };
FERRAMENTAS.push(
  {
    name: 'ver_plano',
    title: 'Ver o plano do mês',
    description:
      'O plano do mês da casa (Finanças › Plano): a divisão da renda em Essencial, Desejos e Guardar, os tipos que mudaram de parte, os limites por tipo com o que já saiu no mês (contas pagas e gastos) e o limite do mercado (verba_mercado). Só leitura.',
    inputSchema: { type: 'object', properties: { mes: { type: 'string', description: 'AAAA-MM; vazio = mês atual' } }, additionalProperties: false },
    outputSchema: obj(
      {
        mes: S, dividir_renda: B, divisao: obj({ essencial: N, desejos: N, guardar: N }, ['essencial', 'desejos', 'guardar']),
        partes_mudadas: lista(obj({ tipo: S, parte: S })), limites: lista(obj({ tipo: S, limite: N, ja_saiu: N, sobra: N })),
        verba_mercado: NN, verba_periodo: SN,
      },
      ['mes', 'dividir_renda', 'divisao', 'partes_mudadas', 'limites', 'verba_mercado', 'verba_periodo'],
    ),
    annotations: LEITURA,
  },
  {
    name: 'mudar_plano',
    title: 'Mudar o plano do mês',
    description:
      'Muda o plano do mês da casa (vale para todos os meses e para a casa toda). Mande só o que muda: dividir_renda (false = sem plano, guarda a divisão); ' +
      'divisao em % (as três somam 100, ex.: 50/30/20); limite_tipo com limite_valor por mês (0 tira o limite); parte_tipo com parte (em que parte o tipo entra); ' +
      'verba_mercado (o limite do mercado; 0 tira o limite) com verba_periodo. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        dividir_renda: { type: 'boolean' },
        divisao: { type: 'object', properties: { essencial: PCT, desejos: PCT, guardar: PCT }, required: ['essencial', 'desejos', 'guardar'], additionalProperties: false },
        limite_tipo: { type: 'string', enum: TIPOS_DO_LIMITE },
        limite_valor: { type: 'number', minimum: 0, maximum: 999999.99, description: 'em reais por mês; 0 tira o limite' },
        parte_tipo: { type: 'string', enum: TIPOS_DA_PARTE },
        parte: { type: 'string', enum: Object.keys(PARTE_POR_NOME) },
        verba_mercado: { type: 'number', minimum: 0, maximum: 999999.99, description: 'o limite do mercado, em reais; 0 tira o limite' },
        verba_periodo: { type: 'string', enum: Object.keys(PERIODO_VERBA), default: 'mes' },
        confirmado: CONFIRMADO,
      },
      required: ['confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
);
/* ---------- memória de preferências (Gus 04/12, DEC-M-026; banco da v190, liberado pela v193) ----------
   O que a pessoa conta de duradouro sobre ela ("não como carne", "trabalho em casa às terças", "tenho um gato"), só dela, até 300
   itens. A IA só guarda pelo cartão (Aplicar) e a pessoa vê, pede para esquecer e apaga; excluir a conta apaga tudo. Nada de saúde
   que ela não disse, senha, documento ou dado de outra pessoa. */
export const CATEGORIAS_MEMORIA = ['rotina', 'preferencia', 'restricao', 'objetivo', 'recurso', 'outro'] as const;
export type Memoria = { categoria: string; chave: string; valor: string };

FERRAMENTAS.push(
  {
    name: 'ver_memoria',
    title: 'Ver o que a IA lembra',
    description: 'O que a pessoa pediu para a IA lembrar sobre ela (gostos, restrições, rotina, o que tem em casa). Só leitura.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: obj({ memoria: lista(obj({ id: S, categoria: S, assunto: S, o_que: S })) }, ['memoria']),
    annotations: LEITURA,
  },
  {
    name: 'lembrar',
    title: 'Lembrar de algo sobre a pessoa',
    description:
      'Guarda algo duradouro que a pessoa contou sobre ela, para usar nos próximos pedidos (ex.: assunto "carne", o_que "não come carne vermelha"). ' +
      'Proponha só o que ela disse; nunca saúde que ela não contou, senha, documento ou dado de outra pessoa. Mesmo assunto e categoria: troca o que estava.',
    inputSchema: {
      type: 'object',
      properties: {
        categoria: { type: 'string', enum: [...CATEGORIAS_MEMORIA] },
        assunto: { type: 'string', maxLength: 60, description: 'curto, para achar depois' },
        o_que: { type: 'string', maxLength: 280 },
      },
      required: ['categoria', 'assunto', 'o_que'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'esquecer',
    title: 'Esquecer algo',
    description: 'Apaga algo que a IA lembrava (o id vem de ver_memoria ou do contexto).',
    inputSchema: { type: 'object', properties: { memoria_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['memoria_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
);

for (const f of FERRAMENTAS) if (f.name !== 'ver_casas') (f.inputSchema.properties as Json).casa ??= CAMPO_CASA;
for (const f of FERRAMENTAS) NOMES.add(f.name);
FERRAMENTAS.find(f => f.name === 'ver_contas')!.outputSchema = obj(
  { mes: S, contas: lista(obj({ id: S, titulo: S, vence_dia: N, valor: NN, moeda: SN, varia: B, paga: B, deixada: B, quem_paga: SN })), a_pagar: N },
  ['mes', 'contas', 'a_pagar'],
);

const ehValor = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0 && v < 1_000_000;
const centavos = (v: number) => Math.round(v * 100) / 100;

/** Quem paga (ou quem faz): o nome de quem mora na casa (sem acento e maiúscula), "eu"/"você" = a pessoa; "" = ninguém.
 *  O id de quem mora também vale (o desfazer do chat volta para a pessoa exata, mesmo com dois nomes parecidos). */
export function lerQuem(v: unknown, moradores: { user_id: string; nome: string }[], eu: string, campo = 'quem_paga'): string | null | Erro {
  if (v === '' || v === null) return null;
  const id = lerId(v);
  if (id && (id === eu || moradores.some(m => m.user_id === id))) return id;
  const nome = texto(v, 60);
  if (!nome) return { erro: `${campo}: o nome de quem mora na casa.` };
  const k = normalizar(nome);
  if (['eu', 'voce', 'mim', 'eu mesmo', 'eu mesma'].includes(k)) return eu;
  const achados = moradores.filter(m => normalizar(m.nome) === k || normalizar(m.nome).split(' ')[0] === k);
  if (achados.length === 1) return achados[0].user_id;
  return { erro: `Não achei uma pessoa só com o nome "${nome}" na casa. Moram: ${moradores.map(m => m.nome).join(', ')}.` };
}

export type NovaConta = { titulo: string; valor: number | null; dia: number; varia: boolean; todoMes: boolean; mes: string; soMinha: boolean; quem: string | null };
export function lerNovaConta(a: Json, hoje: string, moradores: { user_id: string; nome: string }[], eu: string): NovaConta | Erro {
  const titulo = texto(a.titulo, 60);
  if (!titulo) return { erro: 'Dê um nome de até 60 letras.' };
  const dia = a.dia_vencimento;
  if (!(Number.isInteger(dia) && (dia as number) >= 1 && (dia as number) <= 31)) return { erro: 'dia_vencimento: de 1 a 31.' };
  if (a.valor !== undefined && a.valor !== null && !ehValor(a.valor)) return { erro: 'Valor em reais, maior que zero.' };
  if (a.repete !== undefined && a.repete !== 'todo_mes' && a.repete !== 'uma_vez') return { erro: 'repete: todo_mes ou uma_vez.' };
  const mes = lerMes(a.mes, hoje);
  if (!mes) return { erro: 'Mês no formato AAAA-MM.' };
  const soMinha = a.so_minha !== false;
  let quem: string | null = null;
  if (a.quem_paga !== undefined && a.quem_paga !== null && a.quem_paga !== '') {
    if (soMinha) return { erro: 'Quem paga só vale na conta da casa (so_minha=false).' };
    const q = lerQuem(a.quem_paga, moradores, eu);
    if (ehErro(q)) return q;
    quem = q;
  }
  return { titulo, valor: a.valor === undefined || a.valor === null ? null : centavos(a.valor as number), dia: dia as number, varia: a.varia === true, todoMes: a.repete !== 'uma_vez', mes, soMinha, quem };
}

/** A linha de bills como o salvarConta do app grava (sem moeda, divisão, bolso nem parcelas). */
export const linhaConta = (c: NovaConta, casa: string, eu: string) => ({
  household_id: casa,
  title: c.titulo,
  private: c.soMinha,
  amount: c.valor,
  variable: c.varia,
  due_day: c.dia,
  recurring: c.todoMes,
  month: c.todoMes ? null : c.mes,
  installments: null,
  start_month: c.todoMes ? c.mes : null,
  assigned_to: c.soMinha ? null : c.quem,
  category: tipoDaConta(c.titulo),
  currency: null,
  active: true,
  created_by: eu,
});

/** O que mudar numa conta (só os campos que vieram). */
/* dividir a conta da casa (Gus 08/12/2026: o que a IA não fazia): o mesmo bills.split do app, { mode: eq | val | pct, parts: [{ u, v }] } */
export type DivisaoConta = { mode: 'eq' | 'val' | 'pct'; parts: { u: string; v: number | null }[] };
const MODO_DIVISAO = { igual: 'eq', valor: 'val', porcentagem: 'pct' } as const;
export const MODO_DIVISAO_DE: Record<string, string> = { eq: 'igual', val: 'valor', pct: 'porcentagem' };
/** A divisão pedida, em user_id; null = tirar a divisão. */
export function lerDivisao(v: unknown, moradores: { user_id: string; nome: string }[], eu: string): DivisaoConta | null | Erro {
  const d = (v && typeof v === 'object' ? v : {}) as Json;
  const mode = MODO_DIVISAO[d.modo as keyof typeof MODO_DIVISAO];
  if (!mode || !Array.isArray(d.partes)) return { erro: 'dividir: modo (igual, valor ou porcentagem) e partes.' };
  if (!d.partes.length) return null;
  const parts: { u: string; v: number | null }[] = [];
  for (const p of d.partes as Json[]) {
    const u = lerQuem(p?.quem, moradores as Morador[], eu, 'dividir');
    if (ehErro(u)) return u;
    if (!u) return { erro: 'dividir: só nomes de quem mora na casa.' };
    if (parts.some(x => x.u === u)) continue;
    const val = p?.valor;
    if (mode !== 'eq' && !(typeof val === 'number' && Number.isFinite(val) && val >= 0)) return { erro: `dividir: diga o ${mode === 'pct' ? '% ' : 'valor '}de cada um.` };
    parts.push({ u, v: mode === 'eq' ? null : mode === 'pct' ? Math.round((val as number) * 100) / 100 : centavos(val as number) });
  }
  if (parts.length < 2) return { erro: 'dividir: pelo menos duas pessoas.' };
  if (mode === 'pct' && Math.abs(parts.reduce((t, p) => t + (p.v ?? 0), 0) - 100) > 0.01) return { erro: 'dividir: as porcentagens somam 100.' }; // mesma folga do Dividir.tsx
  return { mode, parts };
}

export function lerEdicaoConta(a: Json, antes: { private: boolean | null }, moradores: { user_id: string; nome: string }[], eu: string): { id: string; mudar: Json; resumo: string[] } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  const id = lerId(a.conta_id);
  if (!id) return { erro: 'conta_id inválido: pegue o id em ver_contas.' };
  const mudar: Json = {}, resumo: string[] = [];
  if (tem(a, 'titulo')) {
    const t = texto(a.titulo, 60);
    if (!t) return { erro: 'Nome de até 60 letras.' };
    mudar.title = t; resumo.push(`nome "${t}"`);
  }
  if (tem(a, 'valor')) {
    if (!ehValor(a.valor)) return { erro: 'Valor em reais, maior que zero.' };
    mudar.amount = centavos(a.valor); resumo.push(`valor ${reais(mudar.amount as number, null)}`);
  }
  if (tem(a, 'dia_vencimento')) {
    const d = a.dia_vencimento;
    if (!(Number.isInteger(d) && (d as number) >= 1 && (d as number) <= 31)) return { erro: 'dia_vencimento: de 1 a 31.' };
    mudar.due_day = d; resumo.push(`vence dia ${d}`);
  }
  if (a.quem_paga !== undefined) {
    if (antes.private) return { erro: 'Quem paga só vale na conta da casa.' };
    const q = lerQuem(a.quem_paga, moradores, eu);
    if (ehErro(q)) return q;
    mudar.assigned_to = q; resumo.push(q ? `paga: ${q === eu ? 'você' : moradores.find(m => m.user_id === q)?.nome ?? 'outra pessoa'}` : 'sem quem paga');
  }
  if (a.dividir !== undefined && a.dividir !== null) {
    if (antes.private) return { erro: 'Só a conta da casa se divide.' };
    const sp = lerDivisao(a.dividir, moradores, eu);
    if (ehErro(sp)) return sp;
    mudar.split = sp;
    const nome = (u: string) => (u === eu ? 'você' : moradores.find(m => m.user_id === u)?.nome ?? 'outra pessoa');
    resumo.push(!sp ? 'sem divisão' : sp.mode === 'eq' ? `dividida igual: ${sp.parts.map(p => nome(p.u)).join(', ')}` : `dividida: ${sp.parts.map(p => `${nome(p.u)} ${sp.mode === 'pct' ? `${p.v}%` : reais(p.v ?? 0, null)}`).join(', ')}`);
  }
  if (!resumo.length) return { erro: 'Diga o que mudar (titulo, valor, dia_vencimento, quem_paga ou dividir).' };
  return { id, mudar, resumo };
}

/** pagar_conta: a conta, o mês (AAAA-MM-01) e o valor (o pedido, senão o da conta). */
export function lerPagar(a: Json, hoje: string): { id: string; mes: string; valor: number | null } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  const id = lerId(a.conta_id);
  if (!id) return { erro: 'conta_id inválido: pegue o id em ver_contas.' };
  const mes = lerMes(a.mes, hoje);
  if (!mes) return { erro: 'Mês no formato AAAA-MM.' };
  if (a.valor !== undefined && a.valor !== null && !ehValor(a.valor)) return { erro: 'Valor em reais, maior que zero.' };
  return { id, mes, valor: a.valor === undefined || a.valor === null ? null : centavos(a.valor as number) };
}

export type NovoGasto = { titulo: string; valor: number; dia: string; tipo: string; daCasa: boolean };
export function lerNovoGasto(a: Json, hoje: string): NovoGasto | Erro {
  const titulo = texto(a.titulo, 40);
  if (!titulo) return { erro: 'Dê um nome de até 40 letras.' };
  if (!ehValor(a.valor)) return { erro: 'Valor em reais, maior que zero.' };
  const dia = lerDia(a.dia, hoje);
  if (!dia) return { erro: 'Dia no formato AAAA-MM-DD.' };
  if (a.tipo !== undefined && !TIPOS_DE_GASTO.includes(a.tipo as string)) return { erro: `tipo: um de ${TIPOS_DE_GASTO.join(', ')}.` };
  return { titulo, valor: centavos(a.valor), dia, tipo: (a.tipo as string | undefined) ?? tipoDoGasto(titulo), daCasa: a.da_casa === true };
}
/** A linha de expenses como o anotarGasto do app grava: quem anota é quem pagou. */
export const linhaGasto = (g: NovoGasto, casa: string, eu: string) => ({
  household_id: casa, user_id: eu, title: g.titulo, amount: g.valor, category: g.tipo, day: g.dia, private: !g.daCasa, bill_id: null,
});

/** ver_gastos: total e por tipo (o maior primeiro). */
export function estruturaDosGastos(mes: string, gastos: { id: string; title: string; amount: number; category: string | null; day: string; private: boolean; user_id: string }[], eu: string) {
  const lista = [...gastos].sort((a, b) => String(b.day).localeCompare(String(a.day))).map(g => ({
    id: g.id, titulo: g.title, valor: Number(g.amount), tipo: g.category || tipoDoGasto(g.title), dia: String(g.day).slice(0, 10), da_casa: !g.private, seu: g.user_id === eu,
  }));
  const por = new Map<string, number>();
  for (const g of lista) por.set(g.tipo, centavos((por.get(g.tipo) ?? 0) + g.valor));
  return {
    mes: mes.slice(0, 7),
    total: centavos(lista.reduce((s, g) => s + g.valor, 0)),
    por_tipo: [...por].map(([tipo, total]) => ({ tipo, total })).sort((a, b) => b.total - a.total),
    gastos: lista,
  };
}
export function textoDosGastos(s: ReturnType<typeof estruturaDosGastos>): string {
  const m = `${s.mes.slice(5, 7)}/${s.mes.slice(0, 4)}`;
  if (!s.gastos.length) return `Nenhum gasto anotado em ${m}.`;
  return `Gastos de ${m}: ${reais(s.total, null)} em ${s.gastos.length}.\nPor tipo: ${s.por_tipo.map(p => `${p.tipo} ${reais(p.total, null)}`).join('; ')}.\n` +
    s.gastos.slice(0, 40).map(g => `- ${dm(g.dia)} ${g.titulo}, ${reais(g.valor, null)} (${g.tipo}${g.da_casa ? ', casa' : ''}) · id ${g.id}`).join('\n') +
    (s.gastos.length > 40 ? `\n(+${s.gastos.length - 40})` : '');
}

/* ---------- o plano do mês (rodada 3b) ---------- */
export type PlanoDinheiro = { p?: number[]; g?: Record<string, string>; l?: Record<string, number>; sem?: boolean; [k: string]: unknown };
export type Verba = { market_budget: number | null; market_budget_period: string | null };
const divisaoOk = (p: unknown): p is number[] =>
  Array.isArray(p) && p.length === 3 && p.every(x => Number.isInteger(x) && x >= 0 && x <= 100) && p[0] + p[1] + p[2] === 100;
export const divisaoDoPlano = (m: PlanoDinheiro | null | undefined) => (divisaoOk(m?.p) ? m!.p! : [50, 30, 20]);
/** A parte de um tipo: a escolhida, a do padrão ou, no tipo criado pela pessoa, Desejos (parteDoTipo do app). */
export function parteDoTipo(m: PlanoDinheiro | null | undefined, c: string): 'n' | 'w' | 's' {
  const g = m?.g && typeof m.g === 'object' ? m.g[c] : undefined;
  return g === 'n' || g === 'w' || g === 's' ? g : (PADRAO_PARTE[c] ?? 'w');
}
const limites = (m: PlanoDinheiro | null | undefined): Record<string, number> => (m?.l && typeof m.l === 'object' ? m.l : {});
const nomePeriodo = (p: string | null) => (Object.entries(PERIODO_VERBA).find(([, v]) => v === p)?.[0] ?? 'mes');

/** mudar_plano: o money_plan novo (o mesmo comDivisao, comSemPlano, comParte e comLimite do app) e a verba, só no que veio. */
export function lerMudarPlano(a: Json, antes: PlanoDinheiro | null, verba: Verba): { plano?: PlanoDinheiro; verba?: Verba; resumo: string[] } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  let m: PlanoDinheiro = { ...(antes ?? {}) };
  let mudouPlano = false;
  const resumo: string[] = [];
  if (a.divisao !== undefined) {
    const d = a.divisao as Json | null;
    const p = d && typeof d === 'object' ? [d.essencial, d.desejos, d.guardar] : null;
    if (!divisaoOk(p)) return { erro: 'divisao: essencial, desejos e guardar em % inteiros que somam 100.' };
    const { sem: _sem, ...resto } = m;
    m = { ...resto, p };
    mudouPlano = true;
    resumo.push(`divisão ${p.join('/')}`);
  }
  if (a.dividir_renda !== undefined) {
    if (typeof a.dividir_renda !== 'boolean') return { erro: 'dividir_renda: true ou false.' };
    if (a.dividir_renda) {
      const { sem: _sem, ...resto } = m;
      m = resto;
      resumo.push('dividir a renda');
    } else {
      m = { ...m, sem: true };
      resumo.push('sem dividir a renda');
    }
    mudouPlano = true;
  }
  if (a.limite_tipo !== undefined || a.limite_valor !== undefined) {
    const t = a.limite_tipo as string;
    if (!TIPOS_DO_LIMITE.includes(t)) return { erro: `limite_tipo: um de ${TIPOS_DO_LIMITE.join(', ')}.` };
    const v = a.limite_valor;
    if (!(typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1_000_000)) return { erro: 'limite_valor: em reais por mês (0 tira o limite).' };
    const l = { ...limites(m) };
    if (v > 0) l[t] = centavos(v);
    else delete l[t];
    m = { ...m, l };
    mudouPlano = true;
    resumo.push(v > 0 ? `limite de ${t}: ${reais(centavos(v), null)} por mês` : `sem limite de ${t}`);
  }
  if (a.parte_tipo !== undefined || a.parte !== undefined) {
    const t = a.parte_tipo as string, g = PARTE_POR_NOME[a.parte as keyof typeof PARTE_POR_NOME];
    if (!TIPOS_DA_PARTE.includes(t)) return { erro: `parte_tipo: um de ${TIPOS_DA_PARTE.join(', ')}.` };
    if (!g) return { erro: 'parte: essencial, desejos ou guardar.' };
    const gs = { ...(m.g && typeof m.g === 'object' ? m.g : {}) };
    if (PADRAO_PARTE[t] === g || (!PADRAO_PARTE[t] && g === 'w')) delete gs[t]; // o padrão não precisa ser gravado
    else gs[t] = g;
    m = { ...m, g: gs };
    mudouPlano = true;
    resumo.push(`${t} entra em ${NOME_DA_PARTE[g]}`);
  }
  let novaVerba: Verba | undefined;
  if (a.verba_mercado !== undefined || a.verba_periodo !== undefined) {
    const v = a.verba_mercado;
    if (!(typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1_000_000)) return { erro: 'verba_mercado: em reais (0 tira o limite).' };
    const per = PERIODO_VERBA[(a.verba_periodo ?? 'mes') as keyof typeof PERIODO_VERBA];
    if (!per) return { erro: 'verba_periodo: viagem, semana, quinzena ou mes.' };
    novaVerba = v > 0 ? { market_budget: centavos(v), market_budget_period: per } : { market_budget: null, market_budget_period: verba.market_budget_period };
    resumo.push(v > 0 ? `limite do mercado ${reais(centavos(v), null)} por ${NOME_DO_PERIODO[(a.verba_periodo ?? 'mes') as string]}` : 'sem limite do mercado');
  }
  if (!resumo.length) return { erro: 'Diga o que mudar (divisao, dividir_renda, limite, parte ou limite do mercado).' };
  return { ...(mudouPlano ? { plano: m } : {}), ...(novaVerba ? { verba: novaVerba } : {}), resumo };
}

/** O desfazer de mudar_plano: os mesmos campos com o que era antes. */
export function voltaDoPlano(a: Json, antes: PlanoDinheiro | null, verba: Verba): Json | null {
  const volta: Json = { confirmado: true };
  if (a.divisao !== undefined) {
    const [essencial, desejos, guardar] = divisaoDoPlano(antes);
    volta.divisao = { essencial, desejos, guardar };
  }
  // a divisão nova liga o plano: volta a ficar sem, se estava
  if (a.dividir_renda !== undefined || (a.divisao !== undefined && antes?.sem)) volta.dividir_renda = !antes?.sem;
  if (typeof a.limite_tipo === 'string') {
    volta.limite_tipo = a.limite_tipo;
    volta.limite_valor = Number(limites(antes)[a.limite_tipo]) || 0;
  }
  if (typeof a.parte_tipo === 'string') {
    volta.parte_tipo = a.parte_tipo;
    const g = parteDoTipo(antes, a.parte_tipo);
    volta.parte = Object.entries(PARTE_POR_NOME).find(([, v]) => v === g)![0];
  }
  if (a.verba_mercado !== undefined || a.verba_periodo !== undefined) {
    volta.verba_mercado = verba.market_budget === null ? 0 : Number(verba.market_budget);
    if (verba.market_budget !== null) volta.verba_periodo = nomePeriodo(verba.market_budget_period);
  }
  return Object.keys(volta).length > 1 ? volta : null;
}

/** ver_plano: a configuração e, nos limites, o que já saiu no tipo (contas pagas pelo tipo delas e gastos pelo deles). */
export function estruturaDoPlano(mes: string, plano: PlanoDinheiro | null, verba: Verba, saiuPorTipo: Record<string, number>) {
  const [essencial, desejos, guardar] = divisaoDoPlano(plano);
  const g = plano?.g && typeof plano.g === 'object' ? plano.g : {};
  return {
    mes: mes.slice(0, 7),
    dividir_renda: !plano?.sem,
    divisao: { essencial, desejos, guardar },
    partes_mudadas: Object.keys(g).filter(t => ['n', 'w', 's'].includes(g[t])).map(t => ({ tipo: t, parte: NOME_DA_PARTE[g[t] as 'n' | 'w' | 's'] })),
    limites: Object.entries(limites(plano))
      .filter(([, L]) => Number(L) > 0)
      .map(([tipo, L]) => {
        const ja = centavos(saiuPorTipo[tipo] ?? 0);
        return { tipo, limite: Number(L), ja_saiu: ja, sobra: centavos(Number(L) - ja) };
      })
      .sort((x, y) => x.sobra - y.sobra),
    verba_mercado: verba.market_budget === null ? null : Number(verba.market_budget),
    verba_periodo: verba.market_budget === null ? null : nomePeriodo(verba.market_budget_period),
  };
}
export function textoDoPlano(s: ReturnType<typeof estruturaDoPlano>): string {
  const m = `${s.mes.slice(5, 7)}/${s.mes.slice(0, 4)}`;
  const d = s.divisao;
  return [
    s.dividir_renda ? `Plano do mês: Essencial ${d.essencial}%, Desejos ${d.desejos}%, Guardar ${d.guardar}% da renda.` : `A casa está sem dividir a renda (a divisão guardada é ${d.essencial}/${d.desejos}/${d.guardar}).`,
    s.partes_mudadas.length ? `Tipos fora da parte de sempre: ${s.partes_mudadas.map(p => `${p.tipo} em ${p.parte}`).join(', ')}.` : '',
    s.limites.length
      ? `Limites em ${m} (o que já saiu: contas pagas e gastos):\n` +
        s.limites.map(l => `- ${l.tipo}: ${reais(l.ja_saiu, null)} de ${reais(l.limite, null)} (${l.sobra >= 0 ? `ainda dá ${reais(l.sobra, null)}` : `passou ${reais(-l.sobra, null)}`})`).join('\n')
      : 'Nenhum limite por tipo.',
    s.verba_mercado !== null ? `Limite do mercado: ${reais(s.verba_mercado, null)} por ${NOME_DO_PERIODO[s.verba_periodo ?? 'mes']}.` : 'Sem limite do mercado.',
  ].filter(Boolean).join('\n');
}

/** lembrar: a categoria da lista e o assunto e o que, aparados e no tamanho do banco. */
export function lerLembrar(a: Json): Memoria | Erro {
  const categoria = typeof a.categoria === 'string' && (CATEGORIAS_MEMORIA as readonly string[]).includes(a.categoria) ? a.categoria : '';
  const chave = typeof a.assunto === 'string' ? a.assunto.replace(/\s+/g, ' ').trim() : '';
  const valor = typeof a.o_que === 'string' ? a.o_que.replace(/\s+/g, ' ').trim() : '';
  if (!categoria) return { erro: `categoria: ${CATEGORIAS_MEMORIA.join(', ')}.` };
  if (!chave || chave.length > 60) return { erro: 'assunto de 1 a 60 letras.' };
  if (!valor || valor.length > 280) return { erro: 'o_que de 1 a 280 letras.' };
  return { categoria, chave, valor };
}

export const textoDaMemoria = (ms: { id: string; categoria: string; chave: string; valor: string }[]) =>
  ms.length ? ms.map(m => `- [${m.id}] ${m.chave}: ${m.valor}`).join('\n') : 'Nada guardado ainda.';

/* ---------- rodada 4 (Gus, 06/12/2026, bloco 3 da DEC-M-026): hábitos e metas completos ----------
   Mudar, pausar e retomar, registrar progresso, apagar o que ainda não tem registro, e criar meta (guardar dinheiro, número ou contar vezes).
   As mesmas regras do app (src/dados/regras/habitos/base.ts e src/dados/habitos.ts): só quem criou muda, pausa ou apaga; a pausa vive em
   cfg.pauses ([de, até | null]); registrar é uma linha em goal_entries no dia (nunca no futuro). Tarefa ligada ao hábito não é concluída aqui. */
/** Os tipos em que registrar é somar um número numa linha do dia (água, luta e os especiais têm registro próprio no app). */
export const REGISTRAVEIS = ['habit', 'count', 'number', 'save', 'debt'];
const TIPOS_NOVA_META: Record<string, string> = { guardar: 'save', numero: 'number', contar: 'count', divida: 'debt' };
const QUANTO = { type: 'number', minimum: -99999999, maximum: 99999999 };
FERRAMENTAS.push(
  {
    name: 'editar_habito',
    title: 'Mudar hábito ou meta',
    description:
      'Muda o nome, o alvo (vezes no período no hábito; o valor final na meta), o período do hábito (day ou week) ou o prazo da meta ("" tira o prazo). ' +
      'Pegue o id em ver_habitos ou ver_metas. Só quem criou muda. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        habito_id: { type: 'string' },
        titulo: { type: 'string', maxLength: 60 },
        alvo: { type: 'number', exclusiveMinimum: 0, maximum: 99999999 },
        periodo: { type: 'string', enum: ['day', 'week'] },
        prazo: { type: 'string', description: 'AAAA-MM-DD, ou "" para tirar' },
        confirmado: CONFIRMADO,
      },
      required: ['habito_id', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'pausar_habito',
    title: 'Pausar ou retomar hábito',
    description:
      'Pausa um hábito por uns dias (viagem, doença): a sequência fica guardada e o período pausado não conta. dias=0 pausa sem data; retomar=true volta agora. ' +
      'Só quem criou pausa. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: { habito_id: { type: 'string' }, dias: { type: 'integer', minimum: 0, maximum: 90 }, retomar: { type: 'boolean' }, confirmado: CONFIRMADO },
      required: ['habito_id', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'registrar_progresso',
    title: 'Registrar progresso',
    description:
      'Anota que a pessoa fez o hábito (quantidade 1 = uma vez) ou soma na meta (em reais na de dinheiro; o valor medido na de número, ex.: o peso). ' +
      'Num hábito de contar ou de número, quantidade é o que fez ou mediu. Dia vazio = hoje; nunca no futuro. Pegue o id em ver_habitos ou ver_metas.',
    inputSchema: {
      type: 'object',
      properties: {
        habito_id: { type: 'string' },
        quantidade: { ...QUANTO, default: 1 },
        dia: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' },
        nota: { type: 'string', maxLength: 60 },
      },
      required: ['habito_id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'apagar_registro',
    title: 'Apagar registro',
    description: 'Apaga um registro de hábito ou meta que a própria pessoa fez (o id vem quando ela registrou). Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { registro_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['registro_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'apagar_habito',
    title: 'Apagar hábito ou meta',
    description:
      'Apaga um hábito ou uma meta que ainda não tem nenhum registro (o que já tem histórico se pausa, para não perder a sequência). Só quem criou apaga. ' +
      'Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { habito_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['habito_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'criar_meta',
    title: 'Criar meta',
    description:
      'Cria uma meta: guardar (juntar dinheiro, alvo em reais), numero (chegar num valor medido, ex.: peso 70 kg, com o valor de hoje em inicio), contar ' +
      '(fazer algo N vezes no total, ex.: ler 12 livros) ou divida (quitar uma dívida: alvo = quanto ainda deve, em reais; aparece em Finanças › Guardar e quitar ' +
      'e vai completando a cada pagamento). Na divida, com quanto paga por mês (por_mes), o Homya cria a conta da parcela que se repete (no dia_vencimento, ' +
      'padrão hoje) e cada pagamento dela abate a dívida; ou ligue a uma conta que já existe com conta_id (pegue em ver_contas). Prazo opcional. Por padrão é só da pessoa.',
    inputSchema: {
      type: 'object',
      properties: {
        titulo: { type: 'string', maxLength: 60 },
        tipo: { type: 'string', enum: Object.keys(TIPOS_NOVA_META) },
        alvo: { type: 'number', exclusiveMinimum: 0, maximum: 99999999 },
        unidade: { type: 'string', maxLength: 20, description: 'ex.: kg, livros, km; vazio no guardar' },
        inicio: { type: 'number', minimum: -9999999, maximum: 99999999, description: 'só no numero: o valor de hoje' },
        prazo: { type: 'string', description: 'AAAA-MM-DD' },
        por_mes: { type: 'number', exclusiveMinimum: 0, maximum: 9999999, description: 'só na divida: quanto paga por mês (cria a conta da parcela)' },
        dia_vencimento: { type: 'integer', minimum: 1, maximum: 31, description: 'só na divida com por_mes: o dia da parcela' },
        conta_id: { type: 'string', description: 'só na divida: a conta que já existe e paga a dívida (ver_contas)' },
        so_minha: { type: 'boolean', default: true },
      },
      required: ['titulo', 'tipo', 'alvo'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
);
for (const f of FERRAMENTAS) if (f.name !== 'ver_casas') (f.inputSchema.properties as Json).casa ??= CAMPO_CASA;
for (const f of FERRAMENTAS) NOMES.add(f.name);

type GoalAntes = { kind: string; created_by: string; status: string; cfg: Json | null; target: number | null; period: string | null; due: string | null; title: string };
const SO_QUEM_CRIOU: Erro = { erro: 'Só quem criou muda este hábito ou meta.' };

/** editar_habito: o que muda (no formato de goals) e o resumo. */
export function lerEdicaoHabito(a: Json, g: GoalAntes, eu: string): { id: string; mudar: Json; resumo: string[] } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  const id = lerId(a.habito_id);
  if (!id) return { erro: 'habito_id inválido: pegue o id em ver_habitos ou ver_metas.' };
  if (g.created_by !== eu) return SO_QUEM_CRIOU;
  const mudar: Json = {}, resumo: string[] = [];
  if (a.titulo !== undefined) {
    const t = texto(a.titulo, 60);
    if (!t) return { erro: 'O nome tem de 1 a 60 letras.' };
    mudar.title = t; resumo.push(`nome "${t}"`);
  }
  if (a.alvo !== undefined) {
    const n = Number(a.alvo);
    if (!(n > 0) || n >= 1e8) return { erro: 'O alvo é um número maior que zero.' };
    mudar.target = Math.round(n * 100) / 100; resumo.push(`alvo ${mudar.target}`);
  }
  if (a.periodo !== undefined) {
    if (g.kind !== 'habit') return { erro: 'Só o hábito tem período (por dia ou por semana).' };
    if (a.periodo !== 'day' && a.periodo !== 'week') return { erro: 'O período é day ou week.' };
    mudar.period = a.periodo; resumo.push(a.periodo === 'day' ? 'por dia' : 'por semana');
  }
  if (a.prazo !== undefined) {
    if (a.prazo === '') { mudar.due = null; resumo.push('sem prazo'); }
    else if (ehDia(a.prazo)) { mudar.due = a.prazo; resumo.push(`prazo ${String(a.prazo).slice(8, 10)}/${String(a.prazo).slice(5, 7)}/${String(a.prazo).slice(0, 4)}`); }
    else return { erro: 'O prazo é AAAA-MM-DD, ou "" para tirar.' };
  }
  if (!resumo.length) return { erro: 'Diga o que muda: titulo, alvo, periodo ou prazo.' };
  return { id, mudar, resumo };
}

/** A pausa do app (pausar em src/dados/regras/habitos/base.ts): n dias (0 = sem data) ou retomar (null). O teste confere que é a mesma. */
export function pausaDoHabito(g: { cfg: Json | null }, n: number | null, hoje: string): { status: string; cfg: Json } {
  const todas = Array.isArray(g.cfg?.pauses) ? (g.cfg!.pauses as [string, string | null][]) : [];
  const ps = todas.slice(-7);
  if (n == null) {
    const ult = ps.at(-1);
    const novas = ult && (!ult[1] || ult[1] >= hoje) ? (ult[0] >= hoje ? ps.slice(0, -1) : [...ps.slice(0, -1), [ult[0], somarDias(hoje, -1)]]) : ps;
    return { status: 'active', cfg: { ...(g.cfg || {}), pauses: novas } };
  }
  return { status: 'paused', cfg: { ...(g.cfg || {}), pauses: [...ps, [hoje, n > 0 ? somarDias(hoje, n - 1) : null]] } };
}
/** pausar_habito: o id e quantos dias (null = retomar). */
export function lerPausa(a: Json, g: GoalAntes, eu: string): { id: string; dias: number | null } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  const id = lerId(a.habito_id);
  if (!id) return { erro: 'habito_id inválido: pegue o id em ver_habitos.' };
  if (g.created_by !== eu) return SO_QUEM_CRIOU;
  if (a.retomar === true) {
    if (g.status !== 'paused') return { erro: `"${g.title}" não está pausado.` };
    return { id, dias: null };
  }
  const n = a.dias === undefined ? 0 : Number(a.dias);
  if (!Number.isInteger(n) || n < 0 || n > 90) return { erro: 'dias vai de 0 (sem data) a 90.' };
  if (g.status === 'done') return { erro: `"${g.title}" já foi concluído.` };
  // mudar a duração de uma pausa é retomar e pausar de novo (dois cartões): assim o desfazer de cada um volta exatamente
  if (g.status === 'paused') return { erro: `"${g.title}" já está pausado: para mudar os dias, retome (retomar=true) e pause de novo.` };
  return { id, dias: n };
}
/** registrar_progresso: o que vai em goal_entries. */
export function lerRegistro(a: Json, g: { kind: string; title: string }, hoje: string): { id: string; quantidade: number; dia: string; nota: string | null } | Erro {
  const id = lerId(a.habito_id);
  if (!id) return { erro: 'habito_id inválido: pegue o id em ver_habitos ou ver_metas.' };
  if (!REGISTRAVEIS.includes(g.kind)) return { erro: `"${g.title}" (${tipoDoObjetivo(g.kind)}) se registra no app, na tela dele.` };
  const q = a.quantidade === undefined ? 1 : Number(a.quantidade);
  if (!Number.isFinite(q) || Math.abs(q) >= 1e8 || (g.kind !== 'number' && q <= 0)) return { erro: 'A quantidade é um número maior que zero.' };
  const dia = a.dia === undefined || a.dia === '' ? hoje : a.dia;
  if (!ehDia(dia)) return { erro: 'O dia é AAAA-MM-DD.' };
  if (dia > hoje) return { erro: 'Não dá para registrar no futuro.' };
  const nota = a.nota === undefined || a.nota === '' ? null : texto(a.nota, 60);
  if (a.nota !== undefined && a.nota !== '' && !nota) return { erro: 'A nota tem até 60 letras.' };
  return { id, quantidade: Math.round(q * 100) / 100, dia, nota };
}
/** criar_meta: a linha nova de goals. */
/* a dívida pode trazer a parcela (por_mes: a conta nova que se repete, parcelada até acabar) ou a conta que já existe (conta_id) */
export type ParcelaDaDivida = { valor: number; dia: number; parcelas: number | null };
export function lerNovaMeta(a: Json, hoje: string): { titulo: string; kind: string; target: number; unit: string | null; start_value: number | null; due: string | null; private: boolean; parcela: ParcelaDaDivida | null; conta: string | null } | Erro {
  const titulo = texto(a.titulo, 60);
  if (!titulo) return { erro: 'O nome tem de 1 a 60 letras.' };
  /* a dívida saiu do Homya, que agora é só da casa (DEC-M-228): vai para o Nivo */
  if (String(a.tipo) === 'divida') return { erro: NO_NIVO };
  const kind = TIPOS_NOVA_META[String(a.tipo)];
  if (!kind) return { erro: 'O tipo é guardar, numero, contar ou divida.' };
  const divida = kind === 'debt';
  if (!divida && (a.por_mes !== undefined || a.conta_id !== undefined || a.dia_vencimento !== undefined)) return { erro: 'por_mes, dia_vencimento e conta_id são só da divida.' };
  if (a.por_mes !== undefined && a.conta_id !== undefined) return { erro: 'Use por_mes (conta nova) ou conta_id (conta que já existe), não os dois.' };
  let conta: string | null = null;
  if (a.conta_id !== undefined) {
    conta = lerId(a.conta_id);
    if (!conta) return { erro: 'conta_id inválido: pegue o id em ver_contas.' };
  }
  const alvo = Number(a.alvo);
  if (!(alvo > 0) || alvo >= 1e8) return { erro: 'O alvo é um número maior que zero.' };
  const unit = kind === 'save' || kind === 'debt' ? null : a.unidade === undefined || a.unidade === '' ? null : texto(a.unidade, 20);
  if (kind !== 'save' && kind !== 'debt' && a.unidade !== undefined && a.unidade !== '' && !unit) return { erro: 'A unidade tem até 20 letras.' };
  let start_value: number | null = null;
  if (kind === 'number' && a.inicio !== undefined) {
    start_value = Number(a.inicio);
    if (!Number.isFinite(start_value) || start_value <= -1e7 || start_value >= 1e8) return { erro: 'O início é um número.' };
  }
  let due: string | null = null;
  if (a.prazo !== undefined && a.prazo !== '') {
    if (!ehDia(a.prazo)) return { erro: 'O prazo é AAAA-MM-DD.' };
    if (a.prazo < hoje) return { erro: 'O prazo já passou.' };
    due = a.prazo;
  }
  const target = Math.round(alvo * 100) / 100;
  let parcela: ParcelaDaDivida | null = null;
  if (a.por_mes !== undefined) {
    const v = Number(a.por_mes);
    if (!(v > 0) || v >= 1e7) return { erro: 'por_mes é um valor maior que zero.' };
    const valor = Math.round(v * 100) / 100;
    if (valor > target) return { erro: 'A parcela (por_mes) não pode passar do total da dívida.' };
    const dia = a.dia_vencimento === undefined ? Number(hoje.slice(8, 10)) : Number(a.dia_vencimento);
    if (!Number.isInteger(dia) || dia < 1 || dia > 31) return { erro: 'dia_vencimento vai de 1 a 31.' };
    /* parcelada até acabar (o banco aceita de 2 a 120); com uma parcela só, ou mais de 120, a conta se repete sem fim e a pessoa encerra */
    const n = Math.ceil(target / valor - 1e-9);
    parcela = { valor, dia, parcelas: n >= 2 && n <= 120 ? n : null };
  } else if (a.dia_vencimento !== undefined) return { erro: 'dia_vencimento só vale com por_mes.' };
  return { titulo, kind, target, unit, start_value, due, private: a.so_minha !== false, parcela, conta };
}
/** O fim da última pausa (null = sem data ou sem pausa). */
export const pausaAteDe = (cfg: Json | null) => (Array.isArray(cfg?.pauses) ? ((cfg!.pauses as [string, string | null][]).at(-1)?.[1] ?? null) : null);

/* ---------- rodada 5 (Gus, 06/12/2026, blocos 4 e 5 da DEC-M-026): treino, cardápio (a dieta) e a divisão da casa ----------
   O treino e a dieta são os hábitos prontos do app (kind gym e diet), com a MESMA configuração que o formulário grava
   (src/dados/regras/habitos/form.ts e dieta.ts): o treino tem os exercícios (cfg.ex, cada um com id, para a evolução seguir) e
   os treinos da semana (cfg.plan); a dieta tem as refeições do dia com os alimentos por pessoa (cfg.meals), os dias e quantas
   pessoas comem. O treino põe uma tarefa só sua em cada dia de cada treino ("Treino de pernas" na terça), como a agenda do app
   (src/dados/regras/habitos/agenda.ts). A divisão lê quem fez as tarefas da casa e quem está com cada uma, para equilibrar. */
export const DIAS_DA_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const DIAS_SCHEMA = { type: 'array', items: { type: 'integer', minimum: 0, maximum: 6 }, maxItems: 7, description: '0 = domingo, 1 = segunda … 6 = sábado' };
export type PlanoTreino = { id: string; n: string; wd: number[]; at?: string; ex: string[] };
export type ExercicioTreino = { id: string; n: string };
export type RefeicaoDieta = { id: string; n: string; at: string; foods: Json[] };
const idCurto = () => crypto.randomUUID().replace(/-/g, '').slice(0, 6);
/* o banco aceita até 2000 bytes no cfg do hábito (goals_cfg_check); o texto do JSON ocupa uns 2/3 disso no jsonb */
export const MAX_CFG_TEXTO = 1300;
const cabe = (cfg: Json) => JSON.stringify(cfg).length <= MAX_CFG_TEXTO;
/* o desfazer de uma troca manda os ids e o que o alimento guardava (_id, _x), para voltar exatamente: a refeição feita no dia
   (goal_entries.info.m) e a evolução do treino seguem pelo id. A IA não vê esses campos (não estão no esquema) */
const ID_CURTO = /^[A-Za-z0-9_-]{1,16}$/;
const idDaVolta = (v: unknown) => (typeof v === 'string' && ID_CURTO.test(v) ? v : null);
const EXTRAS_DO_ALIMENTO = ['p', 'pp', 'pk', 'kc', 'prod', 'm', 'mq', 'cz'];
const extrasDaVolta = (x: unknown): Json => {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {};
  const o: Json = {};
  for (const k of EXTRAS_DO_ALIMENTO) {
    const v = (x as Json)[k];
    if (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length <= 60)) o[k] = v;
  }
  return o;
};
const diasDaSemanaDe = (L: unknown) => [...new Set((Array.isArray(L) ? L : []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort();

FERRAMENTAS.push(
  {
    name: 'ver_treino_e_dieta',
    title: 'Ver treino e dieta',
    description: 'O plano de treino (os treinos da semana com os dias, a hora e os exercícios) e a dieta ou cardápio (as refeições do dia com os alimentos, os dias e quantas pessoas comem) da pessoa. Só leitura.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    outputSchema: obj({
      treinos: lista(obj({ id: S, titulo: S, pausado: B, treinos: lista(obj({ nome: S, dias: lista(S), hora: SN, exercicios: lista(S) })) })),
      dietas: lista(obj({ id: S, titulo: S, pausado: B, dias: lista(S), pessoas: N, refeicoes: lista(obj({ nome: S, hora: SN, alimentos: lista(S) })) })),
    }, ['treinos', 'dietas']),
    annotations: LEITURA,
  },
  {
    name: 'montar_treino',
    title: 'Montar treino',
    description:
      'Cria o plano de treino da pessoa (academia, musculação, funcional) ou troca o plano de um treino que já existe (mande habito_id, de ver_treino_e_dieta). ' +
      'Cada treino tem nome (ex.: "Superiores", "Pernas"), os dias da semana, a hora (opcional) e os exercícios na ordem (uns 20 exercícios no total, nomes curtos; com as séries previstas no fim do nome, ex.: "Agachamento 4x10", que o app mostra no treino). Por padrão cada dia vira uma tarefa ' +
      'só da pessoa ("Treino de pernas" na terça), e concluir a tarefa marca o treino. Monte pelo nível e pelos dias que a pessoa tem; sem dias, diga vezes_por_semana. ' +
      'Trocar um plano existente: confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        habito_id: { type: 'string', description: 'só para trocar o plano de um treino que já existe' },
        titulo: { type: 'string', maxLength: 60, description: 'o nome do hábito; padrão "Treino"' },
        treinos: {
          type: 'array', minItems: 1, maxItems: 7,
          items: {
            type: 'object',
            properties: {
              nome: { type: 'string', maxLength: 30 },
              dias: DIAS_SCHEMA,
              hora: { type: 'string', description: 'HH:MM, opcional' },
              exercicios: { type: 'array', items: { type: 'string', maxLength: 48, description: 'o nome; com as séries previstas no fim, se quiser: "Agachamento 4x10"' }, maxItems: 15 },
            },
            required: ['nome', 'exercicios'],
            additionalProperties: false,
          },
        },
        vezes_por_semana: { type: 'integer', minimum: 1, maximum: 7, description: 'só quando os treinos não têm dias' },
        por_em_tarefas: { type: 'boolean', default: true },
        so_minha: { type: 'boolean', default: true },
        confirmado: CONFIRMADO,
      },
      required: ['treinos'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'montar_dieta',
    title: 'Montar dieta ou cardápio',
    description:
      'Cria a dieta ou o cardápio do dia a dia da pessoa (as refeições com os alimentos e a quantidade POR PESSOA POR DIA, os dias da semana e quantas pessoas comem) ' +
      'ou troca o de uma dieta que já existe (habito_id, de ver_treino_e_dieta). Com isso o app mostra as refeições no Hoje, calcula a compra do período e o gasto. ' +
      'Quantidade em g, ml ou un (ex.: arroz 150 g, ovo 2 un, leite 200 ml); cabem uns 16 alimentos no total. A dieta é sempre só da pessoa. Para pôr os ingredientes na lista de compras, ' +
      'proponha também adicionar_compras (leia ver_precos antes e use os nomes que a casa já compra: o app acha o preço). Não é dieta médica: sem doença, dose ou remédio. Trocar uma dieta existente: confirme antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        habito_id: { type: 'string', description: 'só para trocar uma dieta que já existe' },
        titulo: { type: 'string', maxLength: 60, description: 'padrão "Dieta"' },
        refeicoes: {
          type: 'array', minItems: 1, maxItems: 8,
          items: {
            type: 'object',
            properties: {
              nome: { type: 'string', maxLength: 30, description: 'ex.: Café da manhã, Almoço, Jantar' },
              hora: { type: 'string', description: 'HH:MM, opcional' },
              alimentos: {
                type: 'array', minItems: 1, maxItems: 15,
                items: {
                  type: 'object',
                  properties: { nome: { type: 'string', maxLength: 40 }, quantidade: { type: 'number', exclusiveMinimum: 0, maximum: 5000 }, unidade: { type: 'string', enum: ['g', 'ml', 'un'] } },
                  required: ['nome', 'quantidade', 'unidade'],
                  additionalProperties: false,
                },
              },
            },
            required: ['nome', 'alimentos'],
            additionalProperties: false,
          },
        },
        dias: { ...DIAS_SCHEMA, description: 'os dias da dieta; padrão todos (0 = domingo … 6 = sábado)' },
        pessoas: { type: 'integer', minimum: 1, maximum: 20, description: 'quantas pessoas comem; padrão 1' },
        confirmado: CONFIRMADO,
      },
      required: ['refeicoes'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'ver_divisao',
    title: 'Ver a divisão das tarefas',
    description:
      'Como as tarefas da casa estão divididas: quantas cada morador fez nos últimos dias (e os pontos), quantas abertas estão com cada um, as sem ninguém ' +
      'e as que revezam (com a ordem e de quem é a vez). Use antes de propor dividir ou equilibrar as tarefas. Só leitura.',
    inputSchema: { type: 'object', properties: { dias: { type: 'integer', enum: [7, 15, 30], default: 30 } }, additionalProperties: false },
    outputSchema: obj({
      dias: N, equilibrada: B,
      moradores: lista(obj({ nome: S, feitas: N, pontos: N, parte: N, abertas_com_ela: N })),
      sem_ninguem: lista(obj({ id: S, titulo: S })),
      revezando: lista(obj({ id: S, titulo: S, ordem: lista(S), vez_de: SN })),
    }, ['dias', 'equilibrada', 'moradores', 'sem_ninguem', 'revezando']),
    annotations: LEITURA,
  },
);
for (const f of FERRAMENTAS) if (f.name !== 'ver_casas') (f.inputSchema.properties as Json).casa ??= CAMPO_CASA;
for (const f of FERRAMENTAS) NOMES.add(f.name);

/* séries previstas (Gus 08/12/2026, "4x10"): o nome do exercício pode vir com "4x10" (ou 4×10, 4 x 12) no fim; vira cfg.sr[id] = [séries, repetições] */
const PREVISTO = /\s*[-–(]?\s*(\d{1,2})\s*[x×]\s*(\d{1,3})(?:\s*[-–/a]\s*\d{1,3})?\s*(?:rep\w*)?\)?\s*$/i;
export function separarPrevisto(nome: string): { n: string; sr: [number, number] | null } {
  const m = nome.match(PREVISTO);
  if (!m || m.index === 0) return { n: nome.trim(), sr: null };
  const se = Number(m[1]), r = Number(m[2]);
  return { n: nome.slice(0, m.index).trim(), sr: se >= 1 && se <= 12 && r >= 1 && r <= 100 ? [se, r] : null };
}
export const comPrevisto = (n: string, sr: unknown) => (Array.isArray(sr) && sr.length === 2 ? `${n} ${sr[0]}x${sr[1]}` : n);

/** montar_treino: a linha de goals (title, target, cfg), na mesma forma que o formulário do app grava. cfg0 = a de antes (na troca). */
export function lerTreino(a: Json, cfg0: Json | null, novoId: () => string = idCurto): { title: string; target: number; cfg: Json; tarefas: boolean; private: boolean } | Erro {
  const title = a.titulo === undefined || a.titulo === '' ? 'Treino' : texto(a.titulo, 60);
  if (!title) return { erro: 'O nome tem de 1 a 60 letras.' };
  if (!Array.isArray(a.treinos) || !a.treinos.length) return { erro: 'Mande pelo menos um treino, com nome e exercícios.' };
  if (a.treinos.length > 7) return { erro: 'No máximo 7 treinos.' };
  const exAll: ExercicioTreino[] = (Array.isArray(cfg0?.ex) ? (cfg0!.ex as ExercicioTreino[]) : []).slice();
  const planoAntes: PlanoTreino[] = Array.isArray(cfg0?.plan) ? (cfg0!.plan as PlanoTreino[]) : [];
  const sr: Record<string, [number, number]> = {};
  let conflito = '';
  const idDe = (bruto: string) => {
    const { n, sr: prev } = separarPrevisto(bruto);
    let x = exAll.find(o => o.n.toLowerCase() === n.toLowerCase());
    if (!x) exAll.push((x = { id: novoId(), n }));
    if (prev) {
      // o mesmo exercício com números diferentes em dois treinos: o previsto é um só por exercício (Codex #416)
      if (sr[x.id] && (sr[x.id][0] !== prev[0] || sr[x.id][1] !== prev[1])) conflito = n;
      sr[x.id] = prev;
    }
    return x.id;
  };
  const plan: PlanoTreino[] = [];
  for (const t of a.treinos as Json[]) {
    const n = typeof t?.nome === 'string' ? t.nome.trim().slice(0, 30) : '';
    if (!n) return { erro: 'Todo treino tem um nome, como "Pernas".' };
    if (t.hora !== undefined && t.hora !== '' && !(typeof t.hora === 'string' && HORA.test(t.hora))) return { erro: `A hora de "${n}" é HH:MM.` };
    const ex = [...new Set((Array.isArray(t.exercicios) ? t.exercicios : []).map(x => { const { n, sr: v } = separarPrevisto(String(x ?? '').trim().slice(0, 48)); return comPrevisto(n.slice(0, 40), v); }).filter(Boolean))].slice(0, 15);
    if (!ex.length) return { erro: `Diga os exercícios de "${n}".` };
    const wd = diasDaSemanaDe(t.dias);
    const antes = planoAntes.find(p => p.n.toLowerCase() === n.toLowerCase() && !plan.some(q => q.id === p.id));
    const volta = idDaVolta(t._id);
    plan.push({ id: (volta && !plan.some(q => q.id === volta) ? volta : null) || antes?.id || novoId(), n, wd, ...(typeof t.hora === 'string' && HORA.test(t.hora) && wd.length ? { at: t.hora } : {}), ex: ex.map(idDe) });
  }
  if (new Set(plan.map(p => p.n.toLowerCase())).size < plan.length) return { erro: 'Dois treinos com o mesmo nome: dê nomes diferentes.' };
  if (conflito) return { erro: `"${conflito}" aparece com séries diferentes em dois treinos: o previsto é um só por exercício (use o mesmo número ou outro nome, como "${conflito} pesado").` };
  const d = new Set(plan.flatMap(p => p.wd)).size, target = d || Number(a.vezes_por_semana);
  if (!(Number.isInteger(target) && target >= 1 && target <= 7)) return { erro: 'Diga os dias de cada treino, ou vezes_por_semana (de 1 a 7).' };
  // os exercícios que saíram do plano ficam guardados (a evolução mostra o nome); se não couber, saem os mais antigos que ninguém usa
  const usados = new Set(plan.flatMap(p => p.ex));
  let ex = exAll.slice(-80);
  // as séries previstas: as que vieram agora; as de antes ficam para o exercício que segue no plano sem número novo
  const srAntes = (cfg0?.sr && typeof cfg0.sr === 'object' ? cfg0.sr : {}) as Record<string, [number, number]>;
  const srTudo: Record<string, [number, number]> = {};
  // o Desfazer (_sr_exato) volta exatamente o que o plano tinha: sem número = sem previsto (Codex #416)
  for (const id of usados) { const v = sr[id] ?? (a._sr_exato === true ? undefined : srAntes[id]); if (v) srTudo[id] = v; }
  const cfg = () => { const { sr: _velho, ...resto } = cfg0 ?? {}; return { ...resto, ex, plan, ...(Object.keys(srTudo).length ? { sr: srTudo } : {}) }; };
  while (!cabe(cfg()) && ex.some(x => !usados.has(x.id))) {
    const i = ex.findIndex(x => !usados.has(x.id));
    ex = [...ex.slice(0, i), ...ex.slice(i + 1)];
  }
  if (!cabe(cfg())) return { erro: 'O plano ficou grande demais para o Homya: use até uns 20 exercícios no total, com nomes curtos.' };
  return { title, target, cfg: cfg(), tarefas: a.por_em_tarefas !== false, private: a.so_minha !== false };
}

/** A volta de montar_treino: os treinos de antes, com os nomes dos exercícios. */
export function treinosDoCfg(cfg: Json | null): Json[] {
  const ex = Array.isArray(cfg?.ex) ? (cfg!.ex as ExercicioTreino[]) : [];
  return (Array.isArray(cfg?.plan) ? (cfg!.plan as PlanoTreino[]) : []).map(p => ({
    nome: p.n, dias: p.wd ?? [], ...(p.at ? { hora: p.at } : {}), _id: p.id,
    exercicios: (p.ex ?? []).map(id => { const n = ex.find(x => x.id === id)?.n; return n ? comPrevisto(n, (cfg?.sr as Json | undefined)?.[id]) : null; }).filter((x): x is string => !!x),
  }));
}

/* A agenda do treino em Tarefas: a mesma conta de src/dados/regras/habitos/agenda.ts (itensDaAgenda e planoDaAgenda), só para o treino */
export type ItemAgendaTreino = { k: string; t: string; wd: number[]; at?: string | null };
export type TarefaDaAgenda = { id: string; title: string; status: string; created_by: string; recurrence_days: number | null; due_date: string; due_time: string | null };
export const tarefaDoTreinoNome = (n: string) => (/^treino/i.test(n) ? n : `Treino de ${n.charAt(0).toLowerCase()}${n.slice(1)}`);
export const agendaDoTreino = (cfg: Json | null): ItemAgendaTreino[] =>
  (Array.isArray(cfg?.plan) ? (cfg!.plan as PlanoTreino[]) : []).filter(p => (p.wd ?? []).length).map(p => ({ k: p.id, t: tarefaDoTreinoNome(p.n), wd: p.wd, at: p.at || null }));
const diaDaSemana = (d: string) => new Date(d.slice(0, 10) + 'T12:00:00Z').getUTCDay();
const minhaDaAgenda = (t: TarefaDaAgenda, eu: string) => t.status === 'open' && t.created_by === eu && t.recurrence_days === 7;
export const agendaJaEmTarefas = (itens: ItemAgendaTreino[], tarefas: TarefaDaAgenda[], eu: string) =>
  tarefas.some(t => minhaDaAgenda(t, eu) && itens.some(x => normalizar(t.title) === normalizar(x.t) && x.wd.includes(diaDaSemana(t.due_date))));
export function planoDaAgendaTreino(novos: ItemAgendaTreino[], antigos: ItemAgendaTreino[], tarefas: TarefaDaAgenda[], eu: string, hoje: string) {
  const wd0 = diaDaSemana(hoje), sai: string[] = [], muda: [string, Json][] = [];
  const entra: { title: string; due_date: string; due_time: string | null; recurrence_days: number; private: boolean; assigned_to: null }[] = [];
  antigos.forEach(o => {
    const n = novos.find(x => x.k === o.k);
    tarefas
      .filter(t => minhaDaAgenda(t, eu) && normalizar(t.title) === normalizar(o.t) && o.wd.includes(diaDaSemana(t.due_date)))
      .forEach(t => {
        if (!n || !n.wd.includes(diaDaSemana(t.due_date))) return void sai.push(t.id);
        const p: Json = {};
        if (normalizar(n.t) !== normalizar(t.title)) p.title = n.t;
        if ((t.due_time || '').slice(0, 5) !== (n.at || '')) p.due_time = n.at || null;
        if (Object.keys(p).length) muda.push([t.id, p]);
      });
  });
  novos.forEach(x =>
    x.wd.forEach(d => {
      const nome = (t: TarefaDaAgenda) => (muda.find(([id]) => id === t.id)?.[1].title as string | undefined) ?? t.title;
      if (tarefas.some(t => minhaDaAgenda(t, eu) && !sai.includes(t.id) && normalizar(nome(t)) === normalizar(x.t) && diaDaSemana(t.due_date) === d)) return;
      entra.push({ title: x.t.slice(0, 80), due_date: somarDias(hoje, (d - wd0 + 7) % 7), due_time: x.at || null, recurrence_days: 7, private: true, assigned_to: null });
    }),
  );
  return { entra, sai, muda };
}

/** montar_dieta: a linha de goals da dieta (src/dados/regras/habitos/dieta.ts, montarDieta), sem medidas caseiras (a IA manda g, ml ou un). */
export function lerDieta(a: Json, cfg0: Json | null, novoId: () => string = idCurto): { title: string; target: number; cfg: Json } | Erro {
  const title = a.titulo === undefined || a.titulo === '' ? 'Dieta' : texto(a.titulo, 60);
  if (!title) return { erro: 'O nome tem de 1 a 60 letras.' };
  if (!Array.isArray(a.refeicoes) || !a.refeicoes.length) return { erro: 'Mande pelo menos uma refeição com alimentos.' };
  if (a.refeicoes.length > 8) return { erro: 'No máximo 8 refeições por dia.' };
  const antes: RefeicaoDieta[] = Array.isArray(cfg0?.meals) ? (cfg0!.meals as RefeicaoDieta[]) : [];
  const meals: RefeicaoDieta[] = [];
  for (const r of a.refeicoes as Json[]) {
    const n = typeof r?.nome === 'string' && r.nome.trim() ? r.nome.trim().slice(0, 30) : 'Refeição';
    if (r.hora !== undefined && r.hora !== '' && !(typeof r.hora === 'string' && HORA.test(r.hora))) return { erro: `A hora de "${n}" é HH:MM.` };
    const m0 = antes.find(m => m.n.toLowerCase() === n.toLowerCase() && !meals.some(q => q.id === m.id));
    const foods: Json[] = [];
    for (const fd of (Array.isArray(r.alimentos) ? r.alimentos : []) as Json[]) {
      const fn = typeof fd?.nome === 'string' ? fd.nome.trim().slice(0, 40) : '';
      if (!fn) continue;
      const q = Number(fd.quantidade), u = fd.unidade;
      if (u !== 'g' && u !== 'ml' && u !== 'un') return { erro: `A unidade de ${fn} é g, ml ou un.` };
      if (!(q > 0 && q <= 5000)) return { erro: `Diga quanto de ${fn.toLowerCase()} por pessoa por dia, como ${u === 'un' ? '2' : '150'}.` };
      // o alimento que já estava (mesmo nome) guarda o preço, o pacote e o produto que a pessoa ligou
      const velho = ((m0?.foods ?? []) as Json[]).find(x => String(x.n).toLowerCase() === fn.toLowerCase());
      const { m: _m, mq: _mq, ...resto } = velho ?? {};
      const x = fd._x && typeof fd._x === 'object' ? (fd._x as Json) : null;
      const id = idDaVolta(x?.id) ?? (velho?.id as string | undefined) ?? novoId();
      foods.push({ ...(x ? extrasDaVolta(x) : velho && velho.u === u ? resto : {}), id, n: fn, q: Math.round(q * 10) / 10, u });
      if (foods.length >= 15) break;
    }
    if (!foods.length) return { erro: `Diga os alimentos de "${n}".` };
    const volta = idDaVolta(r._id);
    meals.push({ id: (volta && !meals.some(q => q.id === volta) ? volta : null) || m0?.id || novoId(), n, at: typeof r.hora === 'string' && HORA.test(r.hora) ? r.hora : '', foods });
  }
  const wd = a.dias === undefined ? [0, 1, 2, 3, 4, 5, 6] : diasDaSemanaDe(a.dias);
  if (!wd.length) return { erro: 'Escolha pelo menos um dia da dieta.' };
  const ppl = a.pessoas === undefined ? Number(cfg0?.ppl) || 1 : Math.round(Number(a.pessoas));
  if (!(ppl >= 1 && ppl <= 20)) return { erro: 'Pessoas: de 1 a 20.' };
  const c0 = cfg0 ?? {};
  const cfg = { ...c0, per: ['w', 'f', 'm'].includes(c0.per as string) ? c0.per : 'w', bud: c0.bud ?? null, wd, ppl, warn: c0.warn ?? true, show: c0.show ?? null, meals };
  if (!cabe(cfg)) return { erro: 'A dieta ficou grande demais para o Homya: use até uns 16 alimentos no total, com nomes curtos.' };
  return { title, target: meals.length * wd.length, cfg };
}

/** A volta de montar_dieta: as refeições de antes, com os ids e o que cada alimento guardava (preço, pacote, produto, medida). */
export function refeicoesDoCfg(cfg: Json | null): Json[] {
  return (Array.isArray(cfg?.meals) ? (cfg!.meals as RefeicaoDieta[]) : []).map(m => ({
    nome: m.n, ...(m.at ? { hora: m.at } : {}), _id: m.id,
    alimentos: (m.foods ?? []).map(f => ({
      nome: String(f.n), quantidade: Number(f.q) || 1, unidade: ['g', 'ml', 'un'].includes(f.u as string) ? f.u : 'g', _x: { id: f.id, ...extrasDaVolta(f) },
    })),
  }));
}

export function estruturaDoTreinoEDieta(gs: { id: string; title: string; kind: string; status: string; cfg: Json | null }[]) {
  const nomesDias = (L: unknown) => diasDaSemanaDe(L).map(d => DIAS_DA_SEMANA[d]);
  return {
    treinos: gs.filter(g => g.kind === 'gym').map(g => ({
      id: g.id, titulo: g.title, pausado: g.status === 'paused',
      treinos: treinosDoCfg(g.cfg).map(t => ({ nome: String(t.nome), dias: nomesDias(t.dias), hora: (t.hora as string | undefined) ?? null, exercicios: t.exercicios as string[] })),
    })),
    dietas: gs.filter(g => g.kind === 'diet').map(g => ({
      id: g.id, titulo: g.title, pausado: g.status === 'paused', dias: nomesDias(g.cfg?.wd ?? [0, 1, 2, 3, 4, 5, 6]), pessoas: Number(g.cfg?.ppl) || 1,
      refeicoes: (Array.isArray(g.cfg?.meals) ? (g.cfg!.meals as RefeicaoDieta[]) : []).map(m => ({
        nome: m.n, hora: m.at || null, alimentos: (m.foods ?? []).map(f => `${f.n} ${Number(f.q)} ${String(f.u || 'g')}`),
      })),
    })),
  };
}
export function textoDoTreinoEDieta(s: ReturnType<typeof estruturaDoTreinoEDieta>): string {
  const L: string[] = [];
  for (const t of s.treinos)
    L.push(`Treino "${t.titulo}"${t.pausado ? ' (pausado)' : ''} · id ${t.id}\n` + t.treinos.map(p => `- ${p.nome}${p.dias.length ? ` (${p.dias.join(', ')}${p.hora ? ` às ${p.hora}` : ''})` : ''}: ${p.exercicios.join(', ')}`).join('\n'));
  for (const d of s.dietas)
    L.push(`Dieta "${d.titulo}"${d.pausado ? ' (pausada)' : ''}, ${d.pessoas} pessoa${d.pessoas === 1 ? '' : 's'}, ${d.dias.length === 7 ? 'todo dia' : d.dias.join(', ')} · id ${d.id}\n` +
      d.refeicoes.map(m => `- ${m.nome}${m.hora ? ` (${m.hora})` : ''}: ${m.alimentos.join(', ')}`).join('\n'));
  return L.length ? L.join('\n') : 'A pessoa ainda não tem treino nem dieta no Homya.';
}

/* ver_divisao: a mesma régua do app (Casa › Quem fez o quê): até 15 pontos de diferença da divisão igual é equilibrado */
export type ConclusaoLida = { user_id: string | null; points: number | null; completed_at: string; private: boolean };
export type TarefaDaCasa = { id: string; title: string; assigned_to: string | null; opts: Json | null; private: boolean | null };
export function estruturaDaDivisao(dias: number, moradores: { user_id: string; nome: string; papel: string }[], feitas: ConclusaoLida[], abertas: TarefaDaCasa[], eu: string) {
  const nome = (u: string | null) => (u === eu ? 'você' : moradores.find(m => m.user_id === u)?.nome ?? 'quem saiu');
  const daCasa = feitas.filter(x => !x.private), tot = daCasa.length;
  const ms = moradores.filter(m => m.papel !== 'dependente');
  const linhas = ms.map(m => {
    const meu = daCasa.filter(x => x.user_id === m.user_id);
    return {
      nome: nome(m.user_id), feitas: meu.length, pontos: meu.reduce((s, x) => s + (x.points || 0), 0),
      parte: tot ? Math.round((meu.length / tot) * 1000) / 10 : 0,
      abertas_com_ela: abertas.filter(t => !t.private && t.assigned_to === m.user_id).length,
    };
  });
  const igual = 100 / Math.max(1, ms.length);
  const equilibrada = ms.length < 2 || !tot || Math.max(...linhas.map(l => Math.abs(l.parte - igual))) <= 15;
  const rev = abertas.filter(t => !t.private && Array.isArray(t.opts?.r) && (t.opts!.r as unknown[]).length >= 2);
  return {
    dias, equilibrada, moradores: linhas,
    sem_ninguem: abertas.filter(t => !t.private && !t.assigned_to).slice(0, 30).map(t => ({ id: t.id, titulo: t.title })),
    revezando: rev.slice(0, 30).map(t => ({ id: t.id, titulo: t.title, ordem: (t.opts!.r as string[]).map(nome), vez_de: t.assigned_to ? nome(t.assigned_to) : null })),
  };
}
export function textoDaDivisao(s: ReturnType<typeof estruturaDaDivisao>): string {
  const tot = s.moradores.reduce((n, m) => n + m.feitas, 0);
  return [
    `Tarefas da casa feitas nos últimos ${s.dias} dias: ${tot}. ${tot ? (s.equilibrada ? 'Divisão equilibrada.' : 'Divisão desigual: dá para revezar mais.') : ''}`.trim(),
    ...s.moradores.map(m => `- ${m.nome}: ${m.feitas} feita${m.feitas === 1 ? '' : 's'} (${m.parte}%), ${m.abertas_com_ela} aberta${m.abertas_com_ela === 1 ? '' : 's'} com ela`),
    s.sem_ninguem.length ? `Sem ninguém (${s.sem_ninguem.length}): ${s.sem_ninguem.map(t => `${t.titulo} · id ${t.id}`).join('; ')}` : 'Toda tarefa aberta da casa tem alguém.',
    s.revezando.length ? `Revezando: ${s.revezando.map(t => `${t.titulo} (${t.ordem.join(' → ')}; vez de ${t.vez_de ?? 'ninguém'}) · id ${t.id}`).join('; ')}` : 'Nenhuma tarefa revezando.',
  ].join('\n');
}

/* ---------- rodada 6 (Gus, 07/12/2026: "o usuário consegue pedir pra criar, excluir, editar qualquer coisa?") ----------
   O que o app faz e a IA ainda não fazia: desmarcar tarefa feita; mudar item da lista, as outras listas e o item que volta sozinho;
   mudar gasto, renda, entradas extras e o acerto entre moradores; mural, filmes, remédios e o carro; pausar por uns dias.
   As mesmas gravações do app (src/dados/compras.ts, dinheiro.ts, pontos.ts, filmes.ts, remedios.ts, carro.ts e perfil.ts), com o RLS
   da pessoa: só quem anotou muda o gasto, a entrada, o acerto e o recado; só quem criou mexe no remédio. */
const SIM_NAO = { type: 'boolean' };
const NOME_ITEM = { type: 'string', maxLength: 60, description: 'o nome do item como está na lista' };
export const COMBUSTIVEIS: Record<string, string> = { gasolina: 'g', etanol: 'e', diesel: 'd', eletrico: 'k' };
export const NOME_COMBUSTIVEL: Record<string, string> = { g: 'gasolina', e: 'etanol', d: 'diesel', k: 'recarga' };
FERRAMENTAS.push(
  {
    name: 'reabrir_tarefa',
    title: 'Desmarcar tarefa feita',
    description: 'Volta uma tarefa marcada como feita para aberta (tira os pontos; na que repete, some a próxima que nasceu). Pegue o id em ver_tarefas com situacao="feitas". Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { tarefa_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['tarefa_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'mudar_item_compra',
    title: 'Mudar item da lista',
    description: 'Muda o nome ou a quantidade de um item da lista do mercado ("" na quantidade tira). Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: { item: NOME_ITEM, titulo: { type: 'string', maxLength: 60 }, quantidade: { type: 'string', maxLength: 20 }, confirmado: CONFIRMADO },
      required: ['item', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'repetir_na_lista',
    title: 'Item que volta sozinho',
    description: 'Faz um item voltar sozinho para a lista do mercado a cada tantos dias (ex.: café a cada 15 dias). a_cada_dias=0 para de voltar.',
    inputSchema: {
      type: 'object',
      properties: { item: { type: 'string', maxLength: 60 }, a_cada_dias: { type: 'integer', minimum: 0, maximum: 180 } },
      required: ['item', 'a_cada_dias'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'ver_outras_listas',
    title: 'Ver as outras listas',
    description: 'Mostra as outras listas de compras (farmácia, casa, presentes, o que a pessoa criou) com o que falta comprar em cada uma.',
    inputSchema: { type: 'object', properties: { lista: { type: 'string', maxLength: 40, description: 'só esta lista; vazio = todas' } }, additionalProperties: false },
    annotations: LEITURA,
  },
  {
    name: 'adicionar_outra_lista',
    title: 'Pôr numa outra lista',
    description:
      'Põe itens numa outra lista de compras que não é a do mercado (farmácia, casa, presentes); a lista nasce se não existir. ' +
      'Lista que já existe segue o "quem vê" dela; lista nova é só da pessoa, a não ser so_minha=false. Até 20 itens; não repete o que já está.',
    inputSchema: {
      type: 'object',
      properties: { lista: { type: 'string', maxLength: 40 }, itens: { type: 'array', items: { type: 'string', maxLength: 80 }, minItems: 1, maxItems: 20 }, so_minha: SIM_NAO },
      required: ['lista', 'itens'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'tirar_da_outra_lista',
    title: 'Tirar de uma outra lista',
    description: 'Tira itens de uma outra lista de compras (pelo nome). Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: { lista: { type: 'string', maxLength: 40 }, itens: { type: 'array', items: { type: 'string', maxLength: 80 }, minItems: 1, maxItems: 20 }, confirmado: CONFIRMADO },
      required: ['lista', 'itens', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'editar_gasto',
    title: 'Mudar gasto',
    description: 'Muda o nome, o valor, o dia, o tipo ou se o gasto é da casa. Só quem anotou muda. Pegue o id em ver_gastos. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        gasto_id: { type: 'string' }, titulo: { type: 'string', maxLength: 40 }, valor: VALOR, dia: { type: 'string', description: 'AAAA-MM-DD' },
        tipo: { type: 'string', enum: TIPOS_DE_GASTO }, da_casa: SIM_NAO, confirmado: CONFIRMADO,
      },
      required: ['gasto_id', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'mudar_renda',
    title: 'Mudar a renda',
    description: 'Muda a renda de todo mês da pessoa (o salário), em reais. casa_ve=true deixa a casa ver o valor. Só a renda da própria pessoa. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { valor: VALOR, casa_ve: SIM_NAO, confirmado: CONFIRMADO }, required: ['valor', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'mudar_quanto_ponho',
    title: 'Mudar quanto eu ponho na casa',
    description: 'Muda quanto a pessoa põe na casa por mês, em reais (Finanças › Quanto cada um põe). A casa vê o valor de cada um, nunca o salário. valor=0 tira o valor. Só o valor da própria pessoa. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { valor: { type: 'number', minimum: 0, maximum: 9999999.99 }, confirmado: CONFIRMADO }, required: ['valor', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'anotar_entrada',
    title: 'Anotar entrada extra',
    description: 'Anota um dinheiro que entrou além da renda (freela, venda, presente, aluguel recebido). Só neste mês, ou todo_mes=true. Por padrão só a pessoa vê.',
    inputSchema: {
      type: 'object',
      properties: { titulo: { type: 'string', maxLength: 40 }, valor: VALOR, mes: { type: 'string', description: 'AAAA-MM; vazio = mês atual' }, todo_mes: SIM_NAO, so_minha: SIM_NAO },
      required: ['titulo', 'valor'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'editar_entrada',
    title: 'Mudar entrada extra',
    description: 'Muda o nome, o valor ou se a entrada extra repete todo mês. Pegue o id em ver_renda. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: { entrada_id: { type: 'string' }, titulo: { type: 'string', maxLength: 40 }, valor: VALOR, todo_mes: SIM_NAO, confirmado: CONFIRMADO },
      required: ['entrada_id', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'apagar_entrada',
    title: 'Apagar entrada extra',
    description: 'Apaga uma entrada extra. Pegue o id em ver_renda. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { entrada_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['entrada_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'acertar',
    title: 'Anotar acerto',
    description:
      'Anota um acerto de dinheiro entre quem mora na casa (o "Acertar" de Finanças): com = o nome da outra pessoa; recebi=true quando a pessoa recebeu, ' +
      'false quando ela pagou. Só anota no Homya, não transfere dinheiro. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: { com: { type: 'string', maxLength: 60 }, valor: VALOR, recebi: SIM_NAO, confirmado: CONFIRMADO },
      required: ['com', 'valor', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'apagar_acerto',
    title: 'Apagar acerto',
    description: 'Apaga um acerto que a pessoa anotou (pelo id que acertar devolveu). Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { acerto_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['acerto_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'ver_mural',
    title: 'Ver o mural da casa',
    description: 'Mostra os últimos recados do mural da casa, com quem escreveu.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: LEITURA,
  },
  {
    name: 'escrever_no_mural',
    title: 'Escrever no mural',
    description: 'Deixa um recado no mural da casa (a casa toda vê). Escreva como a pessoa falaria, curto.',
    inputSchema: { type: 'object', properties: { texto: { type: 'string', maxLength: 500 } }, required: ['texto'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'apagar_do_mural',
    title: 'Apagar recado',
    description: 'Apaga um recado do mural. Só quem escreveu apaga. Pegue o id em ver_mural. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { recado_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['recado_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'ver_filmes',
    title: 'Ver filmes e séries',
    description: 'Mostra os filmes e séries que a casa quer ver e os últimos que viu.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: LEITURA,
  },
  {
    name: 'adicionar_filme',
    title: 'Pôr filme ou série',
    description: 'Põe um filme ou série em "Para assistir" da casa (ja_vi=true vai direto para o que já viu hoje). Não repete o que já está.',
    inputSchema: {
      type: 'object',
      properties: { titulo: { type: 'string', maxLength: 120 }, ano: { type: 'integer', minimum: 1888, maximum: 2100 }, ja_vi: SIM_NAO },
      required: ['titulo'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'marcar_filme_visto',
    title: 'Marcar filme como visto',
    description: 'Marca um filme ou série como visto hoje (visto=false volta para a fila de "Para assistir"). Pegue o id em ver_filmes.',
    inputSchema: { type: 'object', properties: { filme_id: { type: 'string' }, visto: { type: 'boolean', default: true } }, required: ['filme_id'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'apagar_filme',
    title: 'Tirar filme',
    description: 'Tira um filme ou série da lista. Só quem pôs tira. Pegue o id em ver_filmes. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { filme_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['filme_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'ver_receitas',
    title: 'Ver receitas e cardápio',
    description: 'As receitas da casa (e as só da pessoa) e o cardápio dos próximos 7 dias (o prato de cada dia e refeição, quem cozinha, se já comeram). ' +
      'A receita inteira (passo a passo, porções, custo, kcal e macros, o que falta): ver_receita. Filtros: texto, categoria, favoritas, molhos, ate_minutos, ate_kcal, dificuldade.',
    inputSchema: { type: 'object', properties: { ...FILTROS_RECEITAS }, additionalProperties: false },
    annotations: LEITURA,
  },
  {
    name: 'salvar_receita',
    title: 'Salvar receita',
    description:
      'Salva uma receita no Cardápio da semana (em Compras), ou muda uma que já existe (receita_id, de ver_receitas: só o que mandar muda). ' +
      'itens: o que vai, um por linha, COM a quantidade na frente ("600 g de peito de frango", "1 creme de leite"), com o mesmo nome que a casa compra. ' +
      'passos: o passo a passo, um passo curto por item, na ordem, com o tempo quando houver ("Refogue a cebola por 3 minutos"). ' +
      'kcal: de UMA porção (estimativa). Para achar receitas, pode pesquisar; ao trocar um ingrediente, mande a lista de itens inteira de novo. ' +
      'Por padrão é da casa; so_minha=true só a pessoa vê. Também os detalhes: categorias, dificuldade, preparo e cozimento, utensílios, dicas, erros comuns, notas, links, foto (link), molho e macros. ' +
      'Para mudar um ingrediente ou um passo só (com tempo, fogo, temperatura): mudar_receita.',
    inputSchema: {
      type: 'object',
      properties: {
        ...CAMPOS_DE_DETALHE,
        receita_id: { type: 'string', description: 'para mudar uma receita que já existe' },
        titulo: { type: 'string', maxLength: 80 },
        itens: { type: 'array', items: { type: 'string', maxLength: 80 }, minItems: 1, maxItems: 40 },
        porcoes: { type: 'integer', minimum: 1, maximum: 50 },
        minutos: { type: 'integer', minimum: 1, maximum: 1440 },
        kcal: { type: 'integer', minimum: 0, maximum: 5000, description: 'kcal de uma porção' },
        passos: { type: 'array', items: { type: 'string', maxLength: 300 }, maxItems: 30 },
        so_minha: SIM_NAO,
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'por_no_cardapio',
    title: 'Pôr no cardápio',
    description:
      'Põe um prato num dia do cardápio (refeicao: jantar, almoco, cafe ou lanche; padrão jantar), pela receita (receita_id) ou só pelo nome (titulo). ' +
      'Troca o que já estava naquele dia e refeição. Para montar a semana, use fazer_varios ou proponha um por dia.',
    inputSchema: {
      type: 'object',
      properties: {
        dia: { type: 'string', description: 'AAAA-MM-DD' },
        refeicao: { type: 'string', enum: ['jantar', 'almoco', 'cafe', 'lanche'] },
        receita_id: { type: 'string' },
        titulo: { type: 'string', maxLength: 80 },
      },
      required: ['dia'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'apagar_receita',
    title: 'Apagar receita',
    description: 'Apaga uma receita (os dias do cardápio com ela ficam só com o nome). Pegue o id em ver_receitas. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { receita_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['receita_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'ver_remedios',
    title: 'Ver remédios',
    description: 'Mostra os remédios que a pessoa cadastrou: horários, dose e até quando.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: LEITURA,
  },
  {
    name: 'criar_remedio',
    title: 'Cadastrar remédio',
    description:
      'Cadastra um remédio que a pessoa JÁ toma, com o nome, a dose e os horários que ELA disse (nunca sugira remédio ou dose). ' +
      'Cada horário vira um lembrete no Hoje. Todo dia, ou só nos dias_da_semana (0 = domingo). ate = o último dia (vazio = uso contínuo). Por padrão só a pessoa vê.',
    inputSchema: {
      type: 'object',
      properties: {
        nome: { type: 'string', maxLength: 80 }, dose: { type: 'string', maxLength: 40, description: 'ex.: 1 comprimido' },
        horarios: { type: 'array', items: { type: 'string', description: 'HH:MM' }, minItems: 1, maxItems: 8 },
        dias_da_semana: { type: 'array', items: { type: 'integer', minimum: 0, maximum: 6 }, maxItems: 7 },
        comeca: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' }, ate: { type: 'string', description: 'AAAA-MM-DD' }, so_minha: SIM_NAO,
      },
      required: ['nome', 'horarios'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'parar_remedio',
    title: 'Parar remédio',
    description: 'Encerra o tratamento hoje: os horários saem do Hoje e o histórico das doses fica. Pegue o id em ver_remedios. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { remedio_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['remedio_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'retomar_remedio',
    title: 'Voltar a tomar remédio',
    description: 'Volta um remédio que foi parado hoje (os mesmos horários). ate = o novo último dia, se a pessoa disse.',
    inputSchema: { type: 'object', properties: { remedio_id: { type: 'string' }, ate: { type: 'string', description: 'AAAA-MM-DD' } }, required: ['remedio_id'], additionalProperties: false },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'apagar_remedio',
    title: 'Apagar remédio',
    description: 'Apaga o remédio com todos os horários (cadastrado por engano). Para quem terminou o tratamento, prefira parar_remedio. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { remedio_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['remedio_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'ver_carro',
    title: 'Ver o carro',
    description: 'Mostra o carro ou a moto da casa e os últimos abastecimentos (valor, preço do litro, km).',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: LEITURA,
  },
  {
    name: 'abastecer',
    title: 'Anotar abastecimento',
    description:
      'Anota um abastecimento: o valor pago e, se a pessoa disse, o preço do litro ou os litros (sem nenhum dos dois, usa o último preço desse combustível). ' +
      'carro = o nome, se a casa tiver mais de um.',
    inputSchema: {
      type: 'object',
      properties: {
        carro: { type: 'string', maxLength: 60 }, valor: VALOR, preco_litro: { type: 'number', exclusiveMinimum: 0, maximum: 100 }, litros: { type: 'number', exclusiveMinimum: 0, maximum: 1000 },
        combustivel: { type: 'string', enum: Object.keys(COMBUSTIVEIS), default: 'gasolina' }, km: { type: 'integer', minimum: 0, maximum: 9999999 },
        tanque_cheio: SIM_NAO, dia: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' },
      },
      required: ['valor'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'apagar_abastecimento',
    title: 'Apagar abastecimento',
    description: 'Apaga um abastecimento anotado. Pegue o id em ver_carro. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { abastecimento_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['abastecimento_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
  {
    name: 'pausar_dias',
    title: 'Pausar por uns dias',
    description:
      'Pausa a pessoa por uns dias (férias, viagem, doente), até 30 dias: até o dia "ate", sem cobrança de tarefa nem perda de sequência. ate="" encerra a pausa agora. ' +
      'Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { ate: { type: 'string', description: 'AAAA-MM-DD, o último dia; "" encerra' }, confirmado: CONFIRMADO }, required: ['ate', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
);
for (const f of FERRAMENTAS) if (f.name !== 'ver_casas') (f.inputSchema.properties as Json).casa ??= CAMPO_CASA;
for (const f of FERRAMENTAS) NOMES.add(f.name);
const saida6: Record<string, Json> = {
  ver_outras_listas: obj({ listas: lista(obj({ lista: S, itens: lista(S) }, ['lista', 'itens'])) }, ['listas']),
  ver_mural: obj({ recados: lista(obj({ id: S, de: S, texto: S, dia: S, seu: B }, ['id', 'texto'])) }, ['recados']),
  ver_filmes: obj({ para_ver: lista(obj({ id: S, titulo: S, ano: NN, visto_em: SN }, ['id', 'titulo'])), vistos: lista(obj({ id: S, titulo: S, ano: NN, visto_em: SN }, ['id', 'titulo'])) }, ['para_ver', 'vistos']),
  ver_receitas: obj({ receitas: lista(obj({ id: S, nome: S, itens: lista(S), porcoes: NN, minutos: NN, kcal: NN, so_minha: B, passos: N }, ['id', 'nome'])), cardapio: lista(obj({ dia: S, refeicao: S, prato: S, receita_id: SN, comeram: B }, ['dia', 'refeicao', 'prato'])) }, ['receitas', 'cardapio']),
  ver_remedios: obj({ remedios: lista(obj({ id: S, nome: S, dose: S, horarios: lista(S), dias_da_semana: { type: ['array', 'null'], items: N }, ate: SN, so_minha: B }, ['id', 'nome', 'horarios'])) }, ['remedios']),
  ver_carro: obj({ carros: lista(obj({ id: S, nome: S, abastecimentos: lista(obj({ id: S, dia: S, valor: N, preco_litro: N, combustivel: S, km: NN }, ['id', 'dia', 'valor'])) }, ['id', 'nome'])) }, ['carros']),
};
for (const [n, o] of Object.entries(saida6)) FERRAMENTAS.find(f => f.name === n)!.outputSchema = o;
FERRAMENTAS.find(f => f.name === 'ver_renda')!.outputSchema = obj(
  { mes: S, renda: NN, moeda: SN, extras: lista(obj({ id: S, titulo: S, valor: N, moeda: SN, repete: B, so_minha: B })), total: NN, totais_por_moeda: { type: 'object', additionalProperties: N } },
  ['mes', 'extras', 'totais_por_moeda'],
);

/** Acha itens pelo nome (sem acento e maiúscula), como tirar_da_lista. */
export function acharPorNome<T extends { title: string }>(nome: string, itens: T[]): T[] {
  const k = normalizar(nome);
  return itens.filter(i => normalizar(i.title) === k);
}
const lerNomes = (v: unknown, max: number): string[] | Erro => {
  if (!Array.isArray(v) || !v.length || v.length > 20) return { erro: 'Mande de 1 a 20 itens.' };
  const r: string[] = [];
  for (const x of v) {
    const t = texto(x, max);
    if (!t) return { erro: `Cada item é um nome de até ${max} letras.` };
    if (!r.some(y => normalizar(y) === normalizar(t))) r.push(t);
  }
  return r;
};

/** mudar_item_compra: o item (pelo nome) e o que muda. */
export function lerMudarItem(a: Json, naLista: { id: string; title: string; quantity: string | null }[]): { id: string; mudar: Json; antes: { title: string; quantity: string | null }; resumo: string[] } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  const nome = texto(a.item, 60);
  if (!nome) return { erro: 'item: o nome como está na lista.' };
  const [i] = acharPorNome(nome, naLista);
  if (!i) return { erro: `"${nome}" não está na lista do mercado.` };
  const mudar: Json = {}, resumo: string[] = [];
  if (tem(a, 'titulo')) {
    const t = texto(a.titulo, 60);
    if (!t) return { erro: 'Nome de até 60 letras.' };
    if (t !== i.title) { mudar.title = t; resumo.push(`nome "${t}"`); }
  }
  if (a.quantidade !== undefined) {
    if (a.quantidade === '' || a.quantidade === null) { mudar.quantity = null; resumo.push('sem quantidade'); }
    else {
      const q = texto(a.quantidade, 20);
      if (!q) return { erro: 'Quantidade de até 20 letras (ex.: 2 un, 1 kg).' };
      mudar.quantity = q; resumo.push(`quantidade ${q}`);
    }
  }
  if (!resumo.length) return { erro: 'Diga o que muda: titulo ou quantidade.' };
  return { id: i.id, mudar, antes: { title: i.title, quantity: i.quantity }, resumo };
}

/** repetir_na_lista: o prazo mora no frequente do produto (shopping_templates), como o repetirNaLista do app. */
export function lerRepetir(a: Json, hoje: string): { nome: string; dias: number | null; proxima: string | null } | Erro {
  const nome = texto(a.item, 60);
  if (!nome) return { erro: 'item: o nome do produto.' };
  const d = a.a_cada_dias;
  if (!(Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 180)) return { erro: 'a_cada_dias: de 1 a 180, ou 0 para parar.' };
  return d === 0 ? { nome, dias: null, proxima: null } : { nome, dias: d as number, proxima: somarDias(hoje, d as number) };
}

export type OutroLido = { id: string; list: string; title: string; done: boolean; private: boolean; created_by: string };
/** O nome da lista como já existe (sem acento e maiúscula), senão o que veio. */
export function nomeDaOutraLista(v: unknown, outros: { list: string }[]): string | null {
  const n = texto(v, 40);
  if (!n) return null;
  return outros.find(o => normalizar(o.list) === normalizar(n))?.list ?? n;
}
/** adicionar_outra_lista: os novos (sem os que já estão abertos na lista) e o "quem vê". */
export function lerOutraLista(a: Json, outros: OutroLido[]): { lista: string; novos: string[]; repetidos: string[]; soMinha: boolean } | Erro {
  const lista = nomeDaOutraLista(a.lista, outros);
  if (!lista) return { erro: 'lista: o nome da lista (até 40 letras).' };
  if (normalizar(lista) === 'mercado') return { erro: 'A lista do mercado é adicionar_compras.' };
  const nomes = lerNomes(a.itens, 80);
  if (ehErro(nomes)) return nomes;
  const abertos = outros.filter(o => o.list === lista && !o.done);
  const novos = nomes.filter(n => !acharPorNome(n, abertos).length), repetidos = nomes.filter(n => acharPorNome(n, abertos).length);
  const existe = outros.some(o => o.list === lista);
  const soMinha = typeof a.so_minha === 'boolean' ? a.so_minha : existe ? outros.some(o => o.list === lista && o.private) : true;
  return { lista, novos, repetidos, soMinha };
}
export const linhaOutro = (titulo: string, lista: string, soMinha: boolean, casa: string, eu: string) => ({
  household_id: casa, list: lista, title: titulo, private: soMinha, price: null, link: null, done: false, done_at: null, created_by: eu, repeat_days: null, repeat_until: null, room: null,
});
export function textoDasOutrasListas(outros: OutroLido[], so: string | null): string {
  const abertos = outros.filter(o => !o.done && (!so || normalizar(o.list) === normalizar(so)));
  if (!abertos.length) return so ? `Nada a comprar em "${so}".` : 'Nenhuma outra lista com itens a comprar.';
  const por = new Map<string, OutroLido[]>();
  for (const o of abertos) por.set(o.list, [...(por.get(o.list) ?? []), o]);
  return [...por].map(([l, xs]) => `${l}${xs.some(x => x.private) ? ' (só sua)' : ''}: ${xs.map(x => x.title).join(', ')}`).join('\n');
}

/** editar_gasto: o que muda (no formato de expenses). */
export function lerEdicaoGasto(a: Json): { id: string; mudar: Json; resumo: string[] } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  const id = lerId(a.gasto_id);
  if (!id) return { erro: 'gasto_id inválido: pegue o id em ver_gastos.' };
  const mudar: Json = {}, resumo: string[] = [];
  if (tem(a, 'titulo')) {
    const t = texto(a.titulo, 40);
    if (!t) return { erro: 'Nome de até 40 letras.' };
    mudar.title = t; resumo.push(`nome "${t}"`);
  }
  if (tem(a, 'valor')) {
    if (!ehValor(a.valor)) return { erro: 'Valor em reais, maior que zero.' };
    mudar.amount = centavos(a.valor); resumo.push(reais(mudar.amount as number, null));
  }
  if (tem(a, 'dia')) {
    if (!ehDia(a.dia)) return { erro: 'Dia no formato AAAA-MM-DD.' };
    mudar.day = a.dia; resumo.push(`dia ${dm(a.dia as string)}`);
  }
  if (tem(a, 'tipo')) {
    if (!TIPOS_DE_GASTO.includes(a.tipo as string)) return { erro: `tipo: um de ${TIPOS_DE_GASTO.join(', ')}.` };
    mudar.category = a.tipo; resumo.push(`tipo ${a.tipo}`);
  }
  if (tem(a, 'da_casa')) {
    if (typeof a.da_casa !== 'boolean') return { erro: 'da_casa: true ou false.' };
    mudar.private = !a.da_casa; resumo.push(a.da_casa ? 'da casa' : 'só seu');
  }
  if (!resumo.length) return { erro: 'Diga o que muda: titulo, valor, dia, tipo ou da_casa.' };
  return { id, mudar, resumo };
}

export function lerRenda(a: Json): { valor: number; casaVe: boolean | undefined } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  if (!ehValor(a.valor)) return { erro: 'Valor em reais, maior que zero.' };
  if (a.casa_ve !== undefined && typeof a.casa_ve !== 'boolean') return { erro: 'casa_ve: true ou false.' };
  return { valor: centavos(a.valor), casaVe: a.casa_ve as boolean | undefined };
}

/* quanto a pessoa põe na casa por mês (house_contribs, DEC-M-231): 0 tira o valor */
export function lerQuantoPonho(a: Json): { valor: number } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  if (typeof a.valor !== 'number' || !Number.isFinite(a.valor) || a.valor < 0 || a.valor >= 10000000) return { erro: 'Valor em reais, de 0 (tirar) até 9.999.999,99.' };
  return { valor: centavos(a.valor) };
}

export type NovaEntrada = { titulo: string; valor: number; mes: string; todoMes: boolean; soMinha: boolean };
export function lerNovaEntrada(a: Json, hoje: string): NovaEntrada | Erro {
  const titulo = texto(a.titulo, 40);
  if (!titulo) return { erro: 'Dê um nome de até 40 letras.' };
  if (!ehValor(a.valor)) return { erro: 'Valor em reais, maior que zero.' };
  const mes = lerMes(a.mes, hoje);
  if (!mes) return { erro: 'Mês no formato AAAA-MM.' };
  return { titulo, valor: centavos(a.valor), mes, todoMes: a.todo_mes === true, soMinha: a.so_minha !== false };
}
/** A linha de income_extras como o salvarExtra do app grava (o mês é o primeiro dia). */
export const linhaEntrada = (e: NovaEntrada, casa: string, eu: string) => ({
  household_id: casa, user_id: eu, month: e.mes, title: e.titulo, amount: e.valor, currency: null, recurring: e.todoMes, private: e.soMinha,
});
export function lerEdicaoEntrada(a: Json): { id: string; mudar: Json; resumo: string[] } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  const id = lerId(a.entrada_id);
  if (!id) return { erro: 'entrada_id inválido: pegue o id em ver_renda.' };
  const mudar: Json = {}, resumo: string[] = [];
  if (tem(a, 'titulo')) {
    const t = texto(a.titulo, 40);
    if (!t) return { erro: 'Nome de até 40 letras.' };
    mudar.title = t; resumo.push(`nome "${t}"`);
  }
  if (tem(a, 'valor')) {
    if (!ehValor(a.valor)) return { erro: 'Valor em reais, maior que zero.' };
    mudar.amount = centavos(a.valor); resumo.push(reais(mudar.amount as number, null));
  }
  if (tem(a, 'todo_mes')) {
    if (typeof a.todo_mes !== 'boolean') return { erro: 'todo_mes: true ou false.' };
    mudar.recurring = a.todo_mes; resumo.push(a.todo_mes ? 'todo mês' : 'só um mês');
  }
  if (!resumo.length) return { erro: 'Diga o que muda: titulo, valor ou todo_mes.' };
  return { id, mudar, resumo };
}

/** acertar: com quem (outra pessoa da casa), o valor e o lado. */
export function lerAcerto(a: Json, moradores: Morador[], eu: string): { outro: string; valor: number; recebi: boolean } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  if (!ehValor(a.valor)) return { erro: 'Valor em reais, maior que zero.' };
  const outro = lerQuem(a.com, moradores, eu, 'com');
  if (outro === null) return { erro: 'com: o nome de quem mora na casa.' };
  if (ehErro(outro)) return outro;
  if (outro === eu) return { erro: 'O acerto é com outra pessoa da casa.' };
  return { outro, valor: centavos(a.valor), recebi: a.recebi === true };
}

/** O recado do mural (o app corta em 500). */
export const lerRecado = (a: Json): string | Erro => {
  const t = typeof a.texto === 'string' ? a.texto.trim().slice(0, 500) : '';
  return t ? t : { erro: 'Escreva o recado (até 500 letras).' };
};

/** adicionar_filme: o nome ("Duna 2021" também vale, como lerFilme do app) e o ano. */
export function lerNovoFilme(a: Json, anoAgora: number): { titulo: string; ano: number | null; jaVi: boolean } | Erro {
  const s = typeof a.titulo === 'string' ? a.titulo.replace(/\s+/g, ' ').trim() : '';
  if (!s) return { erro: 'Dê o nome do filme ou série.' };
  const m = s.match(/^(.+?)\s*\(?((?:18|19|20)\d\d)\)?$/), y = m ? Number(m[2]) : null;
  const doNome = y && y >= 1888 && y <= anoAgora + 3 ? { titulo: m![1].trim().slice(0, 120), ano: y } : { titulo: s.slice(0, 120), ano: null };
  const ano = Number.isInteger(a.ano) && (a.ano as number) >= 1888 && (a.ano as number) <= anoAgora + 3 ? (a.ano as number) : doNome.ano;
  return { titulo: doNome.titulo, ano, jaVi: a.ja_vi === true };
}
export const linhaFilme = (f: { titulo: string; ano: number | null; jaVi: boolean }, casa: string, eu: string, hoje: string) => ({
  household_id: casa, tmdb_id: null, title: f.titulo, year: f.ano, poster: null, genres: [], overview: null, runtime: null, session_at: null,
  watched_on: f.jaVi ? hoje : null, watched_by: f.jaVi ? [eu] : [], created_by: eu,
});
/** Marcar visto (hoje, com a pessoa entre quem viu) ou voltar para "Para ver" (o naoVisto do app). */
export const vistoDoFilme = (visto: boolean, watchedBy: string[] | null, eu: string, hoje: string) =>
  visto ? { watched_on: hoje, watched_by: [...new Set([...(watchedBy ?? []), eu])].slice(0, 12) } : { watched_on: null, watched_by: [], session_at: null };

/* ---------- receita e cardápio (v228): as mesmas regras do app (src/dados/regras/cardapio.ts) ---------- */
export type NovaReceita = { title?: string; items?: string[]; servings?: number | null; minutes?: number | null; kcal?: number | null; steps?: string | null; private?: boolean };
const inteiroEntre = (v: unknown, a: number, b: number) => (Number.isInteger(v) && (v as number) >= a && (v as number) <= b ? (v as number) : null);
/** salvar_receita: só o que veio (para mudar); novo = precisa de nome e do que vai. Os passos viram uma linha cada (o app numera). */
export function lerReceita(a: Json, novo: boolean): NovaReceita | Erro {
  const r: NovaReceita = {};
  if (typeof a.titulo === 'string') {
    const t = a.titulo.replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!t) return { erro: 'Dê o nome da receita.' };
    r.title = t;
  }
  if (Array.isArray(a.itens)) {
    const it = a.itens.filter((x): x is string => typeof x === 'string').map(x => x.replace(/\s+/g, ' ').trim().slice(0, 80)).filter(Boolean).slice(0, 40);
    if (!it.length) return { erro: 'Escreva o que vai na receita, um por linha.' };
    r.items = it;
  }
  if ('porcoes' in a) r.servings = inteiroEntre(a.porcoes, 1, 50);
  if ('minutos' in a) r.minutes = inteiroEntre(a.minutos, 1, 1440);
  if ('kcal' in a) r.kcal = inteiroEntre(a.kcal, 0, 5000);
  if (Array.isArray(a.passos)) {
    const ps = a.passos.filter((x): x is string => typeof x === 'string').map(x => x.replace(/\s+/g, ' ').replace(/^\s*\d{1,2}\s*[.)\-–:]\s*/, '').trim().slice(0, 300)).filter(Boolean).slice(0, 30);
    r.steps = ps.length ? ps.join('\n').slice(0, 4000) : null;
  }
  if (typeof a.so_minha === 'boolean') r.private = a.so_minha;
  if (novo && (!r.title || !r.items)) return { erro: 'Para salvar uma receita nova, mande o nome (titulo) e o que vai (itens).' };
  if (!novo && !Object.keys(r).length) return { erro: 'Diga o que mudar na receita.' };
  return r;
}
export const REFEICOES_CARDAPIO = ['jantar', 'almoco', 'cafe', 'lanche'] as const;
/** por_no_cardapio: o dia (de hoje a 60 dias), a refeição e a receita ou o nome. */
export function lerPrato(a: Json, hoje: string): { dia: string; refeicao: string; receitaId: string | null; titulo: string | null } | Erro {
  const dia = typeof a.dia === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(a.dia) ? a.dia : '';
  if (!dia) return { erro: 'Mande o dia em AAAA-MM-DD.' };
  if (dia < somarDias(hoje, -7) || dia > somarDias(hoje, 60)) return { erro: 'O cardápio vai de uma semana atrás até 60 dias para frente.' };
  const refeicao = typeof a.refeicao === 'string' && (REFEICOES_CARDAPIO as readonly string[]).includes(a.refeicao) ? a.refeicao : 'jantar';
  const receitaId = lerId(a.receita_id);
  const titulo = typeof a.titulo === 'string' ? a.titulo.replace(/\s+/g, ' ').trim().slice(0, 80) || null : null;
  if (!receitaId && !titulo) return { erro: 'Diga a receita (receita_id) ou o nome do prato (titulo).' };
  return { dia, refeicao, receitaId, titulo };
}

/* ---------- remédio: as mesmas linhas do app (src/dados/regras/remedios.ts, linhasDoRemedio), uma tarefa por horário ---------- */
export type NovoRemedio = { nome: string; dose: string; horarios: string[]; semana: number[] | null; inicio: string; ate: string | null; soMinha: boolean };
export function lerNovoRemedio(a: Json, hoje: string): NovoRemedio | Erro {
  const nome = typeof a.nome === 'string' ? a.nome.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
  if (!nome) return { erro: 'Escreva o nome do remédio.' };
  const dose = typeof a.dose === 'string' ? a.dose.replace(/\s+/g, ' ').trim().slice(0, 40) : '';
  if (!Array.isArray(a.horarios) || !a.horarios.length || a.horarios.length > 8) return { erro: 'horarios: de 1 a 8, no formato HH:MM.' };
  const hs: string[] = [];
  for (const h of a.horarios) {
    const x = typeof h === 'string' ? h.trim().replace(/^(\d):/, '0$1:') : '';
    if (!ehHora(x)) return { erro: 'Cada horário assim: 08:00.' };
    if (!hs.includes(x)) hs.push(x);
  }
  hs.sort();
  let semana: number[] | null = null;
  if (a.dias_da_semana !== undefined && a.dias_da_semana !== null) {
    if (!Array.isArray(a.dias_da_semana) || !a.dias_da_semana.every(d => Number.isInteger(d) && d >= 0 && d <= 6)) return { erro: 'dias_da_semana: números de 0 (domingo) a 6.' };
    semana = [...new Set(a.dias_da_semana as number[])].sort();
    if (!semana.length || semana.length === 7) semana = null;
  }
  const inicio = lerDia(a.comeca, hoje);
  if (!inicio) return { erro: 'comeca: AAAA-MM-DD.' };
  let ate: string | null = null;
  if (a.ate !== undefined && a.ate !== null && a.ate !== '') {
    if (!ehDia(a.ate)) return { erro: 'ate: AAAA-MM-DD.' };
    if ((a.ate as string) < inicio) return { erro: 'O fim vem antes do começo.' };
    ate = a.ate as string;
  }
  return { nome, dose, horarios: hs, semana, inicio, ate, soMinha: a.so_minha !== false };
}
export function linhasDoNovoRemedio(r: NovoRemedio, g: string, casa: string, eu: string) {
  let dia = r.inicio;
  if (r.semana) for (let i = 0, d = r.inicio; i < 7; i++, d = somarDias(d, 1)) if (r.semana.includes(diaDaSemana(d))) { dia = d; break; }
  const rem: Json = { g, ...(r.dose ? { s: r.dose } : {}) };
  return r.horarios.map(h => ({
    household_id: casa, title: r.nome, due_date: r.ate && dia > r.ate ? r.ate : dia, due_time: h,
    recurrence_days: r.semana ? 7 : 1, opts: { ...(r.semana ? { w: r.semana } : {}), rem, a: 0 }, private: r.soMinha,
    assigned_to: null, subtasks: null, repeat_until: r.ate, points: 10, created_by: eu,
  }));
}
export type HorarioLido = { id: string; title: string; due_date: string; due_time: string | null; recurrence_days: number | null; repeat_until: string | null; private: boolean | null; opts: Json | null; created_by: string; status: string };
export const grupoDoRemedio = (t: { opts?: Json | null }): string | null => {
  const r = t.opts && typeof t.opts === 'object' ? (t.opts as Json).rem : null;
  return r && typeof r === 'object' && typeof (r as Json).g === 'string' ? ((r as Json).g as string) : null;
};
/** Os remédios (as tarefas com opts.rem juntas pelo g), cada um com os horários. */
export function remediosDe(ts: HorarioLido[]) {
  const por = new Map<string, HorarioLido[]>();
  for (const t of ts) {
    const g = grupoDoRemedio(t);
    if (g) por.set(g, [...(por.get(g) ?? []), t]);
  }
  return [...por].map(([g, hs]) => {
    const t = hs[0], rem = (t.opts as Json).rem as Json, w = Array.isArray((t.opts as Json).w) ? ((t.opts as Json).w as number[]) : null;
    return {
      id: g, nome: t.title, dose: typeof rem.s === 'string' ? rem.s : '', horarios: hs.map(x => String(x.due_time ?? '').slice(0, 5)).filter(Boolean).sort(),
      dias_da_semana: w, ate: t.repeat_until ? String(t.repeat_until).slice(0, 10) : null, ativo: hs.some(x => x.status === 'open'), so_minha: !!t.private, seu: t.created_by,
    };
  });
}
export function textoDosRemedios(rs: ReturnType<typeof remediosDe>): string {
  const ativos = rs.filter(r => r.ativo);
  if (!ativos.length) return 'Nenhum remédio cadastrado (Pessoal › Remédio).';
  const sem = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  return ativos.map(r => `- ${r.nome}${r.dose ? ` (${r.dose})` : ''}: ${r.horarios.join(', ')}${r.dias_da_semana ? ` (${r.dias_da_semana.map(d => sem[d]).join(', ')})` : ' todo dia'}${r.ate ? `, até ${dm(r.ate)}` : ', uso contínuo'} · id ${r.id}`).join('\n');
}

/** abastecer: o carro (pelo nome, ou o único), o valor e o preço do litro (o dito, valor ÷ litros, ou o último deste combustível). */
export function lerAbastecer(
  a: Json, hoje: string, carros: { id: string; name: string }[], ultimos: { car_id: string; fuel: string; price: number }[],
): { carro: { id: string; name: string }; valor: number; preco: number; fuel: string; km: number | null; cheio: boolean; dia: string } | Erro {
  if (!carros.length) return { erro: 'A casa não tem carro cadastrado: cadastre o carro no app primeiro.' };
  let carro = carros.length === 1 ? carros[0] : null;
  if (tem(a, 'carro')) {
    const n = texto(a.carro, 60);
    const achados = n ? carros.filter(c => normalizar(c.name) === normalizar(n) || normalizar(c.name).includes(normalizar(n))) : [];
    if (achados.length !== 1) return { erro: `Qual carro? A casa tem: ${carros.map(c => c.name).join(', ')}.` };
    carro = achados[0];
  }
  if (!carro) return { erro: `Qual carro? A casa tem: ${carros.map(c => c.name).join(', ')}.` };
  if (!ehValor(a.valor)) return { erro: 'Valor em reais, maior que zero.' };
  const valor = centavos(a.valor);
  const fuel = COMBUSTIVEIS[(a.combustivel as string) ?? 'gasolina'];
  if (!fuel) return { erro: `combustivel: ${Object.keys(COMBUSTIVEIS).join(', ')}.` };
  let preco: number | null = null;
  if (tem(a, 'preco_litro')) {
    const p = Number(a.preco_litro);
    if (!(p > 0 && p < 100)) return { erro: 'preco_litro: o preço do litro em reais.' };
    preco = Math.round(p * 1000) / 1000;
  } else if (tem(a, 'litros')) {
    const l = Number(a.litros);
    if (!(l > 0 && l < 1000)) return { erro: 'litros: quantos litros.' };
    preco = Math.round((valor / l) * 1000) / 1000;
  } else {
    const ult = ultimos.find(u => u.car_id === carro!.id && u.fuel === fuel);
    if (ult && Number(ult.price) > 0) preco = Number(ult.price);
  }
  if (!preco) return { erro: 'Quanto custou o litro (ou quantos litros)? Ainda não há preço anotado deste combustível.' };
  const km = tem(a, 'km') ? Number(a.km) : null;
  if (km !== null && !(Number.isInteger(km) && km >= 0 && km < 1e7)) return { erro: 'km: o número do painel.' };
  const dia = lerDia(a.dia, hoje);
  if (!dia) return { erro: 'Dia no formato AAAA-MM-DD.' };
  return { carro, valor, preco, fuel, km, cheio: a.tanque_cheio === true, dia };
}

export function lerPausaDias(a: Json, hoje: string): { ate: string | null } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  if (a.ate === '' || a.ate === null) return { ate: null };
  if (!ehDia(a.ate)) return { erro: 'ate: AAAA-MM-DD (o último dia da pausa), ou "" para encerrar.' };
  if ((a.ate as string) < hoje) return { erro: 'O último dia da pausa não pode ter passado.' };
  if ((a.ate as string) > somarDias(hoje, 30)) return { erro: 'A pausa vai de hoje até no máximo 30 dias.' };
  return { ate: a.ate as string };
}

/* ---------- a escala de plantão pela IA (Gus 07/12/2026: "montar os dias do meu plantão... trocar uma folga") ----------
   As mesmas regras de src/dados/regras/rotina.ts: a escala mora no goals kind 'rotina' (só da pessoa); a escala nova vale a partir
   de um dia e nunca reescreve o passado (novaEscala); trocar um dia só ou dois dias entre si vai em cfg.trocas (mudarODia, trocarDias). */
export const ESCALAS_DA_IA: Record<string, { ciclo?: ('t' | 'f')[]; semana?: ('t' | 'f')[] }> = {
  '12x36': { ciclo: ['t', 'f'] },
  '24x48': { ciclo: ['t', 'f', 'f'] },
  '24x72': { ciclo: ['t', 'f', 'f', 'f'] },
  '6x1': { ciclo: ['t', 't', 't', 't', 't', 't', 'f'] },
  '5x2': { semana: ['f', 't', 't', 't', 't', 't', 'f'] },
};
FERRAMENTAS.push(
  {
    name: 'montar_escala',
    title: 'Montar a escala',
    description:
      'Monta a escala de trabalho ou plantão da pessoa na Rotina (Pessoal › Rotina): 12x36, 24x48, 24x72, 6x1, 5x2, ou o ciclo dela ' +
      '(ex.: ["trabalho","trabalho","folga","folga"]). primeiro_dia = um dia de trabalho de onde o ciclo começa. entrada e horas = o turno. ' +
      'Vale a partir do primeiro_dia, sem mudar o que passou. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        escala: { type: 'string', enum: Object.keys(ESCALAS_DA_IA) },
        ciclo: { type: 'array', items: { type: 'string', enum: ['trabalho', 'folga'] }, minItems: 2, maxItems: 14 },
        primeiro_dia: { type: 'string', description: 'AAAA-MM-DD, um dia de trabalho' },
        entrada: { type: 'string', description: 'HH:MM do começo do turno' },
        horas: { type: 'integer', minimum: 1, maximum: 24, description: 'duração do turno' },
        confirmado: CONFIRMADO,
      },
      required: ['primeiro_dia', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
  {
    name: 'mudar_dia_da_rotina',
    title: 'Mudar um dia da escala',
    description:
      'Muda só um dia da escala: vira = "trabalho", "folga", "livre" (dia livre) ou "escala" (volta ao da escala); ou troca_com = outro dia ' +
      '(troca de plantão: os dois trocam de tipo). Pegue os dias em ver_rotina. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        dia: { type: 'string', description: 'AAAA-MM-DD' }, vira: { type: 'string', maxLength: 40 }, troca_com: { type: 'string', description: 'AAAA-MM-DD' }, confirmado: CONFIRMADO,
      },
      required: ['dia', 'confirmado'],
      additionalProperties: false,
    },
    annotations: DESTRUTIVO,
  },
);
for (const f of FERRAMENTAS) if (f.name !== 'ver_casas') (f.inputSchema.properties as Json).casa ??= CAMPO_CASA;
for (const f of FERRAMENTAS) NOMES.add(f.name);
{
  const vr = FERRAMENTAS.find(f => f.name === 'ver_rotina')!;
  vr.description = 'A rotina da pessoa num dia (o tipo pela escala: trabalho, folga, dia livre... e os blocos com hora) e os próximos 14 dias da escala (plantões e folgas). Só leitura.';
  vr.outputSchema = obj(
    { dia: S, tem_rotina: B, tipo_do_dia: SN, blocos: lista(obj({ inicio: S, fim: S, titulo: S, papel: SN, itens: lista(S) })), proximos_dias: lista(obj({ dia: S, tipo: SN, mudou: B }, ['dia'])) },
    ['dia', 'tem_rotina', 'blocos'],
  );
}

type BlocoCheio = BlocoRotina & { id?: string; h?: string; dur?: number; antes?: number };
type TipoCheio = { id: string; nome: string; icone?: string; blocos: BlocoCheio[]; arq?: boolean };
type EscalaCheia = EscalaRotina & { nome?: string };
export type CfgRotinaCheia = { v?: number; tipos: TipoCheio[]; escalas: EscalaCheia[]; trocas?: Record<string, string>; atrasos?: Record<string, unknown>; aviso?: number; [k: string]: unknown };
const idLocal = () => Math.random().toString(36).slice(2, 10);

export type PedidoEscala = { nome: string; ciclo?: ('t' | 'f')[]; semana?: ('t' | 'f')[]; desde: string; entrada: string | null; horas: number | null };
export function lerEscala(a: Json): PedidoEscala | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  if (!ehDia(a.primeiro_dia)) return { erro: 'primeiro_dia: AAAA-MM-DD, um dia de trabalho.' };
  let p: { ciclo?: ('t' | 'f')[]; semana?: ('t' | 'f')[] }, nome: string;
  if (Array.isArray(a.ciclo) && a.ciclo.length) {
    if (a.ciclo.length < 2 || a.ciclo.length > 14 || !a.ciclo.every(x => x === 'trabalho' || x === 'folga')) return { erro: 'ciclo: de 2 a 14 dias, cada um "trabalho" ou "folga".' };
    if (a.ciclo[0] !== 'trabalho') return { erro: 'O ciclo começa num dia de trabalho (o primeiro_dia).' };
    p = { ciclo: (a.ciclo as string[]).map(x => (x === 'trabalho' ? 't' : 'f')) };
    nome = 'Minha escala';
  } else {
    const e = ESCALAS_DA_IA[a.escala as string];
    if (!e) return { erro: `escala: ${Object.keys(ESCALAS_DA_IA).join(', ')}; ou mande o ciclo.` };
    p = e; nome = a.escala as string;
  }
  let entrada: string | null = null, horas: number | null = null;
  if (tem(a, 'entrada')) {
    const h = typeof a.entrada === 'string' ? a.entrada.trim().replace(/^(\d):/, '0$1:') : '';
    if (!ehHora(h)) return { erro: 'entrada: HH:MM.' };
    entrada = h;
  }
  if (tem(a, 'horas')) {
    if (!(Number.isInteger(a.horas) && (a.horas as number) >= 1 && (a.horas as number) <= 24)) return { erro: 'horas: de 1 a 24.' };
    horas = a.horas as number;
  }
  return { nome, ...p, desde: a.primeiro_dia as string, entrada, horas };
}
/** tipoPronto do app, com o turno que a pessoa disse. */
export function tipoProntoDaIa(k: 't' | 'f', entrada: string | null = null, horas: number | null = null): TipoCheio {
  const b = (t: string, o: Partial<BlocoCheio>): BlocoCheio => ({ id: idLocal(), t, ...o } as BlocoCheio);
  if (k === 't') {
    const ini = entrada ?? '07:00', dur = (horas ?? 12) * 60;
    const acordar = hmDe((minDe(ini) ?? 420) - 60);
    return {
      id: idLocal(), nome: 'Trabalho', icone: 'trabalho',
      blocos: [b('Acordar', { papel: 'acordar', h: acordar }), b('Trabalho', { papel: 'turno', h: ini, dur }), b('Antes de dormir', { papel: 'antes', antes: 45, itens: [] }), b('Dormir', { papel: 'dormir', h: '22:30' })],
    };
  }
  return { id: idLocal(), nome: 'Folga', icone: 'folga', blocos: [b('Acordar', { papel: 'acordar', h: '08:00' }), b('Antes de dormir', { papel: 'antes', antes: 45, itens: [] }), b('Dormir', { papel: 'dormir', h: '00:00' })] };
}
const ehDoTipo = (t: TipoCheio, k: 't' | 'f') => !t.arq && (t.icone === (k === 't' ? 'trabalho' : 'folga') || normalizar(t.nome) === (k === 't' ? 'trabalho' : 'folga'));
/** A rotina com a escala nova (rotinaPronta na primeira vez; novaEscala do app depois). */
export function cfgComEscala(antes: CfgRotinaCheia | null, p: PedidoEscala): CfgRotinaCheia {
  if (!antes || !(antes.tipos ?? []).length) {
    const t = tipoProntoDaIa('t', p.entrada, p.horas), f = tipoProntoDaIa('f');
    const id = (k: 't' | 'f') => (k === 't' ? t.id : f.id);
    const e: EscalaCheia = { desde: p.desde, nome: p.nome, ...(p.semana ? { semana: p.semana.map(id) } : { ciclo: (p.ciclo ?? []).map(id) }) };
    return { v: 1, tipos: [t, f], escalas: [e], trocas: {}, atrasos: {}, aviso: 45 };
  }
  let tipos = [...antes.tipos];
  let t = tipos.find(x => ehDoTipo(x, 't')), f = tipos.find(x => ehDoTipo(x, 'f'));
  if (!t) { t = tipoProntoDaIa('t', p.entrada, p.horas); tipos.push(t); }
  else if (p.entrada || p.horas) {
    // o turno novo vale só da escala nova em diante: o tipo usado pelas escalas de antes fica como era (e vai para as antigas)
    const tt = t;
    const turno = tt.blocos.find(b => b.papel === 'turno');
    const ini = p.entrada ?? turno?.h ?? '07:00', dur = p.horas ? p.horas * 60 : turno?.dur ?? 720;
    const blocos = turno ? tt.blocos.map(b => (b === turno ? { ...b, h: ini, dur } : b)) : [...tt.blocos, { id: idLocal(), t: 'Trabalho', papel: 'turno', h: ini, dur } as BlocoCheio];
    const usadoAntes = (antes.escalas ?? []).some(v => v.desde < p.desde && [...(v.ciclo ?? []), ...(v.semana ?? [])].includes(tt.id));
    if (usadoAntes) { t = { ...tt, id: idLocal(), blocos }; tipos.push(t); }
    else { t = { ...tt, blocos }; tipos = tipos.map(x => (x.id === tt.id ? t! : x)); }
  }
  if (!f) { f = tipoProntoDaIa('f'); tipos.push(f); }
  const id = (k: 't' | 'f') => (k === 't' ? t!.id : f!.id);
  const e: EscalaCheia = { desde: p.desde, nome: p.nome, ...(p.semana ? { semana: p.semana.map(id) } : { ciclo: (p.ciclo ?? []).map(id) }) };
  const usados = new Set([...(e.ciclo ?? []), ...(e.semana ?? [])]);
  const velhas = (antes.escalas ?? []).filter(x => x.desde < e.desde);
  return {
    ...antes,
    escalas: [...velhas, e],
    trocas: Object.fromEntries(Object.entries(antes.trocas ?? {}).filter(([d]) => d < e.desde)),
    tipos: tipos.map(x => (usados.has(x.id) ? { ...x, arq: false } : velhas.some(v => [...(v.ciclo ?? []), ...(v.semana ?? [])].includes(x.id)) || x.arq ? { ...x, arq: true } : x)),
  };
}
export const tamanhoDaRotina = (c: CfgRotinaCheia) => new TextEncoder().encode(JSON.stringify(c)).length;

/** O id do tipo pelo que a pessoa disse ("folga", "plantão", "livre", "escala" = volta ao da escala). */
export function tipoPeloNome(c: CfgRotinaCheia, v: string): string | null | Erro {
  const k = normalizar(v);
  if (k === 'escala' || k === 'normal') return null;
  if (k === 'livre' || k === 'dia livre') return 'livre';
  if (k === 'dificil' || k === 'dia dificil') return 'dificil';
  const ativos = (c.tipos ?? []).filter(t => !t.arq);
  const t = ativos.find(x => normalizar(x.nome) === k) ?? ativos.find(x => x.icone === k)
    ?? (['plantao', 'turno', 'servico', 'trabalhar'].includes(k) ? ativos.find(x => x.icone === 'trabalho') : undefined);
  return t ? t.id : { erro: `Não achei o tipo "${v}". Os tipos são: ${ativos.map(x => x.nome).join(', ')}, livre ou escala.` };
}
const tipoNaEscala = (c: CfgRotinaCheia, dia: string) => tipoDaEscala(c as CfgDaRotina, dia);
const idNoDia = (c: CfgRotinaCheia, dia: string) => c.trocas?.[dia] ?? tipoNaEscala(c, dia);
function mudarUmDia(c: CfgRotinaCheia, dia: string, tipo: string | null): CfgRotinaCheia {
  const trocas = { ...(c.trocas ?? {}) };
  if (!tipo || tipo === tipoNaEscala(c, dia)) delete trocas[dia];
  else trocas[dia] = tipo;
  return { ...c, trocas };
}
const nomeDoTipo = (c: CfgRotinaCheia, id: string | null) => (id === 'livre' ? 'Dia livre' : id === 'dificil' ? 'Dia difícil' : (c.tipos ?? []).find(t => t.id === id)?.nome ?? 'sem tipo');
/** mudar_dia_da_rotina: o cfg novo (as trocas de mais de 60 dias atrás saem, como limparPassado) e o resumo. */
export function lerMudarDiaDaRotina(a: Json, c: CfgRotinaCheia, hoje: string): { cfg: CfgRotinaCheia; resumo: string } | Erro {
  if (!confirmou(a)) return SEM_CONFIRMAR;
  if (!ehDia(a.dia)) return { erro: 'dia: AAAA-MM-DD.' };
  const dia = a.dia as string;
  if (!(c.escalas ?? []).length) return { erro: 'A pessoa ainda não tem escala: use montar_escala.' };
  let novo: CfgRotinaCheia, resumo: string;
  if (tem(a, 'troca_com')) {
    if (!ehDia(a.troca_com) || a.troca_com === dia) return { erro: 'troca_com: outro dia, AAAA-MM-DD.' };
    const b = a.troca_com as string, ta = idNoDia(c, dia), tb = idNoDia(c, b);
    novo = mudarUmDia(mudarUmDia(c, dia, tb), b, ta);
    resumo = `${dm(dia)} vira ${nomeDoTipo(c, tb)} e ${dm(b)} vira ${nomeDoTipo(c, ta)}`;
  } else if (typeof a.vira === 'string' && a.vira.trim()) {
    const t = tipoPeloNome(c, a.vira);
    if (ehErro(t)) return t;
    novo = mudarUmDia(c, dia, t);
    resumo = t === null ? `${dm(dia)} volta ao da escala (${nomeDoTipo(c, tipoNaEscala(c, dia))})` : `${dm(dia)} vira ${nomeDoTipo(c, t)}`;
  } else return { erro: 'Diga vira (trabalho, folga, livre, escala) ou troca_com (outro dia).' };
  const corte = somarDias(hoje, -60);
  return { cfg: { ...novo, trocas: Object.fromEntries(Object.entries(novo.trocas ?? {}).filter(([d]) => d >= corte)) }, resumo };
}
/** O "vira" que volta o dia como estava (o desfazer). */
export const viraDeAntes = (c: CfgRotinaCheia, dia: string) => {
  const id = c.trocas?.[dia];
  return id === undefined ? 'escala' : id === 'livre' ? 'livre' : id === 'dificil' ? 'dificil' : nomeDoTipo(c, id);
};
/** Os próximos dias da escala, para a IA ver os plantões. */
export function proximosDiasDaRotina(c: CfgDaRotina, de: string, n = 14) {
  return Array.from({ length: n }, (_, i) => {
    const dia = somarDias(de, i);
    return { dia, tipo: tipoDoDiaDaRotina(c, dia)?.nome ?? null, mudou: dia in (c.trocas ?? {}) && c.trocas![dia] !== tipoDaEscala(c, dia) };
  });
}

/* ---------- preços das compras e séries do treino (Gus 08/12/2026: "aproveita o registro de itens com valores?" e "subtarefas do treino") ----------
   ver_precos lê os itens das compras registradas (purchase_items + purchases) e dá o último preço de cada produto, com o nome
   como a pessoa anota: a IA usa o mesmo nome na lista e na dieta, e o app acha o preço sozinho (chaveProduto em
   src/dados/regras/anotar.ts, copiada aqui). anotar_treino grava as séries (kg × repetições) de cada exercício no mesmo formato da
   janela do treino (anotarExercicio em src/dados/habitos.ts): um registro por exercício por dia, amount = o maior peso,
   note = "id|séries|repetições da série mais pesada", info = { s: [[kg, r]…], p: [repetições previstas…] }. */
const dobrarAcento = (s: string) => s.split('').map(ch => ch.normalize('NFD')[0] || ch).join('').toLowerCase();
const singular = (w: string) =>
  w.length < 4 ? w : /(oes|aes|aos)$/.test(w) ? w.slice(0, -3) + 'ao' : /[aeo]is$/.test(w) && w.length > 4 ? w.slice(0, -2) + 'l' : /[rz]es$/.test(w) ? w.slice(0, -2) : /[aeiou]s$/.test(w) ? w.slice(0, -1) : w;
/** A chave do produto do app: "Ovos" = "ovo", "Molho de tomate" = "molho tomate". */
export const chaveDoProduto = (t: string) =>
  dobrarAcento(String(t).trim()).replace(/\s+/g, ' ').replace(/[-–]/g, ' ').split(' ').filter(w => w && !['de', 'da', 'do', 'das', 'dos', 'e'].includes(w)).map(singular).join(' ');

export type ItemComprado = { title: string; price: number | null; quantity: string | null; brand?: string | null; purchase_id: string };
export type CompraRegistrada = { id: string; purchased_on: string; store: string | null };
export type PrecoDoProduto = { nome: string; preco: number; quantidade: string | null; marca: string | null; dia: string; loja: string | null; vezes: number; menor: number; maior: number };
/** O último preço de cada produto (o nome da vez mais nova), com quantas vezes foi comprado e a faixa de preço. busca filtra pela chave. */
export function precosDaCasa(itens: ItemComprado[], compras: CompraRegistrada[], busca?: string, max = 60): PrecoDoProduto[] {
  const por = new Map(compras.map(c => [c.id, c]));
  const quer = busca ? chaveDoProduto(busca) : '';
  const out = new Map<string, PrecoDoProduto>();
  const lidos = itens
    .filter(i => i.price != null && Number(i.price) > 0 && por.has(i.purchase_id) && chaveDoProduto(i.title) !== chaveDoProduto('Total da compra'))
    .sort((a, b) => por.get(b.purchase_id)!.purchased_on.localeCompare(por.get(a.purchase_id)!.purchased_on));
  for (const i of lidos) {
    const k = chaveDoProduto(i.title);
    if (!k || (quer && !k.includes(quer) && !quer.split(' ').every(w => k.includes(w)))) continue;
    const p = Number(i.price), c = por.get(i.purchase_id)!;
    const x = out.get(k);
    if (x) { x.vezes++; x.menor = Math.min(x.menor, p); x.maior = Math.max(x.maior, p); continue; }
    out.set(k, { nome: i.title.trim().slice(0, 60), preco: p, quantidade: i.quantity, marca: i.brand ?? null, dia: String(c.purchased_on).slice(0, 10), loja: c.store, vezes: 1, menor: p, maior: p });
  }
  return [...out.values()].sort((a, b) => b.vezes - a.vezes || b.dia.localeCompare(a.dia)).slice(0, max);
}
export function textoDosPrecos(ps: PrecoDoProduto[], busca?: string): string {
  if (!ps.length) return busca ? `Nenhuma compra registrada com "${busca}".` : 'A casa ainda não registrou compras com preço.';
  return 'Último preço de cada produto (use o MESMO nome na lista e na dieta, assim o app acha o preço):\n' +
    ps.map(p => `${p.nome}${p.quantidade ? ` (${p.quantidade})` : ''}: ${reais(p.preco, null)} em ${p.dia.slice(8, 10)}/${p.dia.slice(5, 7)}${p.loja ? ` no ${p.loja}` : ''}` +
      (p.vezes > 1 ? `, ${p.vezes} vezes${p.menor !== p.maior ? ` (de ${reais(p.menor, null)} a ${reais(p.maior, null)})` : ''}` : '')).join('\n');
}

export type SerieAnotada = [number, number];
export type ExercicioAnotado = { nome: string; id: string | null; s: SerieAnotada[] };
/** anotar_treino: os exercícios com as séries; id null = exercício novo (entra em cfg.ex). series [] = tira o que estava no dia. */
export function lerAnotarTreino(a: Json, cfg: Json | null, hoje: string): { dia: string; exercicios: ExercicioAnotado[] } | Erro {
  const dia = a.dia === undefined || a.dia === null || a.dia === '' ? hoje : ehDia(a.dia) ? (a.dia as string) : null;
  if (!dia) return { erro: 'dia em AAAA-MM-DD.' };
  if (dia > hoje) return { erro: 'Não dá para anotar treino no futuro.' };
  if (!Array.isArray(a.exercicios) || !a.exercicios.length || a.exercicios.length > 12) return { erro: 'Mande de 1 a 12 exercícios, cada um com as séries (kg e repetições).' };
  const conhecidos = (Array.isArray(cfg?.ex) ? (cfg!.ex as ExercicioTreino[]) : []).filter(x => x && typeof x.n === 'string');
  const exercicios: ExercicioAnotado[] = [];
  for (const e of a.exercicios as Json[]) {
    const nome = texto(e?.nome, 40);
    if (!nome) return { erro: 'Cada exercício tem um nome de até 40 letras.' };
    const k = normalizar(nome);
    const achado = conhecidos.find(x => normalizar(x.n) === k); // só o nome igual: "Supino" não é "Supino inclinado" (Codex #414)
    if (!Array.isArray(e.series) || e.series.length > 20) return { erro: `"${nome}": até 20 séries.` };
    const s: SerieAnotada[] = [];
    for (const y of e.series as Json[]) {
      const kg = y?.kg === undefined || y?.kg === null ? 0 : Number(y.kg), r = Number(y?.repeticoes);
      if (!(Number.isFinite(kg) && kg >= 0 && kg < 1000)) return { erro: `"${nome}": peso em kg, de 0 a 999 (sem peso, 0).` };
      if (!(Number.isInteger(r) && r >= 1 && r <= 999)) return { erro: `"${nome}": repetições de 1 a 999.` };
      s.push([Math.round(kg * 100) / 100, r]);
    }
    if (!s.length && !achado) return { erro: `"${nome}" não está no treino: nada para tirar.` };
    const id = achado?.id ?? null;
    if (exercicios.some(x => (id ? x.id === id : normalizar(x.nome) === k))) continue;
    exercicios.push({ nome: achado?.n ?? nome, id, s });
  }
  return { dia, exercicios };
}
/** A linha do registro do exercício (amount, note, info), como a janela do treino grava. p = as repetições previstas. */
export function registroDoExercicio(id: string, s: SerieAnotada[], p?: number[]) {
  const top = s.reduce((m, y) => (y[0] > m[0] || (y[0] === m[0] && y[1] > m[1]) ? y : m), s[0]);
  return { amount: top[0], note: `${id}|${s.length}|${top[1]}`, info: { s, p: p && p.length === s.length ? p : s.map(y => y[1]) } };
}
/** Resumo de uma linha: "Agachamento 3×10 · 40 kg" ou "Supino 4 séries · até 42,5 kg". */
export function resumoDasSeries(nome: string, s: SerieAnotada[]): string {
  if (!s.length) return `${nome}: tirado`;
  const kgs = new Set(s.map(y => y[0])), rs = new Set(s.map(y => y[1])), kg = Math.max(...s.map(y => y[0]));
  const f = (n: number) => String(n).replace('.', ',');
  if (kgs.size > 1) return `${nome} ${s.length} séries · até ${f(kg)} kg`;
  return `${nome} ${rs.size > 1 ? s.map(y => y[1]).join(', ') : `${s.length}×${s[0][1]}`}${kg ? ` · ${f(kg)} kg` : ''}`;
}

FERRAMENTAS.push(
  {
    name: 'ver_precos',
    title: 'Ver os preços das compras',
    description:
      'O último preço pago de cada produto nas compras que a casa registrou (com a quantidade, o dia, o mercado, quantas vezes comprou e a faixa de preço). ' +
      'Use ANTES de pôr itens na lista (adicionar_compras) ou montar a dieta, para usar o MESMO nome que a pessoa já anota (assim o app acha o preço e mostra a previsão), ' +
      'e para dizer quanto a lista ou a compra da dieta deve custar. busca = um produto ou parte do nome. Só leitura.',
    inputSchema: { type: 'object', properties: { busca: { type: 'string', maxLength: 40, description: 'um produto; vazio = os mais comprados' } }, additionalProperties: false },
    outputSchema: obj({ produtos: lista(obj({ nome: S, preco: N, quantidade: SN, dia: S, loja: SN, vezes: N })) }, ['produtos']),
    annotations: LEITURA,
  },
  {
    name: 'anotar_treino',
    title: 'Anotar séries do treino',
    description:
      'Anota o que a pessoa fez no treino: em cada exercício, as séries com o peso (kg; sem peso, 0) e as repetições, como na tela do treino do app ' +
      '(ex.: "agachamento 3x10 com 40 kg" = 3 séries de {kg: 40, repeticoes: 10}). Um registro por exercício por dia: anotar de novo o mesmo exercício no mesmo dia troca as séries; ' +
      'series vazias tiram o exercício do dia. Use o nome do exercício como está no plano (ver_treino_e_dieta); exercício novo entra no treino. Dia vazio = hoje; nunca no futuro.',
    inputSchema: {
      type: 'object',
      properties: {
        habito_id: { type: 'string', description: 'o id do treino, de ver_treino_e_dieta' },
        dia: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' },
        exercicios: {
          type: 'array', minItems: 1, maxItems: 12,
          items: {
            type: 'object',
            properties: {
              nome: { type: 'string', maxLength: 40 },
              series: { type: 'array', maxItems: 20, items: { type: 'object', properties: { kg: { type: 'number', minimum: 0, maximum: 999 }, repeticoes: { type: 'integer', minimum: 1, maximum: 999 } }, required: ['repeticoes'], additionalProperties: false } },
            },
            required: ['nome', 'series'],
            additionalProperties: false,
          },
        },
      },
      required: ['habito_id', 'exercicios'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
);
for (const f of FERRAMENTAS) if (f.name !== 'ver_casas') (f.inputSchema.properties as Json).casa ??= CAMPO_CASA;
for (const f of FERRAMENTAS) NOMES.add(f.name);

/* registrar_compra (Gus 08/12/2026: "gastei 350 no Atacadão: arroz 25, feijão 8…"): a compra feita, com os itens e os preços, pela
   mesma finish_purchase do app (Registrar compra em src/dados/compras.ts): o item que estava na lista (mesmo produto) sai dela,
   e os preços passam a valer na previsão do mercado e na dieta. apagar_compra é o desfazer: apaga a compra e devolve à lista. */
export type ItemDaCompraNova = { nome: string; preco: number | null; quantidade: string | null };
export function lerNovaCompra(a: Json, hoje: string): { dia: string; loja: string | null; itens: ItemDaCompraNova[]; tirar: boolean } | Erro {
  const dia = a.dia === undefined || a.dia === null || a.dia === '' ? hoje : ehDia(a.dia) ? (a.dia as string) : null;
  if (!dia) return { erro: 'dia em AAAA-MM-DD.' };
  if (dia > hoje) return { erro: 'A compra não pode ser no futuro.' };
  const loja = a.loja === undefined || a.loja === null || a.loja === '' ? null : texto(a.loja, 60);
  if (a.loja && !loja) return { erro: 'O mercado tem até 60 letras.' };
  if (!Array.isArray(a.itens) || !a.itens.length || a.itens.length > 60) return { erro: 'Mande de 1 a 60 itens, cada um com o nome e, se souber, o preço.' };
  const itens: ItemDaCompraNova[] = [];
  for (const i of a.itens as Json[]) {
    const nome = texto(i?.nome, 80);
    if (!nome) return { erro: 'Cada item tem um nome de até 80 letras.' };
    const p = i.preco;
    if (p !== undefined && p !== null && !(typeof p === 'number' && Number.isFinite(p) && p >= 0 && p < 100000)) return { erro: `"${nome}": preço em reais, de 0 a 99999.` };
    const q = i.quantidade === undefined || i.quantidade === null || i.quantidade === '' ? null : texto(i.quantidade, 20);
    itens.push({ nome, preco: typeof p === 'number' ? Math.round(p * 100) / 100 : null, quantidade: q });
  }
  return { dia, loja, itens, tirar: a.tirar_da_lista !== false };
}

FERRAMENTAS.push(
  {
    name: 'registrar_compra',
    title: 'Registrar compra feita',
    description:
      'Anota uma compra de mercado que a pessoa já fez, com os itens e o preço de cada um (ex.: "fui no Atacadão: arroz 25, feijão 8,50, 2 leites 9,80"). ' +
      'O item que estava na lista de compras sai dela (tirar_da_lista=false deixa). Os preços passam a valer na previsão do mercado, em ver_precos e na dieta. ' +
      'Use o nome como a casa já compra (ver_precos). Só o total, sem itens, se anota no app. Dia vazio = hoje.',
    inputSchema: {
      type: 'object',
      properties: {
        loja: { type: 'string', maxLength: 60, description: 'o mercado' },
        dia: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' },
        itens: {
          type: 'array', minItems: 1, maxItems: 60,
          items: {
            type: 'object',
            properties: { nome: { type: 'string', maxLength: 80 }, preco: { type: 'number', minimum: 0, maximum: 99999, description: 'o preço pago por esse item (a linha toda)' }, quantidade: { type: 'string', maxLength: 20, description: 'ex.: 2, 1 kg, 5 un' } },
            required: ['nome'],
            additionalProperties: false,
          },
        },
        tirar_da_lista: { type: 'boolean', default: true },
      },
      required: ['itens'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'apagar_compra',
    title: 'Apagar compra registrada',
    description: 'Apaga uma compra registrada (só quem registrou) e, se vier devolver, põe esses itens de volta na lista. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        compra_id: { type: 'string' },
        devolver: { type: 'array', maxItems: 60, items: { type: 'object', properties: { nome: { type: 'string', maxLength: 80 }, quantidade: { type: 'string', maxLength: 20 } }, required: ['nome'], additionalProperties: false } },
        confirmado: CONFIRMADO,
      },
      required: ['compra_id', 'confirmado'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false },
  },
);
for (const f of FERRAMENTAS) if (f.name !== 'ver_casas') (f.inputSchema.properties as Json).casa ??= CAMPO_CASA;
for (const f of FERRAMENTAS) NOMES.add(f.name);

/* ---------- os pets da casa (v229, Gus 13/12/2026, DEC-M-138): as mesmas regras do app (src/dados/regras/pets.ts) ----------
   O pet mora na Casa › Pets. Os cuidados são tarefas que se repetem com opts.pet = {p, k}; o gasto do pet é um gasto comum da Finanças
   (categoria "🐶 Pet") com pet_id; a ração é contada pelo pacote (food_days, food_since). */
export const TIPOS_DE_PET = ['cao', 'gato', 'passaro', 'peixe', 'roedor', 'outro'] as const;
export const TIPOS_DE_CUIDADO = ['vacina', 'vermifugo', 'banho', 'pulga', 'consulta', 'unha', 'outro'] as const;
export const CATEGORIA_DO_PET = '🐶 Pet';
const NOME_DO_CUIDADO: Record<string, string> = { vacina: 'Vacina', vermifugo: 'Vermífugo', banho: 'Banho', pulga: 'Antipulgas', consulta: 'Consulta', unha: 'Cortar as unhas', outro: 'Cuidado' };
/** os cuidados de sempre de cada tipo (o "Lembrar de" do Novo pet no app) */
export function cuidadosDeSempreDoPet(kind: string): { k: string; titulo: string; cada: number; primeiro: number }[] {
  if (kind === 'cao')
    return [
      { k: 'vacina', titulo: 'Vacina V10', cada: 365, primeiro: 7 }, { k: 'vacina', titulo: 'Vacina antirrábica', cada: 365, primeiro: 7 },
      { k: 'vermifugo', titulo: 'Vermífugo', cada: 90, primeiro: 7 }, { k: 'banho', titulo: 'Banho', cada: 15, primeiro: 0 }, { k: 'pulga', titulo: 'Antipulgas', cada: 30, primeiro: 0 },
    ];
  if (kind === 'gato')
    return [
      { k: 'vacina', titulo: 'Vacina V4', cada: 365, primeiro: 7 }, { k: 'vacina', titulo: 'Vacina antirrábica', cada: 365, primeiro: 7 },
      { k: 'vermifugo', titulo: 'Vermífugo', cada: 90, primeiro: 7 }, { k: 'pulga', titulo: 'Antipulgas', cada: 30, primeiro: 0 },
    ];
  return [];
}
export const tituloDoCuidadoDoPet = (titulo: string, nome: string) => `${titulo.replace(/\s+/g, ' ').trim()} · ${nome.trim()}`.slice(0, 80);
export type PetLido = { name?: string; kind?: string; birth?: string | null; weight?: number | null; breed?: string | null; private?: boolean };
/** salvar_pet: só o que veio (para mudar); novo = precisa do nome */
export function lerPet(a: Json, novo: boolean, hoje: string): PetLido | Erro {
  const p: PetLido = {};
  if (typeof a.nome === 'string') {
    const n = a.nome.replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!n) return { erro: 'Diga o nome do pet.' };
    p.name = n;
  }
  if (a.tipo !== undefined) {
    if (!(TIPOS_DE_PET as readonly string[]).includes(String(a.tipo))) return { erro: `tipo: ${TIPOS_DE_PET.join(', ')}.` };
    p.kind = String(a.tipo);
  }
  if (a.nascimento !== undefined) {
    const d = typeof a.nascimento === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(a.nascimento) ? a.nascimento : '';
    if (a.nascimento !== '' && (!d || d > hoje || d < '1980-01-01')) return { erro: 'nascimento em AAAA-MM-DD, até hoje.' };
    p.birth = d || null;
  }
  if (a.peso_kg !== undefined) {
    const v = typeof a.peso_kg === 'number' ? a.peso_kg : NaN;
    if (!(v > 0 && v <= 200)) return { erro: 'peso_kg de 0,1 a 200.' };
    p.weight = Math.round(v * 100) / 100;
  }
  if (typeof a.raca === 'string') p.breed = a.raca.replace(/\s+/g, ' ').trim().slice(0, 60) || null;
  if (typeof a.so_meu === 'boolean') p.private = a.so_meu;
  if (novo && !p.name) return { erro: 'Para cadastrar um pet novo, mande o nome.' };
  if (!novo && !Object.keys(p).length) return { erro: 'Diga o que mudar no pet.' };
  return p;
}
/** criar_cuidado_do_pet: o tipo, o nome, o dia e de quanto em quanto tempo (0 = não repete; até 366 dias, a vacina de todo ano) */
export function lerCuidadoDoPet(a: Json, hoje: string): { k: string; titulo: string; dia: string; cada: number | null } | Erro {
  const k = (TIPOS_DE_CUIDADO as readonly string[]).includes(String(a.tipo)) ? String(a.tipo) : 'outro';
  const titulo = typeof a.titulo === 'string' && a.titulo.trim() ? a.titulo.replace(/\s+/g, ' ').trim().slice(0, 60) : NOME_DO_CUIDADO[k];
  if (k === 'outro' && !(typeof a.titulo === 'string' && a.titulo.trim())) return { erro: 'Diga o nome do cuidado (titulo).' };
  const dia = typeof a.dia === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(a.dia) ? a.dia : hoje;
  if (dia < somarDias(hoje, -30) || dia > somarDias(hoje, 730)) return { erro: 'O dia vai de 30 dias atrás até 2 anos para frente.' };
  const cada = a.cada_dias === undefined || a.cada_dias === 0 ? null : Number.isInteger(a.cada_dias) && (a.cada_dias as number) >= 1 && (a.cada_dias as number) <= 366 ? (a.cada_dias as number) : NaN;
  if (Number.isNaN(cada)) return { erro: 'cada_dias de 1 a 366 (365 = todo ano), ou 0 para não repetir.' };
  return { k, titulo, dia, cada };
}
/** quanto falta da ração (dias até acabar) */
export const restaDaRacao = (p: { food_days: number | null; food_since: string | null }, hoje: string) =>
  p.food_days && p.food_since ? Math.round((Date.parse(somarDias(String(p.food_since).slice(0, 10), p.food_days) + 'T12:00:00Z') - Date.parse(hoje + 'T12:00:00Z')) / 864e5) : null;

FERRAMENTAS.push(
  {
    name: 'ver_pets',
    title: 'Ver os pets',
    description: 'Os pets da casa (Casa › Pets): cada um com os cuidados abertos (vacina, vermífugo, banho… com o id da tarefa, o dia e de quanto em quanto tempo), quantos dias falta para a ração acabar e quanto custou no mês.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: LEITURA,
  },
  {
    name: 'salvar_pet',
    title: 'Cadastrar ou mudar pet',
    description:
      'Cadastra um pet da casa (Casa › Pets) ou muda um que já existe (pet_id, de ver_pets: só o que mandar muda). tipo: cao, gato, passaro, peixe, roedor ou outro. ' +
      'No pet novo, cuidados_de_sempre=true (o padrão para cão e gato) já cria os lembretes comuns (vacinas de todo ano, vermífugo a cada 3 meses, antipulgas todo mês e, no cão, banho a cada 15 dias), ' +
      'que a pessoa ajusta depois. Por padrão é da casa; so_meu=true só a pessoa vê (só no cadastro: depois não muda).',
    inputSchema: {
      type: 'object',
      properties: {
        pet_id: { type: 'string', description: 'para mudar um pet que já existe' },
        nome: { type: 'string', maxLength: 40 },
        tipo: { type: 'string', enum: [...TIPOS_DE_PET] },
        nascimento: { type: 'string', description: 'AAAA-MM-DD' },
        peso_kg: { type: 'number', minimum: 0.1, maximum: 200 },
        raca: { type: 'string', maxLength: 60 },
        so_meu: SIM_NAO,
        cuidados_de_sempre: { type: 'boolean', description: 'só no pet novo; padrão true para cão e gato' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'criar_cuidado_do_pet',
    title: 'Criar cuidado do pet',
    description:
      'Cria um cuidado do pet que vira tarefa no Hoje de quem cuida (por padrão, a pessoa): tipo vacina, vermifugo, banho, pulga (antipulgas), consulta, unha ou outro (com titulo). ' +
      'dia = a próxima vez (AAAA-MM-DD; padrão hoje). cada_dias = de quanto em quanto tempo (365 = todo ano, 90 = a cada 3 meses, 30 = todo mês, 15; 0 = não repete).',
    inputSchema: {
      type: 'object',
      properties: {
        pet_id: { type: 'string' },
        tipo: { type: 'string', enum: [...TIPOS_DE_CUIDADO] },
        titulo: { type: 'string', maxLength: 60, description: 'ex.: "Vacina V10"; padrão o nome do tipo' },
        dia: { type: 'string', description: 'AAAA-MM-DD' },
        cada_dias: { type: 'integer', minimum: 0, maximum: 366 },
      },
      required: ['pet_id', 'tipo'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'cuidado_do_pet_feito',
    title: 'Cuidado do pet feito',
    description:
      'Marca um cuidado do pet como feito hoje ("dei banho na Mel", "a Mel tomou a vacina") e, com valor, anota o gasto na Finanças (categoria Pet, pago pela pessoa, ligado ao pet). ' +
      'Mande tarefa_id (de ver_pets); sem cuidado aberto daquele tipo, mande pet_id e tipo e só o gasto é anotado. Se repete, a próxima já fica marcada.',
    inputSchema: {
      type: 'object',
      properties: {
        tarefa_id: { type: 'string' },
        pet_id: { type: 'string' },
        tipo: { type: 'string', enum: [...TIPOS_DE_CUIDADO] },
        valor: { type: 'number', minimum: 0.01, maximum: 100000, description: 'em reais, se a pessoa disse' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'comprei_racao',
    title: 'Comprei ração',
    description:
      'Conta o pacote novo de ração do pet a partir de hoje e, com valor, anota o gasto na Finanças (categoria Pet). dias = quanto um pacote dura (manda na 1ª vez ou se mudou; senão fica o de antes). ' +
      'nome = como a ração aparece na lista ("Ração Premier 10 kg").',
    inputSchema: {
      type: 'object',
      properties: {
        pet_id: { type: 'string' },
        valor: { type: 'number', minimum: 0.01, maximum: 100000 },
        dias: { type: 'integer', minimum: 1, maximum: 365 },
        nome: { type: 'string', maxLength: 60 },
      },
      required: ['pet_id'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'apagar_pet',
    title: 'Apagar pet',
    description: 'Apaga um pet e os cuidados dele que ainda não foram feitos (os gastos ficam na Finanças). Pegue o id em ver_pets. Confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: { type: 'object', properties: { pet_id: { type: 'string' }, confirmado: CONFIRMADO }, required: ['pet_id', 'confirmado'], additionalProperties: false },
    annotations: DESTRUTIVO,
  },
);
for (const f of FERRAMENTAS) if (f.name !== 'ver_casas') (f.inputSchema.properties as Json).casa ??= CAMPO_CASA;
for (const f of FERRAMENTAS) NOMES.add(f.name);
FERRAMENTAS.find(f => f.name === 'ver_pets')!.outputSchema = obj(
  {
    pets: lista(obj({
      id: S, nome: S, tipo: S, so_meu: B, racao_acaba_em_dias: NN, gasto_no_mes: N,
      cuidados: lista(obj({ tarefa_id: S, cuidado: S, tipo: S, dia: S, cada_dias: NN, atrasado: B }, ['tarefa_id', 'cuidado', 'dia'])),
    }, ['id', 'nome', 'tipo', 'cuidados'])),
  },
  ['pets'],
);

/* ---------- novidades de 13/12/2026 (thread "Pôr as novidades no conector e na Mya") ----------
   O que entrou no app depois do conector ampliado (PR #470) e faltava nos blocos: o "Comi isto" da dieta com kcal e macros (PR #479),
   o hábito feito junto com alguém da casa (v224, DEC-M-121), a compra parcelada (expenses.parcela, v217) e a renda em partes
   (incomes.sources, v217). Os mesmos jeitos de gravar do app, testados em __tests__/homya2-blocos.test.ts. */

/* o que comeu fora do plano da dieta: o mesmo info.x do registro do dia (src/dados/regras/habitos/dieta.ts, EXTRAS_MAX e Extra) */
export const EXTRAS_DA_DIETA_MAX = 10;
export type ExtraDaDieta = { id: string; n: string; q: number; u: 'g' | 'ml' | 'un'; k: number; p: number; c: number; g: number };
const numEntre = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null);
const um = (v: number) => Math.round(v * 10) / 10;
export const lerExtrasDoDia = (info: unknown): ExtraDaDieta[] => {
  const x = info && typeof info === 'object' ? (info as Json).x : null;
  return Array.isArray(x) ? (x as ExtraDaDieta[]) : [];
};
export const lerRefeicoesFeitas = (info: unknown): string[] => {
  const m = info && typeof info === 'object' ? (info as Json).m : null;
  return Array.isArray(m) ? (m as string[]) : [];
};
/** infoDoDia do app: sem refeição feita nem extra, null (o registro do dia some). */
export const infoDoDiaDaDieta = (m: string[], x: ExtraDaDieta[]) => (m.length || x.length ? { ...(m.length ? { m } : {}), ...(x.length ? { x } : {}) } : null);

export type AnotarComida = { dia: string; acao: 'por'; extra: ExtraDaDieta } | { dia: string; acao: 'tirar'; nome: string };
/** anotar_comida: o extra novo (kcal e macros do que comeu, já no total) ou o nome do que sai. Nunca no futuro. */
export function lerAnotarComida(a: Json, hoje: string, novoId: () => string): AnotarComida | Erro {
  const dia = lerDia(a.dia, hoje);
  if (!dia) return { erro: 'Dia no formato AAAA-MM-DD.' };
  if (dia > hoje) return { erro: 'Só dá para anotar o que já comeu (hoje ou antes).' };
  if (a.tirar !== undefined) {
    const nome = texto(a.tirar, 30);
    return nome ? { dia, acao: 'tirar', nome } : { erro: 'tirar: o nome do que sai, até 30 letras.' };
  }
  const n = texto(a.nome, 30);
  if (!n) return { erro: 'nome: o que comeu, até 30 letras.' };
  const u = a.unidade === undefined ? 'un' : a.unidade;
  if (u !== 'g' && u !== 'ml' && u !== 'un') return { erro: 'unidade: g, ml ou un.' };
  const q = a.quantidade === undefined ? 1 : numEntre(a.quantidade, 0.1, 5000);
  if (q === null) return { erro: 'quantidade: de 0,1 a 5000.' };
  const k = numEntre(a.kcal, 0, 5000);
  if (k === null) return { erro: 'kcal: as calorias do que comeu (estime pela porção), de 0 a 5000.' };
  const mac: number[] = [];
  for (const campo of ['proteina', 'carboidrato', 'gordura']) {
    const v = a[campo] === undefined ? 0 : numEntre(a[campo], 0, 500);
    if (v === null) return { erro: `${campo}: em gramas, de 0 a 500.` };
    mac.push(um(v));
  }
  return { dia, acao: 'por', extra: { id: novoId(), n, q: um(q), u, k: Math.round(k), p: mac[0], c: mac[1], g: mac[2] } };
}
/** tirar: o último extra com esse nome (sem diferença de acento e maiúscula), como o lixinho da lista do dia. */
export function tirarExtra(x: ExtraDaDieta[], nome: string): ExtraDaDieta[] | null {
  const k = normalizar(nome);
  for (let i = x.length - 1; i >= 0; i--) if (normalizar(String(x[i].n)) === k || x[i].id === nome) return [...x.slice(0, i), ...x.slice(i + 1)];
  return null;
}
export const somaDosExtras = (x: ExtraDaDieta[]) => ({
  kcal: x.reduce((s, e) => s + (Number(e.k) || 0), 0),
  proteina: um(x.reduce((s, e) => s + (Number(e.p) || 0), 0)),
  carboidrato: um(x.reduce((s, e) => s + (Number(e.c) || 0), 0)),
  gordura: um(x.reduce((s, e) => s + (Number(e.g) || 0), 0)),
});
export const linhaDoExtra = (e: ExtraDaDieta) =>
  `${e.n} (${String(e.q).replace('.', ',')} ${e.u}): ${e.k} kcal${e.p || e.c || e.g ? `, P ${e.p} g · C ${e.c} g · G ${e.g} g` : ''}`;

/* a compra parcelada (src/dados/regras/parcelas.ts, os mesmos nomes): um gasto por mês, com expenses.parcela = {g, i, n} */
export const MAX_VEZES = 120;
const diasNoMesUtc = (k: string) => new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7), 0)).getUTCDate();
const somarMesesUtc = (k: string, n: number) => {
  const d = new Date(Date.UTC(+k.slice(0, 4), +k.slice(5, 7) - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`;
};
/** o dia da parcela i (1 = o dia da compra): o mesmo dia nos meses seguintes, ou o último dia do mês mais curto */
export function diaDaParcela(dia: string, i: number): string {
  const k = somarMesesUtc(`${dia.slice(0, 8)}01`, i - 1);
  return `${k.slice(0, 8)}${String(Math.min(+dia.slice(8, 10), diasNoMesUtc(k))).padStart(2, '0')}`;
}
/** o nome com a parcela, dentro do limite do banco (40) */
export const nomeDaParcela = (t: string, i: number, n: number) => {
  const fim = ` (${i}/${n})`;
  return `${t.slice(0, 40 - fim.length).trim()}${fim}`;
};
/** o total dividido, com os centavos que sobram na primeira */
export function valoresDasParcelas(total: number, n: number): number[] {
  const base = Math.floor((total * 100) / n) / 100;
  const resto = centavos(total - base * n);
  return Array.from({ length: n }, (_, i) => (i === 0 ? centavos(base + resto) : base));
}
export const lerParcelaDoGasto = (x: unknown): { g: string; i: number; n: number } | null => {
  if (!x || typeof x !== 'object') return null;
  const p = x as Json, i = Number(p.i), n = Number(p.n);
  return typeof p.g === 'string' && Number.isInteger(i) && Number.isInteger(n) && n >= 2 && i >= 1 && i <= n ? { g: p.g, i, n } : null;
};
/** As linhas das parcelas, como o anotarParcelado do app (valor = o total da compra). */
export function linhasDaCompraParcelada(g: NovoGasto, vezes: number, casa: string, eu: string, grupo: string) {
  return valoresDasParcelas(g.valor, vezes).map((v, k) => ({
    ...linhaGasto(g, casa, eu), title: nomeDaParcela(g.titulo, k + 1, vezes), amount: v, day: diaDaParcela(g.dia, k + 1), parcela: { g: grupo, i: k + 1, n: vezes },
  }));
}
export const lerVezes = (v: unknown): number | null | Erro =>
  v === undefined || v === null || v === 1 ? null : Number.isInteger(v) && (v as number) >= 2 && (v as number) <= MAX_VEZES ? (v as number) : { erro: `vezes: de 2 a ${MAX_VEZES}.` };
export const PARCELAS_A_APAGAR = ['esta', 'daqui_em_diante', 'todas'] as const;

/* a renda em partes (src/dados/regras/renda.ts, lerFontes): só para mostrar; mudar as partes fica no app */
export type FonteDaRenda = { nome: string; jeito: 'uma' | 'partes' | 'cai'; partes: { dia: number; valor: number }[]; varia: boolean };
export function fontesDaRenda(raw: unknown): FonteDaRenda[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(f => f && typeof f === 'object' && typeof (f as Json).nome === 'string' && Array.isArray((f as Json).partes))
    .map(f => {
      const x = f as Json;
      return {
        nome: String(x.nome).slice(0, 40),
        jeito: x.jeito === 'partes' || x.jeito === 'cai' ? x.jeito : 'uma',
        partes: (x.partes as Json[]).slice(0, 6).map(p => ({ dia: Math.min(31, Math.max(1, Math.round(Number(p?.dia) || 1))), valor: centavos(Math.max(0, Number(p?.v) || 0)) })),
        varia: x.jeito === 'cai' || !!x.varia,
      };
    });
}
export const textoDasFontes = (fs: FonteDaRenda[]) =>
  fs.map(f => `${f.nome}: ${f.jeito === 'cai' ? 'quando cair' : f.partes.map(p => `${reais(p.valor, null)} no dia ${p.dia}`).join(' + ')}${f.varia && f.jeito !== 'cai' ? ' (varia)' : ''}`).join('; ');

/* o hábito feito junto (v224): as ações que o app faz pelas funções dupla_* do banco */
export const ACOES_DA_DUPLA = ['convidar', 'aceitar', 'recusar', 'sair', 'dar_forca'] as const;
export type AcaoDaDupla = (typeof ACOES_DA_DUPLA)[number];
export function lerFazerJunto(a: Json): { acao: AcaoDaDupla; dupla: string | null; habito: string | null; com: string | null } | Erro {
  if (!ACOES_DA_DUPLA.includes(a.acao as AcaoDaDupla)) return { erro: `acao: ${ACOES_DA_DUPLA.join(', ')}.` };
  const acao = a.acao as AcaoDaDupla;
  const habito = a.habito_id === undefined ? null : lerId(a.habito_id);
  if (a.habito_id !== undefined && !habito) return { erro: 'habito_id inválido: pegue o id em ver_habitos.' };
  if (acao === 'convidar') {
    const com = texto(a.com, 60);
    if (!habito) return { erro: 'habito_id: o hábito da pessoa que vai ser feito junto (ver_habitos).' };
    if (!com) return { erro: 'com: o nome de quem mora na casa.' };
    return { acao, dupla: null, habito, com };
  }
  const dupla = lerId(a.dupla_id);
  if (!dupla) return { erro: 'dupla_id: pegue o id em ver_habitos (duplas).' };
  if ((acao === 'sair' || acao === 'recusar') && a.confirmado !== true) return SEM_CONFIRMAR;
  return { acao, dupla, habito, com: null };
}
export type DuplaLida = { id: string; created_by: string; partner: string; goal_a: string; goal_b: string | null; kind: string; title: string; status: string; view_a: unknown; view_b: unknown; cheer_a: string | null; cheer_b: string | null };
/** A dupla do jeito de quem pergunta: com quem, o estado, e o resumo que a outra pessoa mostra (fez hoje, a evolução dela). */
export function duplaParaMim(d: DuplaLida, eu: string, nomes: Map<string, string>, hoje: string) {
  const souA = d.created_by === eu;
  const outro = souA ? d.partner : d.created_by;
  const v = (souA ? d.view_b : d.view_a) as Json | null;
  const valeHoje = !!v && v.q === hoje;
  return {
    id: d.id,
    habito: d.title,
    com: nomes.get(outro) ?? 'outra pessoa da casa',
    estado: d.status === 'active' ? 'juntos' : souA ? 'convite mandado' : 'convite recebido',
    meu_habito_id: souA ? d.goal_a : d.goal_b,
    outro_fez_hoje: d.status === 'active' && valeHoje ? v!.h === 1 : null,
    outro_texto: d.status === 'active' && v && typeof v.t === 'string' ? (v.t as string) : null,
    dei_forca_hoje: (souA ? d.cheer_a : d.cheer_b) === hoje,
  };
}
export const linhaDaDupla = (x: ReturnType<typeof duplaParaMim>) =>
  `${x.habito} com ${x.com}: ${x.estado}${x.outro_fez_hoje === true ? `, ${x.com} já fez hoje` : x.outro_fez_hoje === false ? `, ${x.com} ainda não fez hoje` : ''}${x.outro_texto ? ` (${x.outro_texto})` : ''} · dupla_id ${x.id}`;

FERRAMENTAS.push(
  {
    name: 'anotar_comida',
    title: 'Anotar o que comeu',
    description:
      'Anota na dieta da pessoa o que ela comeu fora do plano (o "Comi isto" do cardápio e o "Fora do plano" da dieta): nome, quantidade com unidade (g, ml ou un) ' +
      'e as kcal, proteína, carboidrato e gordura do TOTAL que comeu (estime pela porção, ex.: 2 fatias de pizza ≈ 570 kcal, P 24, C 66, G 22). Até 10 por dia. ' +
      'Comeu um prato de uma receita salva: mande receita_id e porcoes (padrão 1) ou gramas, sem kcal: o Homya conta pela receita. ' +
      'Para tirar um, mande tirar = o nome (sai o último com esse nome). Dia vazio = hoje; nunca no futuro. Precisa de uma dieta ativa (montar_dieta).',
    inputSchema: {
      type: 'object',
      properties: {
        nome: { type: 'string', maxLength: 30 },
        quantidade: { type: 'number', minimum: 0.1, maximum: 5000, description: 'padrão 1' },
        unidade: { type: 'string', enum: ['g', 'ml', 'un'], description: 'padrão un' },
        kcal: { type: 'integer', minimum: 0, maximum: 5000, description: 'do total que comeu' },
        proteina: { type: 'number', minimum: 0, maximum: 500, description: 'gramas, do total' },
        carboidrato: { type: 'number', minimum: 0, maximum: 500, description: 'gramas, do total' },
        gordura: { type: 'number', minimum: 0, maximum: 500, description: 'gramas, do total' },
        dia: { type: 'string', description: 'AAAA-MM-DD; vazio = hoje' },
        tirar: { type: 'string', maxLength: 30, description: 'o nome do que sai do dia (no lugar de anotar)' },
        receita_id: { type: 'string', description: 'comeu desta receita (ver_receitas): kcal e macros saem dela' },
        porcoes: { type: 'number', minimum: 0.25, maximum: 20, description: 'com receita_id: quantas porções comeu (padrão 1)' },
        gramas: { type: 'number', minimum: 1, maximum: 3000, description: 'com receita_id: quantos gramas comeu (no lugar de porcoes)' },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
  {
    name: 'fazer_junto',
    title: 'Fazer hábito junto',
    description:
      'O hábito feito junto com alguém da casa (Pessoal › o hábito › Fazer junto): cada um segue com o próprio hábito e vê só se o outro fez, nunca os registros. ' +
      'convidar (habito_id da pessoa + com = o nome de quem mora na casa; não vale para o ciclo), aceitar (dupla_id e o habito_id do próprio hábito do mesmo tipo; ' +
      'sem ele, o Homya usa o único que houver), recusar, sair (qualquer um dos dois; nada é apagado) ou dar_forca (uma vez por dia). As duplas e os convites estão em ver_habitos. ' +
      'Recusar e sair: confirme com a pessoa antes e mande confirmado=true.',
    inputSchema: {
      type: 'object',
      properties: {
        acao: { type: 'string', enum: [...ACOES_DA_DUPLA] },
        habito_id: { type: 'string' },
        com: { type: 'string', maxLength: 60, description: 'só no convidar' },
        dupla_id: { type: 'string', description: 'de ver_habitos' },
        confirmado: CONFIRMADO,
      },
      required: ['acao'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
);
for (const f of FERRAMENTAS) if (f.name !== 'ver_casas') (f.inputSchema.properties as Json).casa ??= CAMPO_CASA;
for (const f of FERRAMENTAS) NOMES.add(f.name);

/* a compra parcelada nos blocos de gasto que já existiam (anotar_gasto e apagar_gasto) e as duplas em ver_habitos */
{
  const ag = FERRAMENTAS.find(f => f.name === 'anotar_gasto')!;
  ag.description += ' Compra parcelada (no cartão ou no carnê): vezes = em quantas parcelas e valor = o TOTAL da compra; vira um gasto por mês, no mesmo dia, com "(1/10)" no nome.';
  (ag.inputSchema.properties as Json).vezes = { type: 'integer', minimum: 2, maximum: MAX_VEZES, description: 'só na compra parcelada' };
  const ap = FERRAMENTAS.find(f => f.name === 'apagar_gasto')!;
  ap.description += ' Na parcela de uma compra parcelada, parcelas = esta (só ela), daqui_em_diante (a compra foi devolvida ou quitada antes) ou todas.';
  (ap.inputSchema.properties as Json).parcelas = { type: 'string', enum: [...PARCELAS_A_APAGAR], description: 'só na parcela; padrão esta' };
  const vh = FERRAMENTAS.find(f => f.name === 'ver_habitos')!;
  vh.description = vh.description.replace(' Só leitura.', ' Também as duplas (o hábito feito junto com alguém da casa: com quem, se a pessoa já fez hoje, convites). Só leitura.');
  ((vh.outputSchema as Json).properties as Json).duplas = lista(obj({ id: S, habito: S, com: S, estado: S, meu_habito_id: SN, outro_fez_hoje: { type: ['boolean', 'null'] }, outro_texto: SN, dei_forca_hoje: B }, ['id', 'habito', 'com', 'estado']));
  const vr = FERRAMENTAS.find(f => f.name === 'ver_renda')!;
  vr.description = vr.description.replace(' Só leitura.', ' Com as partes da renda (salário em partes, aluguel, freela), se a pessoa montou em Finanças › Entradas. Só leitura.');
  ((vr.outputSchema as Json).properties as Json).fontes = lista(obj({ nome: S, jeito: S, partes: lista(obj({ dia: N, valor: N })), varia: B }, ['nome', 'jeito', 'partes']));
}
