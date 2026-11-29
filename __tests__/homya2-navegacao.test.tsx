import { fireEvent, render } from '@testing-library/react-native';
import { Homya2 } from '../src/homya2/telas/Homya2';
import { iniciarNavegacaoHomya2, navegarHomya2, secaoHomya2, secoesHomya2 } from '../src/homya2/core/navegacao';

describe('shell independente Homya 2.0', () => {
  it('começa no Hoje e rejeita destinos desconhecidos', () => {
    const n = iniciarNavegacaoHomya2();
    expect(n.atual).toBe('hoje');
    expect(navegarHomya2(n, 'plugins-admin')).toBe(n);
    expect(secaoHomya2(null)).toBeNull();
    expect(new Set(secoesHomya2.map(s => s.id)).size).toBe(4);
    expect(navegarHomya2(n, 'ferramentas')).toEqual({ atual: 'ferramentas' });
  });
  it('navega entre as telas sem depender do painel do Lab', async () => {
    const tela = await render(<Homya2 />);
    expect(tela.getByText('Seu dia')).toBeTruthy();
    await fireEvent.press(tela.getByRole('tab', {name:'Ferramentas'}));
    expect(tela.getByText('Suas ferramentas')).toBeTruthy();
    await fireEvent.press(tela.getByRole('tab', {name:'Inteligência'}));
    expect(tela.getByText('Inteligência pessoal')).toBeTruthy();
    await fireEvent.press(tela.getByRole('tab', {name:'Ajustes'}));
    await fireEvent.press(tela.getByRole('button', {name:'Tema escuro'}));
    expect(tela.getByRole('button', {name:'Tema claro'})).toBeTruthy();
    expect(tela.queryByRole('button', {name:'Sair do ambiente experimental'})).toBeNull();
  });
  it('oferece saída somente quando o hospedeiro fornece callback', async () => {
    const sair = jest.fn();
    const tela = await render(<Homya2 aoSair={sair} />);
    await fireEvent.press(tela.getByRole('button',{name:'Sair do ambiente experimental'}));
    expect(sair).toHaveBeenCalledTimes(1);
  });
});
