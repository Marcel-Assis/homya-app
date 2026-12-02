// Prova pessoal LOCAL. Nunca importar no bundle, publicar ou encaminhar tokens ao Supabase.
import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { contextoParaIA, instrucoes, ESQUEMA, catalogoCapacidades, VERSAO_CATALOGO } from '../../supabase/functions/assistente/ia.ts';
import { lerRespostaIA } from '../../supabase/functions/assistente/contrato.ts';

const ORIGENS = new Set(['http://127.0.0.1:8081', 'http://localhost:8081']);
const objeto = v => !!v && typeof v === 'object' && !Array.isArray(v);
const exato = (v, keys) => objeto(v) && Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v,k));
const texto = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const data = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v+'T00:00:00Z')) && new Date(v+'T00:00:00Z').toISOString().slice(0,10) === v;
export function validarContextoLocal(v) {
  if (!exato(v,['texto','hoje','agora','itens','memoria']) || !texto(v.texto,500) || !data(v.hoje) ||
      typeof v.agora !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.agora)) return null;
  if (!Array.isArray(v.itens) || v.itens.length > 40 || !v.itens.every(i => exato(i,['ref','titulo','origem']) &&
      typeof i.ref === 'string' && /^r[1-9]\d{0,2}$/.test(i.ref) && texto(i.titulo,80) &&
      ['tarefa','atividade','compromisso','compra','plano'].includes(i.origem)) || new Set(v.itens.map(i=>i.ref)).size !== v.itens.length) return null;
  if (!Array.isArray(v.memoria) || v.memoria.length > 6 || !v.memoria.every(m=>exato(m,['chave','valor']) && texto(m.chave,60) && texto(m.valor,280))) return null;
  return contextoParaIA(v);
}
export async function interpretarChatGPTLocal(client, modelo, contexto, signal) {
  let n = 0;
  const resultado = await client.streamResponse({
    model: modelo, input: [{ role:'user', content: JSON.stringify(contexto) }],
    instructions: instrucoes() + '\nRetorne somente JSON válido (sem markdown) que corresponda a este esquema: ' + JSON.stringify(ESQUEMA),
    signal,
    onDelta: delta => { n += delta.length; if (n > 32_000) throw new Error('resposta excede limite'); },
  });
  if (typeof resultado?.text !== 'string' || resultado.text.length > 32_000) return null;
  return lerRespostaIA(resultado.text);
}
/** Servidor só loopback; origem exata e chave de pareamento efêmera. Nunca recebe OAuth do navegador. */
export function criarPonte({ codigo, interpretar }) {
  if (typeof codigo !== 'string' || !/^[0-9a-f]{64}$/.test(codigo)) throw new Error('pareamento inválido');
  let ocupado = false;
  const server = createServer(async (req,res)=>{
    const host = '127.0.0.1:' + server.address()?.port;
    const origem = req.headers.origin;
    const json = (status,body) => { if (!res.destroyed && !res.writableEnded) { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}); res.end(JSON.stringify(body)); } };
    if (req.headers.host !== host || !ORIGENS.has(origem) || !['/interpretar','/capacidades'].includes(req.url)) { json(403,{erro:'origem'}); return; }
    res.setHeader('Access-Control-Allow-Origin',origem);
    res.setHeader('Vary','Origin');
    if (req.method === 'OPTIONS') {
      res.writeHead(204,{'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'content-type, x-homya-pareamento, x-homya-catalogo','Cache-Control':'no-store'}); res.end(); return;
    }
    const chave=req.headers['x-homya-pareamento'];
    if (typeof chave !== 'string' || !/^[0-9a-f]{64}$/.test(chave) ||
        !timingSafeEqual(Buffer.from(chave),Buffer.from(codigo))) { json(403,{erro:'pareamento'}); return; }
    if (req.url === '/capacidades') {
      if (req.method !== 'GET') { json(405,{erro:'metodo'}); return; }
      json(200,{catalogo:catalogoCapacidades()}); return;
    }
    if (req.method !== 'POST') { json(405,{erro:'metodo'}); return; }
    if (req.headers['x-homya-catalogo'] !== String(VERSAO_CATALOGO)) { json(409,{erro:'versao-catalogo'}); return; }
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') { json(415,{erro:'formato'}); return; }
    if (ocupado) { json(409,{erro:'ocupado'}); return; }
    ocupado=true;
    const abortar=new AbortController();
    res.on('close',()=>abortar.abort());
    try {
      let tamanho=0; const partes=[];
      for await (const pedaco of req) {
        tamanho+=pedaco.length;
        if (tamanho>16_384) { json(413,{erro:'tamanho'}); return; }
        partes.push(pedaco);
      }
      let bruto;
      try { bruto=JSON.parse(Buffer.concat(partes).toString('utf8')); } catch { json(400,{erro:'json'}); return; }
      const contexto=validarContextoLocal(bruto);
      if (!contexto) { json(400,{erro:'contexto'}); return; }
      const pedido=await interpretar(contexto,AbortSignal.any([abortar.signal,AbortSignal.timeout(120_000)]));
      if (!pedido) { json(422,{erro:'resposta-invalida'}); return; }
      json(200,{pedido});
    } catch (e) {
      // Não devolver/logar erro bruto, texto, token, conta ou resposta do provedor.
      const codigoErro = ['subscription_sharing_usage_limit_exceeded','subscription_sharing_usage_unavailable'].includes(e?.code) ? 'limite' :
        ['sign_in_required','sharing_not_enabled','reauth_required'].includes(e?.code) ? 'conexao' : 'indisponivel';
      json(codigoErro === 'limite' ? 429 : 503,{erro:codigoErro});
    } finally { ocupado=false; }
  });
  server.requestTimeout=10_000;
  server.headersTimeout=5_000;
  server.maxHeadersCount=32;
  return server;
}
