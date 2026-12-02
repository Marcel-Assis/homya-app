import { render,screen,fireEvent } from '@testing-library/react-native';
import { WorkspacePrimeiraFatia } from '@/components/assistente/WorkspacePrimeiraFatia';
import { criarWorkspacePrimeiraFatia } from '@/dados/homya2/workspacePrimeiraFatia';
import { criarCasosPrimeiraFatia } from '@/dados/regras/assistente/casosPrimeiraFatia';
import type { DiarioH2,TentativaH2 } from '@/dados/homya2/diarioH2';

jest.mock('@/components/ui',()=>{
  const {Text,TextInput,Pressable}=require('react-native');
  return {
    Texto:Text,
    Campo:({rotulo,...props}:{rotulo:string})=><TextInput accessibilityLabel={rotulo} {...props}/>,
    Botao:({titulo,onPress,disabled}:{titulo:string;onPress:()=>void;disabled?:boolean})=><Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}><Text>{titulo}</Text></Pressable>,
  };
});
const inicio='2026-12-01',fim='2026-12-31',fuso='UTC';
const id='11111111-1111-4111-8111-111111111111';
const recorte='22222222-2222-4222-8222-222222222222';
const item={tipo:'tarefa',ref:'t1',titulo:'Ler',dia:inicio,hora:null,revisao:0,estado:'aberta'};
function preparar(){
  let pendente:TentativaH2|null=null;
  const diario:DiarioH2={
    ler:async()=>pendente,
    reservar:async t=>{pendente=t;return true;},
    finalizar:async()=>{pendente=null;return true;},
  };
  const resposta={versao:1,inicio,fim,fuso,estado:'completo',itens:[item]};
  const porta={consultar:jest.fn().mockResolvedValue({recorte,resposta}),executar:jest.fn().mockResolvedValue({versao:1,operacaoId:id,estado:'confirmado',revisao:1})};
  const workspace=criarWorkspacePrimeiraFatia(criarCasosPrimeiraFatia(porta),()=>id,diario);
  return {workspace,porta,resposta};
}
test('consulta e conclusão mostram somente a projeção confirmada',async()=>{
  const {workspace,porta,resposta}=preparar();
  await render(<WorkspacePrimeiraFatia workspace={workspace} inicio={inicio} fim={fim} fuso={fuso}/>);
  await fireEvent.press(screen.getByText('Carregar agenda'));
  expect(await screen.findByText('Ler')).toBeTruthy();
  porta.consultar.mockResolvedValueOnce({recorte,resposta:{...resposta,itens:[{...item,estado:'concluida',revisao:1}]}});
  await fireEvent.press(screen.getByText('Concluir'));
  expect(await screen.findByText('Concluída')).toBeTruthy();
  expect(porta.executar).toHaveBeenCalledWith(expect.objectContaining({tipo:'concluir',ref:'t1',revisao:0}),recorte);
});
test('falha de leitura não é apresentada como agenda vazia',async()=>{
  const {workspace,porta}=preparar();
  porta.consultar.mockRejectedValueOnce(Error('rede'));
  await render(<WorkspacePrimeiraFatia workspace={workspace} inicio={inicio} fim={fim} fuso={fuso}/>);
  await fireEvent.press(screen.getByText('Carregar agenda'));
  expect(await screen.findByText('Não foi possível consultar a agenda. Isso não significa que ela esteja vazia.')).toBeTruthy();
  expect(screen.queryByText('Nenhum item neste período.')).toBeNull();
});
test('escrita incerta oferece recuperação sem novo identificador',async()=>{
  const {workspace,porta}=preparar();
  await render(<WorkspacePrimeiraFatia workspace={workspace} inicio={inicio} fim={fim} fuso={fuso}/>);
  await fireEvent.press(screen.getByText('Carregar agenda'));
  await screen.findByText('Ler');
  porta.executar.mockRejectedValueOnce(Error('rede'));
  await fireEvent.press(screen.getByText('Concluir'));
  await fireEvent.press(await screen.findByText('Recuperar operação pendente'));
  await screen.findByText('Alteração confirmada pelo servidor.');
  expect(porta.executar.mock.calls[1]).toEqual(porta.executar.mock.calls[0]);
});
