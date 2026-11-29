import { buscarCapacidade, listarCapacidades } from '../src/homya2/core/capacidades';
import { lerComposicaoPlugin, validarValorCampo } from '../src/homya2/plugins/composicao';
const manifesto = { id:'estudo', versao:1, nome:'Estudo', capacidades:[{id:'registro.numero',versao:1},{id:'painel.resumo',versao:1}] };
const campo = {id:'minutos',capacidade:'registro.numero',nome:'Minutos'};
const painel = {id:'resumo',capacidade:'painel.resumo',nome:'Resumo',campos:['minutos']};
describe('catálogo e composição declarativa do Lab',()=>{
  it('descobre contratos por versão sem expor catálogo mutável',()=>{
    const lista=listarCapacidades();
    expect(lista).toHaveLength(3);
    expect(buscarCapacidade('registro.numero',1)?.estado).toBe('contrato');
    expect(buscarCapacidade('registro.numero',2)).toBeNull();
    lista.pop();
    expect(listarCapacidades()).toHaveLength(3);
  });
  it('aceita painel que referencia campo da mesma definição, independentemente da ordem',()=>{
    const v={manifesto,componentes:[painel,campo]};
    expect(lerComposicaoPlugin(v)).toEqual(v);
    expect(lerComposicaoPlugin(v)?.componentes[0]).not.toBe(painel);
  });
  it('rejeita referências externas, duplicadas, ciclos e capacidades não declaradas',()=>{
    for(const componentes of [[{...painel,campos:['externo']},campo],[{...painel,campos:['resumo']},campo],[{...painel,campos:['minutos','minutos']},campo],[campo,campo],[{...campo,capacidade:'registro.marcacao'}],[{...campo,valor:5}],[{...painel,campos:[]},campo]]) {
      expect(lerComposicaoPlugin({manifesto,componentes})).toBeNull();
    }
  });
  it('valida tipos de registros sem coerção ou números não finitos',()=>{
    expect(validarValorCampo('registro.numero',0)).toBe(true);
    expect(validarValorCampo('registro.numero','12')).toBe(false);
    expect(validarValorCampo('registro.numero',Infinity)).toBe(false);
    expect(validarValorCampo('registro.numero',NaN)).toBe(false);
    expect(validarValorCampo('registro.marcacao',false)).toBe(true);
    expect(validarValorCampo('registro.marcacao',0)).toBe(false);
    expect(validarValorCampo('painel.resumo',5)).toBe(false);
  });
});
