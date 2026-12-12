/* Piloto da Mya no WhatsApp (supabase/functions/homya-whatsapp): Meta simulada, pessoas fictícias, nenhum envio real.
   Cobre: assinatura, verificação, lote com status e origem errada, duplicada, conexão por código (uso único, outra pessoa no retorno),
   sem vínculo, isolamento entre casas, escolha de casa, prévia, confirmar/cancelar/desfazer (repetido e vencido), falha depois de
   gravar, falha no meio, revogação (WhatsApp, app e Auth), flag do piloto, janela de atendimento e logs sem dado pessoal. */
if (!(globalThis as { crypto?: Crypto }).crypto?.subtle) Object.defineProperty(globalThis, 'crypto', { value: jest.requireActual('crypto').webcrypto });

import { processarFila, receberWebhook, tratar, comandoDe, lerToque, casaDoVinculo, TEXTOS, type Deps } from '../supabase/functions/homya-whatsapp/conversa';
import { criarConexao, estadoDaConexao, confirmarConexao, retornoDaPermissao, desconectarPeloApp, escolherPadraoPeloApp, minhasConexoes, CONECTADO } from '../supabase/functions/homya-whatsapp/conexao';
import { assinaturaValida, verificacao, lerWebhook, mensagemComBotoes, mensagemDeTexto, paraWhatsApp, dentroDaJanela } from '../supabase/functions/homya-whatsapp/meta';
import { abrirCofre, acharCodigo, gerarCodigo, impressao, linkWaMe, rotuloDoRemetente } from '../supabase/functions/homya-whatsapp/seguranca';
import { armazemEmMemoria, assinar, authSimulado, lote, mensagem, motorSimulado, NUMERO_HOMYA, NUMERO_ID, SEGREDO_APP, WABA, type Pessoa } from './apoio/whatsapp';

const ANA = '00000000-0000-4000-a000-0000000000a1', BIA = '00000000-0000-4000-a000-0000000000b1';
const CASA_A = { id: '00000000-0000-4000-b000-0000000000a1', name: 'Casa da Ana' };
const CASA_P = { id: '00000000-0000-4000-b000-0000000000a2', name: 'Praia' };
const CASA_B = { id: '00000000-0000-4000-b000-0000000000b1', name: 'Casa da Bia' };
const ZAP_ANA: Pessoa = { bsuid: 'BR.1000000000000001', telefone: '5511999990001', nome: 'Ana Teste' };
const ZAP_BIA: Pessoa = { bsuid: 'BR.1000000000000002', telefone: null, nome: 'Bia Teste' }; // com nome de usuário: sem telefone
const ESTRANHO: Pessoa = { bsuid: 'BR.1000000000000009', telefone: '5511999990009', nome: 'Estranho' };
const COFRE = btoa(String.fromCharCode(...new Array(32).fill(7)));
const TEXTOS_SECRETOS = ['remédio da tarde', 'consulta no dentista', '5511999990001', 'BR.1000000000000001', 'BR.1000000000000002'];

