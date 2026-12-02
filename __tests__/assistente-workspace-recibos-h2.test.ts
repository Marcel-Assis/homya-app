import type { DiarioH2, TentativaH2 } from '../src/dados/homya2/diarioH2';
import { criarWorkspacePrimeiraFatia } from '../src/dados/homya2/workspacePrimeiraFatia';
import { criarCasosPrimeiraFatia } from '../src/dados/regras/assistente/casosPrimeiraFatia';
import { criarConsultaRecibosH2 } from '../src/dados/regras/assistente/recibosH2';

const op='11111111-1111-4111-8111-111111111111';
const recorte='22222222-2222-4222-8222-222222222222';
const periodo={versao:1,tipo:'consultar',inicio:'2026-12-01',fim:'2026-12-31',fuso:'UTC'};
const consulta={versao:1,limite:20,cursor:null};
const resposta={versao:1,estado:'completo',recibos:[{operacaoId:op,criadoEm:'2026-12-02T10:00:00.123456Z',tipo:'criar',estado:'confirmado',revisao:0}]};
function preparar(habilitado=true) {
  const tentativa:TentativaH2={pedido:{versao:1,tipo:'criar',operacaoId:op,titulo:'Fixture',dia:'2026-12-02',hora:null},recorte:null};
  const diario:DiarioH2={ler:jest.fn().mockResolvedValue(tentativa),reservar:jest.fn(),finalizar:jest.fn()};
  const porta={consultar:jest.fn().mockResolvedValue({recorte,resposta:{versao:1,inicio:periodo.inicio,fim:periodo.fim,fuso:periodo.fuso,estado:'completo',itens:[]}}),executar:jest.fn()};
  const historico={consultar:jest.fn().mockResolvedValue({estado:'recebido',resposta})};
  const w=criarWorkspacePrimeiraFatia(criarCasosPrimeiraFatia(porta),()=>op,diario,
    habilitado?criarConsultaRecibosH2(historico):undefined);
  return {w,diario,porta,historico};
}
describe('Workspace H2: recuperação histórica sem modificar diário',()=>{
  test('capacidade desabilitada por padrão',async()=>{
    const {w,historico}=preparar(false);
    expect(await w.listarRecibos(consulta)).toEqual({estado:'desabilitado'});
    expect(historico.consultar).not.toHaveBeenCalled();
  });
  test('recibo confirmado não limpa tentativa incerta nem repete escrita',async()=>{
    const {w,diario,porta}=preparar();
    await w.consultar(periodo);
    const antes=w.snapshot();
    expect(antes.precisaRepetir).toBe(true);
    expect(await w.listarRecibos(consulta)).toMatchObject({estado:'completo',recibos:resposta.recibos});
    expect(w.snapshot()).toEqual(antes);
    expect(diario.finalizar).not.toHaveBeenCalled();
    expect(diario.reservar).not.toHaveBeenCalled();
    expect(porta.executar).not.toHaveBeenCalled();
  });
  test('encerrar descarta resposta em voo e bloqueia novas leituras',async()=>{
    const {w,historico}=preparar();
    let liberar!:(v:unknown)=>void;
    historico.consultar.mockImplementationOnce(()=>new Promise(r=>{liberar=r;}));
    const voo=w.listarRecibos(consulta);
    expect(w.snapshot().ocupado).toBe(true);
    w.encerrar();liberar({estado:'recebido',resposta});
    expect(await voo).toEqual({estado:'indisponivel'});
    expect(await w.listarRecibos(consulta)).toEqual({estado:'indisponivel'});
    expect(historico.consultar).toHaveBeenCalledTimes(1);
  });
  test('não há segunda consulta concorrente nem escrita durante leitura',async()=>{
    const {w,historico,porta}=preparar();
    let liberar!:(v:unknown)=>void;
    historico.consultar.mockImplementationOnce(()=>new Promise(r=>{liberar=r;}));
    const voo=w.listarRecibos(consulta);
    expect(await w.listarRecibos(consulta)).toEqual({estado:'ocupado'});
    await w.alterar({tipo:'criar',titulo:'Outra',dia:'2026-12-02',hora:null},true);
    expect(porta.executar).not.toHaveBeenCalled();
    liberar({estado:'recebido',resposta});
    expect(await voo).toMatchObject({estado:'completo'});
    expect(w.snapshot().ocupado).toBe(false);
  });
  test('falha histórica não altera agenda nem bloqueia recuperação posterior',async()=>{
    const {w,historico}=preparar();
    await w.consultar(periodo);const antes=w.snapshot();
    historico.consultar.mockRejectedValueOnce(Error('falha'));
    expect(await w.listarRecibos(consulta)).toEqual({estado:'indisponivel'});
    expect(w.snapshot()).toEqual(antes);
    expect(await w.listarRecibos(consulta)).toMatchObject({estado:'completo'});
  });
});
