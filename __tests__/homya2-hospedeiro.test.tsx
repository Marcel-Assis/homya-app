import { act, fireEvent, render } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { HospedeiroLab } from '../src/homya2/lab/HospedeiroLab';

describe('hospedeiro do produto', () => {
  it('só monta o novo app após autorização e o retira ao trocar conta', async () => {
    const anterior = AppState.currentState;
    AppState.currentState = 'active';
    try {
      const voltar = jest.fn();
      const consultar = async () => ({conta:'a',permitido:true,expiraEm:Date.now()+30_000});
      const tela = await render(<HospedeiroLab conta="a" consultar={consultar} aoVoltar={voltar} />);
      await act(async()=>{});
      expect(tela.getByText('Seu dia')).toBeTruthy();
      await tela.rerender(<HospedeiroLab conta="b" consultar={consultar} aoVoltar={voltar} />);
      await act(async()=>{});
      expect(tela.queryByText('Seu dia')).toBeNull();
      await fireEvent.press(tela.getByRole('button',{name:'Voltar ao Homya atual'}));
      expect(voltar).toHaveBeenCalledTimes(1);
      await tela.unmount();
    } finally { AppState.currentState = anterior; }
  });
});