async function montar() {
  let relogio = Date.parse('2026-12-12T12:00:00Z');
  const agora = () => relogio;
  const mem = armazemEmMemoria(agora);
  const auth = authSimulado();
  const casasDe = new Map([[ANA, [CASA_A]], [BIA, [CASA_B]]]);
  const homya2 = new Set([ANA, BIA]);
  const sim = motorSimulado({ acessos: auth.acessos, casasDe, homya2 });
  const enviados: Record<string, unknown>[] = [];
  const logs: string[] = [];
  const d: Deps & { numeroDoHomya: string } = {
    armazem: mem.armazem, motor: sim.motor, delegacao: auth.delegacao, cofre: await abrirCofre(COFRE), pimenta: 'pimenta-de-teste',
    enviar: async c => { enviados.push(c); return true; }, agora: () => new Date(relogio), log: e => logs.push(e), numeroDoHomya: NUMERO_HOMYA,
  };
  const cfg = { segredoDoApp: SEGREDO_APP, waba: WABA, numeroId: NUMERO_ID, ligado: true };
  const seg = () => Math.floor(relogio / 1000);
  /** A pessoa manda (texto ou toque) e o webhook processa tudo; devolve o que a Mya respondeu. */
  const manda = async (de: Pessoa, o: { texto?: string; botao?: string; tipo?: string; id?: string }) => {
    const antes = enviados.length;
    const corpo = lote(de, [mensagem(de, { ...o, quando: seg() })]);
    const r = await receberWebhook(d, cfg, new TextEncoder().encode(corpo), assinar(corpo));
    expect(r.status).toBe(200);
    for (const f of r.filas) await processarFila(d, f);
    return enviados.slice(antes);
  };
  const texto = (m: Record<string, unknown>) => (m.type === 'text' ? (m.text as { body: string }).body : ((m.interactive as { body: { text: string } }).body.text));
  const botoes = (m: Record<string, unknown>) => ((m.interactive as { action?: { buttons?: { reply: { id: string; title: string } }[] } } | undefined)?.action?.buttons ?? []).map(b => b.reply);
  /** Conecta pelo caminho inteiro: código no app, mensagem no WhatsApp, Confirmar no app, Permitir na tela do Auth. */
  const conectar = async (user: string, zap: Pessoa) => {
    const c = await criarConexao(d, user);
    if ('erro' in c) throw new Error(c.erro);
    await manda(zap, { texto: `Conectar ao Homya: ${c.codigo}` });
    const conf = await confirmarConexao(d, user, c.id);
    expect(conf?.endereco).toContain(`state=${c.id}`);
    const desafio = mem.desafios.find(x => x.id === c.id)!;
    const verificador = (await d.cofre.decifrar(desafio.verificador_cifrado))!;
    auth.emitirCodigo(`code-${c.id}`, user, verificador);
    expect(await retornoDaPermissao(d, `code-${c.id}`, c.id)).toBe('ok');
    return c;
  };
  return {
    d, cfg, mem, auth, sim, enviados, logs, casasDe, homya2, manda, texto, botoes, conectar, seg,
    passar: (ms: number) => { relogio += ms; },
  };
}

afterEach(() => jest.restoreAllMocks());

