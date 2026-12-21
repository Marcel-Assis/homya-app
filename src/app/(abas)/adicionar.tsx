/* homya:///adicionar?tipo=tarefa|gasto|compra: o endereço dos botões de adicionar dos widgets (o + do Hoje, os três do Hoje grande e
   o widget Adicionar; Gus 21/12/2026, DEC-M-214). Não é uma página: leva ao Hoje e abre a janela Adicionar (a janela rápida do +,
   DEC-M-205) já no tipo, com o teclado aberto. Sem tipo ou com um tipo desconhecido, abre em Tarefa. */
import { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useAbrirCriar } from '@/components/CriarJanela';
import { tipoDoEndereco } from '@/dados/regras/adicionar';

export default function Adicionar() {
  const { tipo } = useLocalSearchParams<{ tipo?: string }>();
  const abrir = useAbrirCriar();
  const router = useRouter();
  useEffect(() => {
    router.replace('/');
    /* depois da troca de tela: a janela abre por cima do Hoje, e não da tela que está saindo */
    const t = setTimeout(() => abrir(undefined, tipoDoEndereco(tipo)), 250);
    return () => clearTimeout(t);
  }, [tipo]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
