/* Lê o build mínimo (app_config.versao_minima) e diz se este aparelho precisa atualizar. Lê antes do login (anon lê app_config),
   ao abrir e a cada volta para a frente. Guarda a última resposta no aparelho: sem internet, vale a última que chegou.
   Na web não faz nada. A regra está em regras/atualizar.ts. */
import { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as Application from 'expo-application';

import { gravar, ler } from '@/lib/guardado';
import { supabase } from './supabase';
import { lerVersaoMinima, numeroDoBuild, precisaAtualizar, type VersaoMinima } from './regras/atualizar';

const CHAVE = 'homya.versaoMinima';
const NATIVO = Platform.OS === 'android' || Platform.OS === 'ios';

/* o número do build deste aparelho (null na web) */
export const buildDoApp = () => (NATIVO ? numeroDoBuild(Application.nativeBuildVersion) : null);

async function buscar(): Promise<VersaoMinima | null> {
  const { data, error } = await supabase.from('app_config').select('value').eq('key', 'versao_minima').maybeSingle();
  if (error) return null; // sem resposta: fica a guardada
  return lerVersaoMinima(data?.value);
}

export function usePrecisaAtualizar(): boolean {
  const [minima, setMinima] = useState<VersaoMinima>({});
  useEffect(() => {
    if (!NATIVO) return;
    let vivo = true;
    let chegou = false; // a resposta do banco vale mais que a guardada, mesmo se chegar antes
    ler<unknown>(CHAVE, null).then((g) => vivo && !chegou && g && setMinima(lerVersaoMinima(g)));
    const atualizar = () =>
      buscar()
        .then((v) => {
          if (!vivo || !v) return;
          chegou = true;
          setMinima(v);
          gravar(CHAVE, v.android || v.ios ? v : null);
        })
        .catch(() => {});
    atualizar();
    const ouvinte = AppState.addEventListener('change', (e) => e === 'active' && atualizar());
    return () => {
      vivo = false;
      ouvinte.remove();
    };
  }, []);
  return precisaAtualizar(Platform.OS, buildDoApp(), minima);
}

/* "1.0.1 (23)" no rodapé de Você e da Ajuda: o número entre parênteses é o que o admin compara no painel */
export const versaoComBuild = (v: string) => {
  const b = buildDoApp();
  return b ? `${v} (${b})` : v;
};
