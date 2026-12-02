import { revisarOcorrenciaH2 } from '../src/dados/regras/assistente/revisaoOcorrenciaH2';
const periodo={versao:1,tipo:'consultar',inicio:'2026-12-01',fim:'2026-12-07',fuso:'UTC'};
const item={ref:'o1',origem:periodo.inicio,dia:periodo.inicio,estado:'prevista',revisao:0,desfazivel:false};
const resposta={versao:1,inicio:periodo.inicio,fim:periodo.fim,fuso:periodo.fuso,estado:'completo',itens:[item]};
const pedido={versao:1,acao:'concluir',ref:'o1',revisao:0};
const revisar=(p:unknown=pedido,r:unknown=resposta)=>revisarOcorrenciaH2(p,periodo,r);
describe('Revisão de ocorrência H2',()=>{
  test('retorna revisão, não escrita nem UUID',()=>{
    expect(revisar()).toEqual({estado:'revisar',anterior:item,acao:'concluir',destino:null});
    expect(revisar({...pedido,acao:'pular'})).toMatchObject({estado:'revisar'});
  });
  test('reagendar somente para data diferente dentro da janela',()=>{
    expect(revisar({...pedido,acao:'reagendar',destino:'2026-12-03'})).toMatchObject({estado:'revisar',destino:'2026-12-03'});
    expect(revisar({...pedido,acao:'reagendar',destino:item.dia})).toEqual({estado:'recusado'});
    expect(revisar({...pedido,acao:'reagendar',destino:'2026-12-08'})).toEqual({estado:'invalido'});
  });
  test('reabrir exige fechada e desfazer exige recibo elegível no recorte',()=>{
    expect(revisar({...pedido,acao:'reabrir'})).toEqual({estado:'recusado'});
    expect(revisar({...pedido,acao:'desfazer'})).toEqual({estado:'recusado'});
    const r={...resposta,itens:[{...item,estado:'concluida',revisao:1,desfazivel:true}]};
    expect(revisar({...pedido,acao:'reabrir',revisao:1},r)).toMatchObject({estado:'revisar'});
    expect(revisar({...pedido,acao:'desfazer',revisao:1},r)).toMatchObject({estado:'revisar'});
    expect(revisar({...pedido,revisao:1},r)).toEqual({estado:'recusado'});
  });
  test('recorte parcial, duplicado, incoerente ou de outro fuso não autoriza',()=>{
    for(const r of [null,{...resposta,estado:'limite'},{...resposta,fuso:'America/Sao_Paulo'},{...resposta,itens:[item,item]},{...resposta,itens:[{...item,desfazivel:true}]},{...resposta,itens:[{...item,dia:'2026-12-03'}]}]){
      expect(revisar(pedido,r)).toEqual({estado:'recorte_incompleto'});
    }
  });
  test('ref e revisão obsoletas; campos de autoridade vindos do pedido são recusados',()=>{
    expect(revisar({...pedido,ref:'o2'})).toEqual({estado:'alvo_obsoleto'});
    expect(revisar({...pedido,revisao:1})).toEqual({estado:'alvo_obsoleto'});
    for(const extra of [{aprovado:true},{titular:'x'},{original:'x'},{destino:item.dia},{ref:'c1'}]){
      expect(revisar({...pedido,...extra})).toEqual({estado:'invalido'});
    }
  });
});
