import { validarPedidoPrimeiraFatia, verificarEdicaoPrimeiraFatia, type ReferenciaPrimeiraFatia } from '../src/dados/regras/assistente/primeiraFatia';

const operacaoId = '11111111-1111-4111-8111-111111111111';
const consulta = { versao:1,tipo:'consultar',inicio:'2026-12-01',fim:'2026-12-31',fuso:'America/Sao_Paulo' };
const criar = { versao:1,tipo:'criar',operacaoId,titulo:'  Ler   livro ',dia:'2026-12-01',hora:null };
const concluir = { versao:1 as const,tipo:'concluir' as const,operacaoId,ref:'t1',revisao:0 };

describe('Contrato candidato da primeira fatia H2', () => {
  test('consulta por período inclusivo e fuso explícito', () => {
    expect(validarPedidoPrimeiraFatia(consulta)).toEqual({ok:true,pedido:consulta});
    for (const variante of [
      {fim:'2027-01-01'}, {fim:'2026-11-30'}, {inicio:'2026-02-30'},
      {fuso:'Fuso/Inexistente'}, {fuso:'+03:00'}, {usuario:'outro'}, {versao:2},
    ]) expect(validarPedidoPrimeiraFatia({...consulta,...variante}).ok).toBe(false);
  });
  test('criar normaliza título sem aceitar campos externos', () => {
    expect(validarPedidoPrimeiraFatia(criar)).toEqual({ok:true,pedido:{...criar,titulo:'Ler livro'}});
    for (const variante of [
      {titulo:' '}, {titulo:'x'.repeat(121)}, {hora:'24:00'}, {dia:'2026-02-29'},
      {operacaoId:'123'}, {owner:'outro'}, {id:'real'}, {tipo:'sql'}, {hora:undefined},
    ]) expect(validarPedidoPrimeiraFatia({...criar,...variante}).ok).toBe(false);
  });
  test('edições fechadas exigem referência efêmera e revisão esperada', () => {
    expect(validarPedidoPrimeiraFatia(concluir)).toEqual({ok:true,pedido:concluir});
    expect(validarPedidoPrimeiraFatia({...concluir,tipo:'reabrir'}).ok).toBe(true);
    expect(validarPedidoPrimeiraFatia({...concluir,tipo:'reagendar',dia:'2026-12-03',hora:'10:00'}).ok).toBe(true);
    for (const variante of [
      {ref:'c1'}, {ref:operacaoId}, {ref:'__proto__'}, {revisao:-1}, {revisao:0.5},
      {revisao:Number.MAX_SAFE_INTEGER+1}, {revisao:undefined}, {dia:'2026-12-03'}, {tipo:'excluir'},
    ]) expect(validarPedidoPrimeiraFatia({...concluir,...variante}).ok).toBe(false);
    expect(validarPedidoPrimeiraFatia({...concluir,tipo:'reagendar',dia:'2026-12-03'}).ok).toBe(false);
  });
  test('entradas desconhecidas falham sem lançar', () => {
    for(const valor of [null,[],1,'criar',{},Object.create(concluir)]) expect(validarPedidoPrimeiraFatia(valor).ok).toBe(false);
  });
  test('referências não autorizadas e compromissos são recusados; revisão obsoleta conflita', () => {
    const autorizadas = new Map<string,ReferenciaPrimeiraFatia>([
      ['t1',{tipo:'tarefa',revisao:0,estado:'aberta'}],
      ['t2',{tipo:'tarefa',revisao:1,estado:'concluida'}],
      ['t3',{tipo:'compromisso',revisao:0}],
    ]);
    expect(verificarEdicaoPrimeiraFatia(concluir,autorizadas)).toBe('permitida');
    expect(verificarEdicaoPrimeiraFatia({...concluir,ref:'t4'},autorizadas)).toBe('recusada');
    expect(verificarEdicaoPrimeiraFatia({...concluir,ref:'t3'},autorizadas)).toBe('recusada');
    expect(verificarEdicaoPrimeiraFatia({...concluir,ref:'t2'},autorizadas)).toBe('conflito');
    expect(verificarEdicaoPrimeiraFatia({...concluir,ref:'t2',revisao:1},autorizadas)).toBe('recusada');
    expect(verificarEdicaoPrimeiraFatia({...concluir,tipo:'reabrir',ref:'t2',revisao:1},autorizadas)).toBe('permitida');
  });
});