describe('Meta: assinatura, verificação e o lote', () => {
  test('assinatura HMAC-SHA256 sobre os bytes originais, em tempo constante', async () => {
    const corpo = '{"a": 1}';
    const b = new TextEncoder().encode(corpo);
    expect(await assinaturaValida(b, assinar(corpo), SEGREDO_APP)).toBe(true);
    expect(await assinaturaValida(new TextEncoder().encode('{"a":1}'), assinar(corpo), SEGREDO_APP)).toBe(false); // JSON reescrito não vale
    expect(await assinaturaValida(b, assinar(corpo, 'outro'), SEGREDO_APP)).toBe(false);
    expect(await assinaturaValida(b, null, SEGREDO_APP)).toBe(false);
    expect(await assinaturaValida(b, 'sha1=abc', SEGREDO_APP)).toBe(false);
    expect(await assinaturaValida(b, assinar(corpo), '')).toBe(false);
  });

  test('assinatura inválida: 401 e nada vai para a fila', async () => {
    const t = await montar();
    const corpo = lote(ZAP_ANA, [mensagem(ZAP_ANA, { texto: 'oi', quando: t.seg() })]);
    const r = await receberWebhook(t.d, t.cfg, new TextEncoder().encode(corpo), assinar(corpo, 'forjado'));
    expect(r.status).toBe(401);
    expect(t.mem.entradas.size).toBe(0);
    expect(t.logs).toContain('wa.assinatura_invalida');
  });

  test('verificação GET: ecoa o challenge só com o token certo', () => {
    const p = (q: string) => new URLSearchParams(q);
    expect(verificacao(p('hub.mode=subscribe&hub.verify_token=tok&hub.challenge=123'), 'tok')).toEqual({ status: 200, corpo: '123' });
    expect(verificacao(p('hub.mode=subscribe&hub.verify_token=errado&hub.challenge=123'), 'tok').status).toBe(403);
    expect(verificacao(p('hub.mode=unsubscribe&hub.verify_token=tok&hub.challenge=123'), 'tok').status).toBe(403);
    expect(verificacao(p('hub.mode=subscribe&hub.verify_token=&hub.challenge=1'), '').status).toBe(403);
  });

  test('lote: separa status, ignora outra WABA, outro número, sem remetente; lê BSUID sem telefone e o toque no botão', () => {
    const cfg = { waba: WABA, numeroId: NUMERO_ID };
    const bom = JSON.parse(lote(ZAP_BIA, [mensagem(ZAP_BIA, { texto: 'oi', quando: 1 }), mensagem(ZAP_BIA, { botao: 'sair:nao', quando: 2 })], { status: [{ id: 'wamid.S', status: 'failed', errors: [{ code: 131047 }] }] }));
    const l = lerWebhook(bom, cfg);
    expect(l.mensagens).toHaveLength(2);
    expect(l.mensagens[0].de).toEqual({ bsuid: ZAP_BIA.bsuid, telefone: null, nome: 'Bia Teste' });
    expect(l.mensagens[1].botao).toBe('sair:nao');
    expect(l.status).toEqual([{ tipo: 'status', wamid: 'wamid.S', estado: 'failed', erro: 131047 }]);
    expect(lerWebhook(JSON.parse(lote(ZAP_ANA, [mensagem(ZAP_ANA, { texto: 'x', quando: 1 })], { waba: '999' })), cfg).ignorados).toBe(1);
    expect(lerWebhook(JSON.parse(lote(ZAP_ANA, [mensagem(ZAP_ANA, { texto: 'x', quando: 1 })], { numeroId: '999' })), cfg).mensagens).toHaveLength(0);
    expect(lerWebhook({ object: 'page', entry: [] }, cfg).mensagens).toHaveLength(0);
    const semNinguem = JSON.parse(lote({ bsuid: null, telefone: null, nome: 'x' }, [{ id: 'w', timestamp: '1', type: 'text', text: { body: 'a' } }]));
    expect(lerWebhook(semNinguem, cfg).ignorados).toBe(1);
  });

  test('saída: telefone vai em "to", BSUID em "recipient"; botões no limite da Meta; sem Markdown', () => {
    expect(mensagemDeTexto({ bsuid: 'BR.1', telefone: '5511', }, 'oi')).toMatchObject({ to: '5511' });
    expect(mensagemDeTexto({ bsuid: 'BR.1000000000000002', telefone: null }, 'oi')).toMatchObject({ recipient: 'BR.1000000000000002' });
    expect(mensagemDeTexto({ bsuid: null, telefone: null }, 'oi')).toBeNull();
    const m = mensagemComBotoes({ bsuid: null, telefone: '5511' }, 'x', [1, 2, 3, 4].map(i => ({ id: `b${i}`, titulo: 'Um título muito comprido demais' })));
    const bs = (m!.interactive as { action: { buttons: { reply: { title: string } }[] } }).action.buttons;
    expect(bs).toHaveLength(3);
    expect(bs[0].reply.title.length).toBeLessThanOrEqual(20);
    expect(paraWhatsApp('## Hoje\n**Feira** às 10h')).toBe('Hoje\n*Feira* às 10h');
  });

  test('janela de atendimento de 24 h', () => {
    expect(dentroDaJanela(1000, 1000 + 3600)).toBe(true);
    expect(dentroDaJanela(1000, 1000 + 24 * 3600)).toBe(false);
  });
});

