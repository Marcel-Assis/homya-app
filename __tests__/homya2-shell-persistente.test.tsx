import { act, fireEvent, render } from '@testing-library/react-native';
import { Homya2 } from '../src/homya2/telas/Homya2';
import { criarArmazenamentoMemoria } from '../src/homya2/dados/memoria';
import { criarSessaoPlanoDemo, type EstadoPlanoPersistido } from '../src/homya2/lab/sessaoPlanoDemo';
import { criarPlanoDemonstracao } from '../src/homya2/lab/planoDemonstracao';

describe('shell de teste com armazenamento injetado',()=>{
  it('recupera instalação e registros confirmados após remontagem',async()=>{
    const a=criarArmazenamentoMemoria(), tela=await render(<Homya2 armazenamentoSintetico={a} />);
    await act(async()=>{});
    await fireEvent.press(tela.getByRole('tab',{name:'Ferramentas'}));
    await fireEvent.press(tela.getByRole('button',{name:'Instalar demonstração'}));
    await act(async()=>{});
    await fireEvent.press(tela.getByRole('button',{name:'Ativar plano'}));
    await fireEvent.press(tela.getByRole('button',{name:'Confirmar'}));
    await act(async()=>{});
    await fireEvent.press(tela.getByRole('tab',{name:'Hoje'}));
    await fireEvent.press(tela.getByRole('checkbox',{name:'Ler uma página'}));
    await act(async()=>{});
    await fireEvent.press(tela.getByRole('button',{name:'Registrar zero'}));
    await act(async()=>{});
    expect(tela.getByText('0 páginas')).toBeTruthy();
    await tela.unmount();
    const nova=await render(<Homya2 armazenamentoSintetico={a} />);
    await act(async()=>{});
    expect(nova.getByRole('checkbox',{name:'Ler uma página',checked:true})).toBeTruthy();
    expect(nova.getByText('0 páginas')).toBeTruthy();
    await nova.unmount();
  });
  it('bloqueia sobrescrita concorrente e exige recarregar',async()=>{
    const a=criarArmazenamentoMemoria(), estados:EstadoPlanoPersistido[]=[];
    const s=criarSessaoPlanoDemo(a,e=>estados.push(e)), t=criarSessaoPlanoDemo(a,()=>{});
    await s.carregar(); await t.carregar();
    const instalar=()=>criarPlanoDemonstracao('2026-11-29');
    await t.alterar(null,instalar); await s.alterar(null,instalar);
    expect(estados.at(-1)).toEqual({estado:'conflito'});
    const mutar=jest.fn(instalar);
    await s.alterar(null,mutar); expect(mutar).not.toHaveBeenCalled();
    await s.carregar();
    expect(estados.at(-1)).toMatchObject({estado:'pronto',revisao:1});
    s.fechar();t.fechar();
  });
  it('erro de leitura não exibe instalação nem permite sobrescrever',async()=>{
    const a={ler:async()=>({estado:'indisponivel' as const}),compararEGravar:jest.fn()};
    const tela=await render(<Homya2 armazenamentoSintetico={a}/>);
    await act(async()=>{});
    await fireEvent.press(tela.getByRole('tab',{name:'Ferramentas'}));
    expect(tela.queryByRole('button',{name:'Instalar demonstração'})).toBeNull();
    expect(tela.getByRole('button',{name:'Recarregar dados locais'})).toBeTruthy();
    expect(a.compararEGravar).not.toHaveBeenCalled();
    await tela.unmount();
  });
  it('sessão encerrada ignora leitura tardia',async()=>{
    let concluir: (v:{estado:'ausente'})=>void=()=>{};
    const a={ler:()=>new Promise<{estado:'ausente'}>(ok=>{concluir=ok;}),compararEGravar:jest.fn()};
    const observar=jest.fn(),s=criarSessaoPlanoDemo(a,observar);
    const leitura=s.carregar();s.fechar();concluir({estado:'ausente'});await leitura;
    expect(observar).toHaveBeenCalledTimes(1);
    expect(observar).toHaveBeenCalledWith({estado:'carregando'});
  });
});
