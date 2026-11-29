import { useCallback } from 'react';
import { useIsFocused, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSessao } from '@/dados/sessao';
import { HospedeiroLab } from '@/homya2/lab/HospedeiroLab';
import { verificarSessaoLab } from '@/homya2/lab/portaSupabase';

/** A rota não concede acesso. Mesmo a URL direta precisa passar pelo Auth remoto. */
export default function Lab() {
  const { sessao, casa, carregando } = useSessao();
  const router = useRouter();
  const focado = useIsFocused();
  const consultar = useCallback(() => verificarSessaoLab(sessao), [sessao]);
  const voltar = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/eu/ajustes');
  }, [router]);
  if (!focado || carregando || !sessao || !casa) return null;
  return <SafeAreaView style={{ flex: 1 }}>
    <HospedeiroLab key={casa.id} conta={sessao.user.id} consultar={consultar} aoVoltar={voltar} />
  </SafeAreaView>;
}
