import { criarPortaoLab } from '../src/homya2/lab/portao';
import type { AutorizacaoLab, EstadoLab } from '../src/homya2/core/acesso';

describe('portão experimental', () => {
  beforeEach(() => jest.useFakeTimers({now:1000}));
  afterEach(() => jest.useRealTimers());
  const liberar = (): AutorizacaoLab => ({conta:'a',permitido:true,expiraEm:Date.now()+30_000});
  async function resolver() { await Promise.resolve(); await Promise.resolve(); }
  it('renova antes de vencer e fecha ao falhar, sem reiniciar o produto durante consulta válida', async () => {
    const estados: EstadoLab[] = [];
    const consulta = jest.fn().mockImplementationOnce(async()=>liberar()).mockImplementationOnce(async()=>liberar()).mockResolvedValue(null);
    const p = criarPortaoLab('a',consulta,e=>estados.push(e));
    p.iniciar(); await resolver();
    expect(estados.at(-1)?.estado).toBe('autorizado');
    jest.advanceTimersByTime(20_000); await resolver();
    expect(consulta).toHaveBeenCalledTimes(2);
    expect(estados.at(-1)?.estado).toBe('autorizado');
    jest.advanceTimersByTime(20_000); await resolver();
    expect(estados.at(-1)?.estado).toBe('negado');
    p.suspender();
  });
  it('expira mesmo com renovação pendente e ignora a resposta tardia', async () => {
    const estados: EstadoLab[] = [];
    let responder: (v: AutorizacaoLab)=>void = ()=>{};
    const consulta = jest.fn().mockImplementationOnce(async()=>liberar()).mockImplementationOnce(()=>new Promise(resolve=>{responder=resolve;}));
    const p = criarPortaoLab('a',consulta,e=>estados.push(e));
    p.iniciar(); await resolver();
    jest.advanceTimersByTime(30_000);
    expect(estados.at(-1)?.estado).toBe('negado');
    responder(liberar()); await resolver();
    expect(estados.at(-1)?.estado).toBe('negado');
  });
  it('suspensão invalida uma consulta inicial pendente', async () => {
    const estados: EstadoLab[] = [];
    let responder: (v: AutorizacaoLab)=>void = ()=>{};
    const p = criarPortaoLab('a',()=>new Promise(resolve=>{responder=resolve;}),e=>estados.push(e));
    p.iniciar(); p.suspender(); responder(liberar()); await resolver();
    expect(estados.at(-1)?.estado).toBe('negado');
  });
});
