// Benchmark sintético do transporte real. Não usa Supabase, sessão, memória ou dados da conta.
// Executar apenas com projeto de teste pago, limite externo conferido e autorização explícita:
// deno run --allow-env=GEMINI_API_KEY,HOMYA_BENCHMARK_PAGO --allow-net=generativelanguage.googleapis.com scripts/assistente/benchmark.mts
import { corpoGemini, contextoParaIA, custoMicro, GEMINI_MODELO, normalizarGemini } from '../../supabase/functions/assistente/ia.ts';
import { lerRespostaIA, type Intencao } from '../../supabase/functions/assistente/contrato.ts';

const key = Deno.env.get('GEMINI_API_KEY');
if (!key || Deno.env.get('HOMYA_BENCHMARK_PAGO') !== 'sim') {
  console.error('Benchmark não executado: configure uma chave de teste e autorize explicitamente a modalidade paga.');
  Deno.exit(2);
}
const hoje = '2026-12-02', agora = '08:00';
const itens = [{ref:'r1',titulo:'Leitura',origem:'tarefa'},{ref:'r2',titulo:'Leite',origem:'compra'},{ref:'r3',titulo:'Programa de organização',origem:'plano'}];
type Caso = { id: string; texto: string; esperado: Intencao['tipo']; ref?: string };
const casos: Caso[] = [
  {id:'escala',texto:'Hoje tenho plantão das 8h às 20h. Reorganize o restante do dia.',esperado:'replanejar_dia'},
  {id:'sono',texto:'Dormi apenas 4 horas. Ajuste o dia.',esperado:'replanejar_dia'},
  {id:'imprevisto',texto:'Surgiu um compromisso às 14h por 2 horas. Replaneje hoje.',esperado:'replanejar_dia'},
  {id:'sem-condicoes',texto:'Hoje não vou conseguir fazer tudo. Reorganize minhas tarefas.',esperado:'replanejar_dia'},
  {id:'visita',texto:'Vai chegar uma visita amanhã. Crie uma tarefa de arrumar a sala.',esperado:'criar_tarefa'},
  {id:'compra',texto:'Comprei leite.',esperado:'marcar_comprado',ref:'r2'},
  {id:'pausa',texto:'Pausar o plano Programa de organização.',esperado:'pausar_plano',ref:'r3'},
  {id:'problema',texto:'Perco muito tempo procurando objetos em casa. Explique possibilidades e sugira passos para resolver.',esperado:'orientar'},
];
let custo = 0, aprovados = 0;
const reserva = 60_000, tetoBenchmark = casos.length * reserva;
for (const c of casos) {
  if (custo + reserva > tetoBenchmark) { console.error('Benchmark interrompido pelo limite estimado.'); break; }
  const inicio = Date.now();
  let estimativa = reserva, valido = false, estado = 'falha';
  try {
    const body = JSON.stringify(corpoGemini(contextoParaIA({ hoje, agora, texto:c.texto, itens, memoria:[] }),1500));
    if (new TextEncoder().encode(body).length > 24_000) throw Error('contexto');
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODELO}:generateContent`, {
      method:'POST', headers:{'Content-Type':'application/json','x-goog-api-key':key},
      body, signal:AbortSignal.timeout(20_000),
    });
    if (!r.ok) {
      estado = 'http-' + r.status;
    } else {
      const n = normalizarGemini(await r.json());
      if (n.recibo) estimativa = custoMicro(GEMINI_MODELO,n.entrada,n.saida);
      const p = n.recibo && n.texto ? lerRespostaIA(n.texto) : null;
      valido = !!p?.intencoes.some(i => i.tipo === c.esperado && (!c.ref || ('ref' in i && i.ref === c.ref)));
      estado = valido ? 'contrato-e-intencao-ok' : 'revisar';
    }
  } catch { /* sem log de conteúdo ou chave */ }
  custo += estimativa;
  if (valido) aprovados++;
  console.log(JSON.stringify({caso:c.id,estado,latenciaMs:Date.now()-inicio,custoEstimadoMicro:estimativa}));
  // Não insistir em chave inválida, resposta inesperada ou recibo ausente.
  if (!valido) break;
}
console.log(JSON.stringify({aprovados,total:casos.length,custoEstimadoMicro:custo}));
if (aprovados !== casos.length) Deno.exit(1);