describe('segurança do vínculo', () => {
  test('código aleatório, legível e achado no texto do wa.me', () => {
    const cods = new Set(Array.from({ length: 200 }, () => gerarCodigo()));
    expect(cods.size).toBe(200);
    for (const c of cods) expect(c).toMatch(/^[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
    const c = [...cods][0];
    expect(acharCodigo(`Conectar ao Homya: ${c}`)).toBe(c);
    expect(acharCodigo(`conectar ao homya: ${c.toLowerCase().replace('-', '')}`)).toBe(c);
    expect(acharCodigo('compra 2 kg de arroz')).toBeNull();
    expect(linkWaMe(NUMERO_HOMYA, c)).toBe(`https://wa.me/5511900000000?text=${encodeURIComponent(`Conectar ao Homya: ${c}`)}`);
  });

  test('cofre: ida e volta, e texto mexido não abre', async () => {
    const cofre = await abrirCofre(COFRE);
    const x = await cofre.cifrar('refresh-secreto');
    expect(x).not.toContain('refresh');
    expect(await cofre.decifrar(x)).toBe('refresh-secreto');
    expect(await cofre.decifrar(x.slice(0, -4) + 'AAAA')).toBeNull();
    expect(await cofre.decifrar('v2.a.b')).toBeNull();
    await expect(abrirCofre(btoa('0123456789abcdef'))).rejects.toThrow();
  });

  test('impressão com pimenta: igual para o mesmo valor, diferente por tipo; sem pimenta não roda', async () => {
    expect(await impressao('p', 'b', 'X')).toBe(await impressao('p', 'b', 'X'));
    expect(await impressao('p', 'b', 'X')).not.toBe(await impressao('p', 't', 'X'));
    await expect(impressao('', 'b', 'X')).rejects.toThrow();
    expect(rotuloDoRemetente({ telefone: '5511999990001', nome: 'Ana' })).toBe('Ana · final 01');
    expect(rotuloDoRemetente({ telefone: null, nome: null })).toBe('WhatsApp sem número visível');
  });

  test('comandos e toques: só o formato esperado vale', () => {
    expect(comandoDe('Ajuda')).toBe('ajuda');
    expect(comandoDe('desconectar!')).toBe('desconectar');
    expect(comandoDe('Casa padrão')).toBe('padrao');
    expect(comandoDe('o que tenho hoje na casa?')).toBeNull();
    expect(lerToque('ok:00000000-0000-4000-8000-000000000001:abcdef01')).toEqual({ acao: 'ok', id: '00000000-0000-4000-8000-000000000001', marca: 'abcdef01' });
    expect(lerToque('ok:1; drop table:abc')).toBeNull();
    expect(lerToque('casa:nao-e-uuid')).toBeNull();
    expect(lerToque('sair:sim')).toEqual({ acao: 'sair', sim: true });
  });
});

describe('conectar e desconectar', () => {
  test('o caminho inteiro: código de uso único, rótulo para conferir, permissão e aviso de pronto', async () => {
    const t = await montar();
    const c = await criarConexao(t.d, ANA);
    if ('erro' in c) throw new Error();
    expect(c.link).toContain('wa.me/5511900000000');
    expect(t.mem.desafios[0].codigo).not.toContain(c.codigo.replace('-', '')); // o banco guarda só o HMAC
    expect(await confirmarConexao(t.d, ANA, c.id)).toBeNull(); // antes da mensagem, nada a confirmar
    const r1 = await t.manda(ZAP_ANA, { texto: `Conectar ao Homya: ${c.codigo}` });
    expect(t.texto(r1[0])).toBe(TEXTOS.codigoOk);
    expect(await estadoDaConexao(t.d, ANA, c.id)).toEqual({ estado: 'recebido', rotulo: 'Ana Teste · final 01' });
    expect(await estadoDaConexao(t.d, BIA, c.id)).toBeNull(); // outra pessoa não vê
    // o mesmo código de novo (outra pessoa que viu o print, por exemplo) não serve
    const r2 = await t.manda(ESTRANHO, { texto: `Conectar ao Homya: ${c.codigo}` });
    expect(t.texto(r2[0])).toBe(TEXTOS.codigoRuim);
    const conf = await confirmarConexao(t.d, ANA, c.id);
    const verificador = (await t.d.cofre.decifrar(t.mem.desafios[0].verificador_cifrado))!;
    t.auth.emitirCodigo('code-1', ANA, verificador);
    const antes = t.enviados.length;
    expect(conf).not.toBeNull();
    expect(await retornoDaPermissao(t.d, 'code-1', c.id)).toBe('ok');
    expect(t.texto(t.enviados[antes] as Record<string, unknown>)).toBe(CONECTADO);
    expect(await retornoDaPermissao(t.d, 'code-1', c.id)).toBe('erro'); // o retorno não cria um segundo vínculo
    expect(await minhasConexoes(t.d, ANA)).toHaveLength(1);
    const ajuda = await t.manda(ZAP_ANA, { texto: 'ajuda' });
    expect(t.texto(ajuda[0])).toBe(TEXTOS.ajuda);
  });

  test('código vencido não conecta', async () => {
    const t = await montar();
    const c = await criarConexao(t.d, ANA);
    if ('erro' in c) throw new Error();
    t.passar(11 * 60_000);
    const r = await t.manda(ZAP_ANA, { texto: `Conectar ao Homya: ${c.codigo}` });
    expect(t.texto(r[0])).toBe(TEXTOS.codigoRuim);
  });

  test('a permissão dada por OUTRA conta logada no navegador não leva o WhatsApp', async () => {
    const t = await montar();
    const c = await criarConexao(t.d, ANA);
    if ('erro' in c) throw new Error();
    await t.manda(ZAP_ANA, { texto: `Conectar ao Homya: ${c.codigo}` });
    const verificador = (await t.d.cofre.decifrar(t.mem.desafios[0].verificador_cifrado))!;
    t.auth.emitirCodigo('code-bia', BIA, verificador);
    expect(await retornoDaPermissao(t.d, 'code-bia', c.id)).toBe('erro');
    expect(t.mem.vinculos).toHaveLength(0);
    expect(t.auth.revogados.has(BIA)).toBe(true); // o acesso que sobrou é devolvido
    expect(await retornoDaPermissao(t.d, 'code-x', 'nao-e-uuid')).toBe('erro');
  });

  test('sem vínculo: nada da conta aparece, e o aviso não vira spam', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    const r = await t.manda(ESTRANHO, { texto: 'o que tenho hoje?' });
    expect(t.texto(r[0])).toBe(TEXTOS.semVinculo);
    expect(await t.manda(ESTRANHO, { texto: 'oi?' })).toHaveLength(0);
    expect(t.sim.chamadas.responder).toBe(0);
  });

  test('pessoa com BSUID e sem telefone conecta e conversa (sem unir com o vínculo de outro telefone)', async () => {
    const t = await montar();
    await t.conectar(BIA, ZAP_BIA);
    const r = await t.manda(ZAP_BIA, { texto: 'o que tenho hoje?' });
    expect(r[0]).toMatchObject({ recipient: ZAP_BIA.bsuid });
    // o mesmo telefone da Ana com um BSUID diferente não cai no vínculo da Ana
    await t.conectar(ANA, ZAP_ANA);
    const outro = await t.manda({ ...ZAP_ANA, bsuid: 'BR.1000000000000077' }, { texto: 'oi' });
    expect(t.texto(outro[0])).toBe(TEXTOS.semVinculo);
  });

  test('desconectar pelo WhatsApp pede confirmação, revoga no Auth e apaga o token', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    const p = await t.manda(ZAP_ANA, { texto: 'desconectar' });
    expect(t.botoes(p[0]).map(b => b.id)).toEqual(['sair:sim', 'sair:nao']);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: 'sair:nao' }))[0])).toBe(TEXTOS.ficou);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: 'sair:sim' }))[0])).toBe(TEXTOS.desconectado);
    expect(t.auth.revogados.has(ANA)).toBe(true);
    expect(t.mem.vinculos[0]).toMatchObject({ revogado: true, refresh_cifrado: '' });
    expect(t.texto((await t.manda(ZAP_ANA, { texto: 'o que tenho hoje?' }))[0])).toBe(TEXTOS.semVinculo);
  });

  test('desconectar pelo app: só o próprio vínculo', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    const id = t.mem.vinculos[0].id;
    expect(await desconectarPeloApp(t.d, BIA, id)).toBe(false);
    expect(await desconectarPeloApp(t.d, ANA, id)).toBe(true);
    expect(await minhasConexoes(t.d, ANA)).toHaveLength(0);
  });

  test('revogado no app (Conectar a sua IA): a próxima mensagem avisa e o vínculo cai', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    t.auth.revogados.add(ANA);
    expect(t.texto((await t.manda(ZAP_ANA, { texto: 'o que tenho hoje?' }))[0])).toBe(TEXTOS.revogado);
    expect(t.mem.vinculos[0].revogado).toBe(true);
    expect(t.sim.chamadas.responder).toBe(0);
  });

  test('30 dias sem uso: o vínculo vence', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    t.passar(31 * 86_400_000);
    expect(t.texto((await t.manda(ZAP_ANA, { texto: 'oi' }))[0])).toBe(TEXTOS.semVinculo);
  });

  test('sem a flag do piloto: nada da conta, só o aviso', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    t.homya2.delete(ANA);
    expect(t.texto((await t.manda(ZAP_ANA, { texto: 'o que tenho hoje?' }))[0])).toBe(TEXTOS.piloto);
    expect(t.sim.chamadas.responder).toBe(0);
  });
});

