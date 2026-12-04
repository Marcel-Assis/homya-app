/* Seu perfil › Ajustes › Pausar por uns dias: escolher volta para Ajustes */
import { useRouter } from 'expo-router';

import { PausarDias } from '@/components/eu/Ajustes';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  const router = useRouter();
  return (
    <Tela titulo="Pausar por uns dias" voltar={['Seu perfil', '/voce']}>
      <PausarDias aoFim={() => (router.canGoBack() ? router.back() : router.navigate('/voce'))} />
    </Tela>
  );
}
