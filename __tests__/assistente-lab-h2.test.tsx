import { podeMontarLabH2,LabPrimeiraFatia } from '@/components/assistente/LabPrimeiraFatia';
import { criarAuthH2 } from '@/dados/homya2/authH2';
import { render,screen } from '@testing-library/react-native';
jest.mock('@/dados/homya2/authH2',()=>({criarAuthH2:jest.fn()}));
jest.mock('@/components/ui',()=>{
  const {Text}=require('react-native');
  return {Texto:Text,Botao:()=>null,Campo:()=>null};
});
test('Lab exige ativação explícita e origem privada exata',()=>{
  expect(podeMontarLabH2(false,'h2','https://lab.homya.app')).toBe(false);
  expect(podeMontarLabH2(true,'h2','https://homya.app')).toBe(false);
  expect(podeMontarLabH2(true,'h2','https://lab.homya.app.example.org')).toBe(false);
  expect(podeMontarLabH2(true,'h2','https://lab.homya.app')).toBe(true);
  expect(podeMontarLabH2(true,'local','http://127.0.0.1:3000')).toBe(true);
  expect(podeMontarLabH2(true,'local','https://lab.homya.app')).toBe(false);
  expect(podeMontarLabH2(true,'local','http://127.0.0.1.example.org:3000')).toBe(false);
});
test('hospedeiro desabilitado não cria cliente Auth',async()=>{
  await render(<LabPrimeiraFatia habilitado={false} config={{ambiente:'h2',origem:'https://tfqhesvkpmleiligoekr.supabase.co',chavePublicavel:'sb_publishable_fixture'}} inicio="2026-12-01" fim="2026-12-31" fuso="UTC"/>);
  expect(screen.getByText('Homya Lab indisponível.')).toBeTruthy();
  expect(criarAuthH2).not.toHaveBeenCalled();
});
