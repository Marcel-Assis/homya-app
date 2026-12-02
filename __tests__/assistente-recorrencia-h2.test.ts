import { projetarSerieH2 } from '../src/dados/regras/assistente/recorrenciaH2';

const janela = {versao:1,tipo:'consultar',inicio:'2026-12-01',fim:'2026-12-07',fuso:'America/Sao_Paulo'};
const diaria = {tipo:'criar_tarefa',titulo:'Estudar',data:'2026-12-01',recorrencia:{tipo:'dias',intervalo:2}};
const projetar = (i:unknown=diaria, p:unknown=janela, e:unknown=[]) => projetarSerieH2({versao:1,intencoes:[i]},p,e);
const dias = (r:ReturnType<typeof projetarSerieH2>) => {
  if (r.estado !== 'projetada') throw Error('Projeção inválida');
  return r.ocorrencias.map(o=>o.dia);
};

describe('Série H2: projeção civil sintética com exceções',()=>{
  test('intervalo de dois dias, sem materializar registros',()=>{
    expect(dias(projetar())).toEqual(['2026-12-01','2026-12-03','2026-12-05','2026-12-07']);
  });
  test('primeira ocorrência semanal segue regra e validade inclusiva',()=>{
    const r=projetar({...diaria,recorrencia:{tipo:'semanal',dias:[1,3,5]},ate:'2026-12-04'});
    expect(r).toMatchObject({estado:'projetada',primeira:'2026-12-02'});
    expect(dias(r)).toEqual(['2026-12-02','2026-12-04']);
  });
  test('dia 31 é ajustado ao último dia em fevereiro bissexto e comum',()=>{
    for (const [ano,fim] of [['2028','29'],['2027','28']]) {
      const r=projetar({...diaria,data:ano+'-01-31',recorrencia:{tipo:'mensal',dia:31}},
        {...janela,inicio:ano+'-02-01',fim:ano+'-02-'+fim});
      expect(dias(r)).toEqual([ano+'-02-'+fim]);
    }
  });
  test('último dia do mês e limite antes da primeira ocorrência',()=>{
    expect(dias(projetar({...diaria,data:'2026-11-02',recorrencia:{tipo:'mensal',dia:-1}},
      {...janela,inicio:'2026-11-01',fim:'2026-11-30'}))).toEqual(['2026-11-30']);
    expect(projetar({...diaria,recorrencia:{tipo:'semanal',dias:[3]},ate:'2026-12-01'})).toEqual({estado:'invalida',motivo:'serie'});
  });
  test('concluir ou pular preserva a identidade original',()=>{
    expect(projetar(diaria,janela,[{origem:'2026-12-01',estado:'concluida'},{origem:'2026-12-03',estado:'pulada'}])).toMatchObject({
      ocorrencias:[{origem:'2026-12-01',estado:'concluida'},{origem:'2026-12-03',estado:'pulada'},{origem:'2026-12-05',estado:'prevista'},{origem:'2026-12-07',estado:'prevista'}],
    });
  });
  test('transferência não muda a série nem funde ocorrências no mesmo dia',()=>{
    const r=projetar(diaria,janela,[{origem:'2026-12-01',estado:'reagendada',destino:'2026-12-03'}]);
    expect(r).toMatchObject({ocorrencias:[
      {origem:'2026-12-01',dia:'2026-12-03',estado:'reagendada'},
      {origem:'2026-12-03',dia:'2026-12-03',estado:'prevista'},
      {origem:'2026-12-05'},{origem:'2026-12-07'},
    ]});
  });
  test('transferências de fora para dentro e de dentro para fora são explícitas',()=>{
    const r=projetar({...diaria,data:'2026-11-29'},janela,[
      {origem:'2026-11-29',estado:'reagendada',destino:'2026-12-02'},
      {origem:'2026-12-03',estado:'reagendada',destino:'2026-12-08'},
    ]);
    expect(dias(r)).toEqual(['2026-12-01','2026-12-02','2026-12-05','2026-12-07']);
    expect(r).toMatchObject({transferidas:[{origem:'2026-12-03',dia:'2026-12-08',estado:'reagendada'}]});
  });
  test('exceções inválidas recusam o conjunto',()=>{
    const e={origem:'2026-12-01',estado:'concluida'};
    for(const es of [[e,e],[{...e,origem:'2026-12-02'}],[{...e,destino:'2026-12-05'}],
      [{origem:'2026-12-01',estado:'reagendada',destino:'2026-02-30'}],[{...e,id:'externo'}],null]) {
      expect(projetar(diaria,janela,es)).toEqual({estado:'invalida',motivo:'excecao'});
    }
  });
  test('não inventa data, série, janela ou exceções ausentes',()=>{
    expect(projetar({...diaria,data:undefined})).toEqual({estado:'invalida',motivo:'serie'});
    expect(projetar({...diaria,recorrencia:undefined})).toEqual({estado:'invalida',motivo:'serie'});
    expect(projetar(diaria,{...janela,fim:'2027-02-01'})).toEqual({estado:'invalida',motivo:'entrada'});
  });
});
