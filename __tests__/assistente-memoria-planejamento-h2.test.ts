import { alterarMemoriaH2,cadernoVazioH2,memoriasPermitidasLocaisH2 } from '../src/dados/regras/assistente/memoriaPessoalH2';
import { planejarDiaH2 } from '../src/dados/regras/assistente/planejamentoAdaptativoH2';
import type { ItemOrganizacaoH2 } from '../src/dados/regras/assistente/organizacaoH2';
const id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',dia='2026-12-02';
describe('Memória local H2',()=>{
 test('consentimento desligado, edição revoga, exclusão remove texto',()=>{
  const c=alterarMemoriaH2(cadernoVazioH2(),{acao:'criar',id,tipo:'preferencia',texto:'Estudar cedo',expira:null},dia);
  expect(memoriasPermitidasLocaisH2(c,dia)).toEqual([]);
  const p=alterarMemoriaH2(c,{acao:'permitir_local',id,permitido:true},dia);
  expect(memoriasPermitidasLocaisH2(p,dia)).toHaveLength(1);
  const e=alterarMemoriaH2(p,{acao:'editar',id,texto:'Estudar à tarde',expira:null},dia);
  expect(memoriasPermitidasLocaisH2(e,dia)).toEqual([]);
  expect(JSON.stringify(alterarMemoriaH2(e,{acao:'apagar',id},dia))).not.toContain('Estudar');
 });
 test('inferência exige confirmação e temporária expira',()=>{
  const c=alterarMemoriaH2(cadernoVazioH2(),{acao:'criar',id,tipo:'inferencia',texto:'Hipótese',expira:'2026-12-03'},dia);
  expect(()=>alterarMemoriaH2(c,{acao:'permitir_local',id,permitido:true},dia)).toThrow();
  expect(alterarMemoriaH2(c,{acao:'confirmar_inferencia',id},dia).itens[0]).toMatchObject({tipo:'fato',usoLocal:false});
  expect(alterarMemoriaH2(c,{acao:'limpar_expiradas'},'2026-12-03').itens).toEqual([]);
 });
});
describe('Planejamento adaptativo H2',()=>{
 const j={dia,fuso:'UTC',inicio:'08:00',fim:'18:00',agora:'08:00',energia:'normal' as const,sonoHoras:null,flexiveis:['v2'],imprevisto:{inicio:'09:00',duracaoMin:60}};
 const itens:ItemOrganizacaoH2[]=[
  {ref:'v1',titulo:'Protegido',dia,hora:'12:00',revisao:0,tipo:'compromisso',fim:'13:00'},
  {ref:'v2',titulo:'Flexível',dia,hora:'09:00',revisao:0,tipo:'tarefa',estado:'aberta',duracaoMin:30,prioridade:'normal',avisoMin:null,prazo:null,passosTotal:0,passosFeitos:0}];
 test('preserva compromisso e propõe adaptação do item selecionado',()=>{
  const r=planejarDiaH2(j,itens);expect(r.estado).toBe('proposta');
  if(r.estado!=='proposta')throw Error('Proposta');
  expect(r.proposta.mudancas).toContainEqual({acao:'manter',id:'v1',inicio:720});
  expect(r.proposta.mudancas).toContainEqual(expect.objectContaining({acao:'mover',id:'v2'}));
  expect(planejarDiaH2({...j,flexiveis:['v1']},itens)).toEqual({estado:'invalido'});
 });
 test('não inventa disponibilidade com duração desconhecida',()=>{
  expect(planejarDiaH2(j,[...itens,{...itens[1],ref:'v3',hora:null}])).toEqual({estado:'dados_insuficientes',refs:['v3']});
 });
});
