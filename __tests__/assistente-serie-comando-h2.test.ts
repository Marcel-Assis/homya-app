import { revisarSerieH2 } from '../src/dados/regras/assistente/serieComandoH2';
const hoje='2026-12-01';
const criar={versao:1,tipo:'criar_serie',titulo:'  Estudar  ',primeira:hoje,ate:null,hora:null,fuso:'America/Sao_Paulo',regra:{tipo:'dias',intervalo:2}};
describe('Revisão de série H2',()=>{
  test('normaliza título e retorna somente rascunho',()=>{
    expect(revisarSerieH2(criar,hoje)).toEqual({estado:'revisar',rascunho:{tipo:'criar_serie',dados:{titulo:'Estudar',primeira:hoje,ate:null,hora:null,fuso:criar.fuso,regra:criar.regra}}});
  });
  test('primeira semanal deve pertencer à máscara; bit 0 domingo',()=>{
    expect(revisarSerieH2({...criar,regra:{tipo:'semanal',mascara:4}},hoje)).toMatchObject({estado:'revisar'});
    expect(revisarSerieH2({...criar,regra:{tipo:'semanal',mascara:1}},hoje)).toEqual({estado:'invalido'});
  });
  test('último dia e dia 31 em mês curto',()=>{
    for(const dia of [-1,31]){
      expect(revisarSerieH2({...criar,primeira:'2028-02-29',regra:{tipo:'mensal',dia}},hoje)).toMatchObject({estado:'revisar'});
      expect(revisarSerieH2({...criar,primeira:'2028-02-28',regra:{tipo:'mensal',dia}},hoje)).toEqual({estado:'invalido'});
    }
  });
  test('substituição é futura, exige ref efêmera e revisão',()=>{
    const e={...criar,tipo:'substituir_serie',primeira:'2026-12-03',aPartirDe:'2026-12-02',ref:'s1',revisao:0};
    expect(revisarSerieH2(e,hoje)).toMatchObject({estado:'revisar',rascunho:{tipo:'substituir_serie',ref:'s1',revisao:0,aPartirDe:'2026-12-02'}});
    for(const alteracao of [{aPartirDe:hoje},{primeira:hoje},{ref:'t1'},{revisao:-1},{revisao:Number.MAX_SAFE_INTEGER},{aprovado:true}]){
      expect(revisarSerieH2({...e,...alteracao},hoje)).toEqual({estado:'invalido'});
    }
  });
  test('não inventa defaults, recusa campos extras e regras inválidas',()=>{
    for(const alteracao of [{titular:'x'},{operacaoId:'x'},{hora:'24:00'},{fuso:'Invalido'},{primeira:'2026-02-30'},{ate:'2026-11-30'},{titulo:' '},{regra:{tipo:'dias',intervalo:0}},{regra:{tipo:'dias',intervalo:2,dia:31}},{regra:{tipo:'semanal',mascara:128}},{regra:{tipo:'mensal',dia:0}}]){
      expect(revisarSerieH2({...criar,...alteracao},hoje)).toEqual({estado:'invalido'});
    }
    expect(revisarSerieH2(criar,null)).toEqual({estado:'invalido'});
  });
});
