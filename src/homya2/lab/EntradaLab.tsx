import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { FlaskConical } from 'lucide-react-native';
import { Grupo, Linha } from '@/components/ui';
import { useSessao } from '@/dados/sessao';
import { podeAbrirLab, type EstadoLab } from '../core/acesso';
import { criarPortaoLab } from './portao';
import { verificarSessaoLab } from './portaSupabase';

/** Metadado local é apenas um filtro de custo, nunca concede acesso.
 * A entrada só aparece após consulta remota, enquanto a tela está em foco.
 */
export function EntradaLab() {
  const { sessao, carregando } = useSessao();
  const router = useRouter();
  const candidata = !carregando && sessao?.user.app_metadata?.homya_lab === true;
  const [registro, definirRegistro] = useState<{ sessao: typeof sessao; estado: EstadoLab } | null>(null);
  useFocusEffect(useCallback(() => {
    if (!candidata || !sessao) return;
    let vivo = true;
    const portao = criarPortaoLab(sessao.user.id, () => verificarSessaoLab(sessao), estado => {
      if (vivo) definirRegistro({ sessao, estado });
    });
    const assinatura = AppState.addEventListener('change', atual => {
      if (atual === 'active') portao.iniciar();
      else portao.suspender();
    });
    if (AppState.currentState === 'active') portao.iniciar();
    return () => {
      vivo = false;
      assinatura.remove();
      portao.suspender();
      definirRegistro(null);
    };
  }, [candidata, sessao]));
  if (!candidata || !sessao || registro?.sessao !== sessao || AppState.currentState !== 'active' ||
      !podeAbrirLab(registro.estado, sessao.user.id, Date.now())) return null;
  return <Grupo junto>
    <Linha titulo="Homya Lab" icone={FlaskConical} aoTocar={() => router.push('/lab')} />
  </Grupo>;
}