describe('conversar, confirmar, cancelar e desfazer', () => {
  const tarefa = (titulo: string) => ({ bloco: 'criar_tarefa', args: { titulo, dia: '2026-12-13', hora: '15:00' } });

  test('leitura vai direto, sem botão', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    t.sim.roteirizar(() => ({ texto: 'Hoje: feira às 10h.', itens: [] }));
    const r = await t.manda(ZAP_ANA, { texto: 'o que tenho hoje?' });
    expect(r).toHaveLength(1);
    expect(t.texto(r[0])).toBe('Hoje: feira às 10h.');
    expect(t.botoes(r[0])).toEqual([]);
  });

  test('gravação: prévia com casa, data e quem vê; Confirmar grava uma vez; Desfazer volta uma vez', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    t.sim.roteirizar(() => ({ texto: 'Posso criar assim:', itens: [tarefa('consulta no dentista')] }));
    const r = await t.manda(ZAP_ANA, { texto: 'marca consulta no dentista amanhã 15h' });
    const corpo = t.texto(r[0]);
    expect(corpo).toContain('Confirma na casa "Casa da Ana"?');
    expect(corpo).toContain('amanhã (dom 13/12), 15:00');
    expect(corpo).toContain('Quem vê: só você');
    const [ok, no] = t.botoes(r[0]);
    expect(ok.title).toBe('Confirmar');
    expect(no.title).toBe('Cancelar');
    expect(t.sim.banco).toHaveLength(0); // nada antes do toque

    const feito = await t.manda(ZAP_ANA, { botao: ok.id });
    expect(t.texto(feito[0])).toMatch(/^Pronto\./);
    expect(t.sim.banco).toHaveLength(1);
    expect(t.sim.banco[0]).toMatchObject({ casa: CASA_A.id, dono: ANA });
    const desf = t.botoes(feito[0])[0];
    expect(desf.title).toBe('Desfazer');

    expect(t.texto((await t.manda(ZAP_ANA, { botao: ok.id }))[0])).toBe(TEXTOS.jaFeito); // repetido
    expect(t.sim.banco).toHaveLength(1);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: no.id }))[0])).toBe(TEXTOS.jaFeito); // cancelar depois de feito
    expect(t.texto((await t.manda(ZAP_ANA, { botao: desf.id }))[0])).toBe(TEXTOS.desfeito);
    expect(t.sim.banco).toHaveLength(0);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: desf.id }))[0])).toBe('Isso já foi desfeito.');
  });

  test('a mesma mensagem reenviada pela Meta é tratada uma vez só', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    t.sim.roteirizar(() => ({ texto: 'ok', itens: [] }));
    await t.manda(ZAP_ANA, { texto: 'o que tenho hoje?', id: 'wamid.REPETIDA' });
    const denovo = await t.manda(ZAP_ANA, { texto: 'o que tenho hoje?', id: 'wamid.REPETIDA' });
    expect(denovo).toHaveLength(0);
    expect(t.sim.chamadas.responder).toBe(1);
  });

  test('cancelar não grava, e o Confirmar depois não vale', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    t.sim.roteirizar(() => ({ texto: 'Assim?', itens: [tarefa('lixo')] }));
    const [ok, no] = t.botoes((await t.manda(ZAP_ANA, { texto: 'tirar o lixo' }))[0]);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: no.id }))[0])).toBe(TEXTOS.cancelou);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: ok.id }))[0])).toBe(TEXTOS.cancelada);
    expect(t.sim.banco).toHaveLength(0);
  });

  test('proposta vencida (15 min) e desfazer vencido (10 min)', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    t.sim.roteirizar(() => ({ texto: 'Assim?', itens: [tarefa('feira')] }));
    let [ok] = t.botoes((await t.manda(ZAP_ANA, { texto: 'feira' }))[0]);
    t.passar(16 * 60_000);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: ok.id }))[0])).toBe(TEXTOS.vencida);
    [ok] = t.botoes((await t.manda(ZAP_ANA, { texto: 'feira' }))[0]);
    const desf = t.botoes((await t.manda(ZAP_ANA, { botao: ok.id }))[0])[0];
    t.passar(11 * 60_000);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: desf.id }))[0])).toBe(TEXTOS.desfazerVencido);
    expect(t.sim.banco).toHaveLength(1);
  });

  test('botão com marca trocada (conteúdo diferente) ou de outra pessoa não confirma', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    await t.conectar(BIA, ZAP_BIA);
    t.sim.roteirizar(() => ({ texto: 'Assim?', itens: [tarefa('remédio da tarde')] }));
    const [ok] = t.botoes((await t.manda(ZAP_ANA, { texto: 'remédio' }))[0]);
    const forjado = ok.id.replace(/:[0-9a-f]{8}$/, ':00000000');
    expect(t.texto((await t.manda(ZAP_ANA, { botao: forjado }))[0])).toBe(TEXTOS.naoAchada);
    expect(t.texto((await t.manda(ZAP_BIA, { botao: ok.id }))[0])).toBe(TEXTOS.naoAchada); // a Bia com o botão da Ana
    expect(t.sim.banco).toHaveLength(0);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: 'qualquer-coisa' }))[0])).toBe(TEXTOS.naoAchada);
  });

  test('falha depois de gravar: não grava de novo e não diz "Pronto"', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    t.sim.roteirizar(() => ({ texto: 'Assim?', itens: [tarefa('louça')] }));
    const [ok] = t.botoes((await t.manda(ZAP_ANA, { texto: 'louça' }))[0]);
    t.sim.explodir(true);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: ok.id }))[0])).toBe(TEXTOS.fazendo);
    t.sim.explodir(false);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: ok.id }))[0])).toBe(TEXTOS.fazendo);
    expect(t.sim.banco).toHaveLength(1); // gravou uma vez, nunca duas
    expect(t.sim.chamadas.aplicar).toBe(1);
  });

  test('falha no meio do pacote: diz o que fez e só desfaz o que gravou', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    t.sim.roteirizar(() => ({ texto: 'Os dois?', itens: [tarefa('varrer'), tarefa('passar pano')] }));
    t.sim.falharNoTitulo('passar pano');
    const [ok] = t.botoes((await t.manda(ZAP_ANA, { texto: 'varrer e passar pano' }))[0]);
    const r = await t.manda(ZAP_ANA, { botao: ok.id });
    expect(t.texto(r[0])).toMatch(/^Fiz uma parte:\n✓ .*\n✗ /);
    expect(t.sim.banco).toHaveLength(1);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: t.botoes(r[0])[0].id }))[0])).toBe(TEXTOS.desfeito);
    expect(t.sim.banco).toHaveLength(0);
  });
});

