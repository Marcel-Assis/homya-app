import { revisarSerieDetalhadaH2 } from '../src/dados/regras/assistente/serieDetalhadaH2';
const hoje='2026-12-01';
const base={versao:2,tipo:'criar_serie',titulo:'Estudar',primeira:hoje,ate:null,hora:'09:00',fuso:'UTC',regra:{tipo:'dias',intervalo:1},duracaoMin:30,prioridade:'alta',avisoMin:15};
describe('Série detalhada H2',()=>{
  test('atributos explícitos entram na revisão',()=>{
    expect(revisarSerieDetalhadaH2(base,hoje)).toMatchObject({estado:'revisar',rascunho:{dados:{duracaoMin:30,prioridade:'alta',avisoMin:15}}});
    expect(revisarSerieDetalhadaH2({...base,duracaoMin:null,prioridade:null,avisoMin:null},hoje)).toMatchObject({estado:'revisar'});
  });
  test('não aceita prazo absoluto, duração inválida ou aprovação da IA',()=>{
    for(const extra of [{prazo:hoje},{duracaoMin:0},{avisoMin:10081},{aprovado:true},{versao:1}]) expect(revisarSerieDetalhadaH2({...base,...extra},hoje)).toEqual({estado:'invalido'});
  });
});
