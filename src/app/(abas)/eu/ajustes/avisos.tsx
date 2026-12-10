/* Seu perfil › Avisos (Homya Seda, redesenho etapa 2): a faixa quando os avisos não chegam aqui, a prévia de um aviso e o que avisar */
import { AvisosSeda } from '@/components/eu/AvisosSeda';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Avisos" voltar={['Seu perfil', '/voce']}>
      <AvisosSeda />
    </Tela>
  );
}
