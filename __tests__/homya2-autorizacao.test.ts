import { consultarAutorizacaoLab, PRAZO_VERIFICACAO_LAB_MS, VALIDADE_LAB_MS, type ConsultaUsuarioLab } from '../src/homya2/lab/autorizacao';
const credencial = { conta:'a', token:'token-ficticio', expiraEm:100_000 };
const usuario = { id:'a', app_metadata:{homya_lab:true} };
const resposta = (user: typeof usuario | null) => ({data:{user},error:null});
describe('consulta remota de autorização Lab', () => {
  it('exige consulta online com o token recebido e limita a validade', async () => {
    const consultar = jest.fn<ReturnType<ConsultaUsuarioLab>,Parameters<ConsultaUsuarioLab>>().mockResolvedValue(resposta(usuario));
    expect(await consultarAutorizacaoLab(credencial,consultar,()=>1000)).toEqual({conta:'a',permitido:true,expiraEm:1000+VALIDADE_LAB_MS});
    expect(consultar).toHaveBeenCalledWith('token-ficticio');
    expect(await consultarAutorizacaoLab({...credencial,expiraEm:2000},consultar,()=>1000)).toEqual({conta:'a',permitido:true,expiraEm:2000});
  });
  it('não consulta sem sessão, token ou validade', async () => {
    const consultar = jest.fn();
    for(const c of [null,{...credencial,token:''},{...credencial,expiraEm:1000},{...credencial,expiraEm:NaN}]) {
      expect(await consultarAutorizacaoLab(c,consultar,()=>1000)).toBeNull();
    }
    expect(consultar).not.toHaveBeenCalled();
  });
  it('nega outra conta, metadados editáveis, valores não booleanos e erro remoto', async () => {
    const casos = [
      {data:{user:{...usuario,id:'b'}},error:null},
      {data:{user:{id:'a',user_metadata:{homya_lab:true}}},error:null},
      {data:{user:{id:'a',app_metadata:{homya_lab:'true'}}},error:null},
      {data:{user:usuario},error:Error('rede')},
      {data:{user:null},error:null},
    ];
    for(const r of casos) expect(await consultarAutorizacaoLab(credencial,async()=>r,()=>1000)).toBeNull();
    expect(await consultarAutorizacaoLab(credencial,async()=>{throw Error('offline');},()=>1000)).toBeNull();
  });
  it('nega resposta que demora demais e não reaproveita resposta tardia', async () => {
    jest.useFakeTimers();
    try {
      let concluir: (r: ReturnType<typeof resposta>)=>void = ()=>{};
      const consulta = consultarAutorizacaoLab(credencial,()=>new Promise(resolve=>{concluir=resolve;}),()=>1000);
      jest.advanceTimersByTime(PRAZO_VERIFICACAO_LAB_MS);
      expect(await consulta).toBeNull();
      concluir(resposta(usuario));
      expect(await consulta).toBeNull();
    } finally { jest.useRealTimers(); }
  });
});