describe('casas: isolamento e escolha', () => {
  test('com duas casas e nenhuma escolhida, pergunta; o botão escolhe; a casa padrão vale depois', async () => {
    const t = await montar();
    t.casasDe.set(ANA, [CASA_A, CASA_P]);
    await t.conectar(ANA, ZAP_ANA);
    t.sim.roteirizar((_, casa) => ({ texto: `Na ${casa.name}.`, itens: [] }));
    const r = await t.manda(ZAP_ANA, { texto: 'o que tenho hoje?' });
    expect(t.texto(r[0])).toBe(TEXTOS.qualCasa);
    expect(t.botoes(r[0]).map(b => b.title)).toEqual(['Casa da Ana', 'Praia']);
    expect(t.sim.chamadas.responder).toBe(0);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: `casa:${CASA_P.id}` }))[0])).toContain('Praia');
    expect(t.texto((await t.manda(ZAP_ANA, { texto: 'o que tenho hoje?' }))[0])).toBe('Na Praia.');
    // padrão pelo app: só casa da pessoa
    const id = t.mem.vinculos[0].id;
    expect(await escolherPadraoPeloApp(t.d, ANA, id, CASA_B.id, [CASA_A, CASA_P])).toBe(false);
    expect(await escolherPadraoPeloApp(t.d, ANA, id, CASA_A.id, [CASA_A, CASA_P])).toBe(true);
    expect(casaDoVinculo({ casa_atual: null, casa_padrao: CASA_A.id }, [CASA_A, CASA_P])).toEqual(CASA_A);
    expect(casaDoVinculo({ casa_atual: null, casa_padrao: null }, [CASA_A, CASA_P])).toBe('perguntar');
  });

  test('botão de casa de outra pessoa não troca a casa', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    expect(t.texto((await t.manda(ZAP_ANA, { botao: `casa:${CASA_B.id}` }))[0])).toBe(TEXTOS.semAcesso);
    expect(t.mem.vinculos[0].casa_atual).toBeNull();
  });

  test('perdeu o acesso à casa entre a prévia e o Confirmar: nada é gravado', async () => {
    const t = await montar();
    t.casasDe.set(ANA, [CASA_A, CASA_P]);
    await t.conectar(ANA, ZAP_ANA);
    await t.manda(ZAP_ANA, { botao: `casa:${CASA_P.id}` });
    t.sim.roteirizar(() => ({ texto: 'Assim?', itens: [{ bloco: 'anotar', args: { texto: 'chave com o vizinho' } }] }));
    const [ok] = t.botoes((await t.manda(ZAP_ANA, { texto: 'anota a chave' }))[0]);
    t.casasDe.set(ANA, [CASA_A]); // saiu da casa da praia
    expect(t.texto((await t.manda(ZAP_ANA, { botao: ok.id }))[0])).toBe(TEXTOS.semAcesso);
    expect(t.sim.banco).toHaveLength(0);
  });

  test('cada pessoa só vê e grava a própria casa', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    await t.conectar(BIA, ZAP_BIA);
    t.sim.roteirizar((_, casa) => ({ texto: `Na ${casa.name}.`, itens: [{ bloco: 'adicionar_compras', args: { itens: [{ nome: 'arroz' }] } }] }));
    const a = await t.manda(ZAP_ANA, { texto: 'põe arroz' });
    const b = await t.manda(ZAP_BIA, { texto: 'põe arroz' });
    expect(t.texto(a[0])).toContain('Casa da Ana');
    expect(t.texto(b[0])).toContain('Casa da Bia');
    expect(t.texto(b[0])).toContain('Quem vê: a casa toda');
    await t.manda(ZAP_BIA, { botao: t.botoes(b[0])[0].id });
    expect(t.sim.banco.map(l => [l.casa, l.dono])).toEqual([[CASA_B.id, BIA]]);
  });
});

