/* Seu perfil › Aparência › Sua Mya: montar a Mya com as partes que já saíram (docs/product/padroes/mya.md) */
import { SuaMya } from '@/components/eu/SuaMya';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Sua Mya" voltar={['Aparência', '/eu/aparencia']}>
      <SuaMya />
    </Tela>
  );
}
