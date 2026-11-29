import { fireEvent, render } from '@testing-library/react-native';
import { PainelLab } from '../src/homya2/telas/PainelLab';

describe('painel experimental do Lab', () => {
  it('mostra os módulos como informativos e permite alternar tema e voltar', async () => {
    const voltar = jest.fn();
    const tela = await render(<PainelLab aoVoltar={voltar} />);
    expect(tela.getByText('Homya Lab')).toBeTruthy();
    expect(tela.getByText('Plugins')).toBeTruthy();
    expect(tela.getByText('Protótipo · sem dados reais')).toBeTruthy();
    expect(tela.queryByRole('button', { name: 'Plugins' })).toBeNull();
    await fireEvent.press(tela.getByRole('button', { name: 'Experimentar tema escuro' }));
    expect(tela.getByRole('button', { name: 'Experimentar tema claro' })).toBeTruthy();
    await fireEvent.press(tela.getByRole('button', { name: 'Voltar ao Homya atual' }));
    expect(voltar).toHaveBeenCalledTimes(1);
  });
});