describe('limites, janela e privacidade', () => {
  test('fora da janela de 24 h não responde; mídia recebe aviso de só texto', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    expect(t.texto((await t.manda(ZAP_ANA, { tipo: 'image' }))[0])).toBe(TEXTOS.soTexto);
    const m = mensagem(ZAP_ANA, { texto: 'oi', quando: t.seg() - 25 * 3600 });
    const antes = t.enviados.length;
    await tratar(t.d, { tipo: 'mensagem', wamid: m.id, quando: Number(m.timestamp), de: { bsuid: ZAP_ANA.bsuid, telefone: ZAP_ANA.telefone, nome: null }, grupo: false, texto: 'oi', botao: null, outro: null });
    expect(t.enviados.length).toBe(antes);
    expect(t.logs).toContain('wa.fora_da_janela');
  });

  test('grupo fica de fora; desligado aceita e descarta', async () => {
    const t = await montar();
    const corpo = lote(ZAP_ANA, [mensagem(ZAP_ANA, { texto: 'oi', quando: t.seg(), grupo: true })]);
    const r = await receberWebhook(t.d, t.cfg, new TextEncoder().encode(corpo), assinar(corpo));
    expect(r.filas).toEqual([]);
    const off = await receberWebhook(t.d, { ...t.cfg, ligado: false }, new TextEncoder().encode(corpo), assinar(corpo));
    expect(off).toMatchObject({ status: 200, filas: [] });
    expect(t.mem.entradas.size).toBe(0);
  });

  test('limite por dia de pedidos à Mya', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    t.sim.roteirizar(() => ({ texto: 'ok', itens: [] }));
    let ultimo = '';
    for (let i = 0; i < 41; i++) ultimo = t.texto((await t.manda(ZAP_ANA, { texto: `pedido ${i}` }))[0]);
    expect(ultimo).toBe(TEXTOS.limiteDia);
    expect(t.sim.chamadas.responder).toBe(40);
  });

  test('a fila guarda o texto só no cofre e apaga ao terminar; os logs não têm texto, telefone nem BSUID', async () => {
    const t = await montar();
    await t.conectar(ANA, ZAP_ANA);
    t.sim.roteirizar(() => ({ texto: 'Assim?', itens: [{ bloco: 'anotar', args: { texto: 'remédio da tarde' } }] }));
    await t.manda(ZAP_ANA, { texto: 'anota remédio da tarde' });
    for (const e of t.mem.entradas.values()) {
      expect(e.conteudo).toBeNull();
      expect(e.id).toMatch(/^[0-9a-f]{64}$/);
      expect(e.fila).toMatch(/^[0-9a-f]{64}$/);
    }
    const tudo = JSON.stringify([t.logs, [...t.mem.entradas.values()], t.mem.vinculos, t.mem.desafios]);
    for (const s of TEXTOS_SECRETOS) expect(tudo).not.toContain(s);
  });
});
