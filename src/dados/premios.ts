/* O vídeo premiado (Gus, 01/11): as regras moram em regras/premios.ts. Aqui, se o prêmio abre para esta pessoa e os dois toques
   (mais uma surpresa no Seu perfil, a parte de hoje na surpresa da casa). Fica desligado até o bloco Premiado do AdMob e as
   funções do banco que dão a borda (com o limite de um por dia) entrarem; o exemplo (homya-anuncio-exemplo) existe para os prints. */
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { useAnuncios } from './anuncios';

/* liga quando o bloco Premiado do AdMob e as funções do banco que dão a borda entrarem */
export const SDK_DO_PREMIO = false;
import { useDados } from './dados';
import { usePerfil } from './perfil';
import { ehDependente } from './regras/casa';
import { GIFT_BORDERS } from './regras/perfil';
import { modoDoPremio, MOLDURAS_DO_VIDEO, VIDEOS_DA_CASA, VIDEOS_DA_SURPRESA, type ModoDoPremio, type SurpresaDaCasa } from './regras/premios';

export type Premio = {
  modo: ModoDoPremio;
  /* Seu perfil, no Grátis: os vídeos de hoje na barra da surpresa, ver mais um e abrir quando enche */
  videos: number;
  abriuHoje: boolean;
  verVideo: () => Promise<{ ok: true } | { erro: string }>;
  abrir: () => Promise<{ k: number; rar: string } | { erro: string }>;
  casa: SurpresaDaCasa;
  /* devolve a borda da casa que saiu, quando a rodada fechou */
  somarCasa: (tem: string[]) => Promise<{ saiu: string | null } | { erro: string }>;
};

export function usePremio(): Premio {
  const { dados, eu } = useDados();
  const { plano, ctx } = usePerfil();
  const { exemplo } = useAnuncios();
  const [videos, setVideos] = useState(0);
  const [abriuHoje, setAbriuHoje] = useState(false);
  const [casa, setCasa] = useState<{ feitos: number; euHoje: boolean }>({ feitos: 0, euHoje: false });
  /* o exemplo dos prints começa no meio da barra */
  useEffect(() => {
    if (!exemplo) return;
    setVideos(1);
    setCasa({ feitos: 2, euHoje: false });
  }, [exemplo]);
  const flag = (dados.perfil.flags as Record<string, unknown> | null | undefined)?.anuncios === true;
  const modo =
    exemplo || SDK_DO_PREMIO
      ? modoDoPremio({
          plano: plano === 'plus' ? 'plus' : 'free',
          flag: exemplo || flag,
          web: !exemplo && Platform.OS === 'web',
          dependente: ehDependente(dados.membros.find(m => m.user_id === eu)),
        })
      : null;

  const verVideo = useCallback(async (): Promise<{ ok: true } | { erro: string }> => {
    if (!exemplo) return { erro: 'O vídeo premiado ainda não está no app.' };
    setVideos(v => Math.min(VIDEOS_DA_SURPRESA, v + 1));
    return { ok: true };
  }, [exemplo]);
  const abrir = useCallback(async () => {
    if (!exemplo) return { erro: 'O vídeo premiado ainda não está no app.' };
    const tem = ctx?.presente?.owned ?? [];
    const b = GIFT_BORDERS.find(g => !tem.includes(g[0]));
    if (!b) return { erro: 'Você já tem todas as bordas da surpresa.' };
    setAbriuHoje(true);
    return { k: b[0], rar: b[2] };
  }, [exemplo, ctx]);

  const somarCasa = useCallback(
    async (tem: string[]) => {
      if (!exemplo) return { erro: 'O vídeo premiado ainda não está no app.' };
      const feitos = casa.feitos + 1;
      const fecha = feitos >= VIDEOS_DA_CASA;
      setCasa({ feitos: fecha ? 0 : feitos, euHoje: true });
      return { saiu: fecha ? (MOLDURAS_DO_VIDEO.find(m => !tem.includes(m[0]))?.[0] ?? null) : null };
    },
    [exemplo, casa.feitos],
  );

  return { modo, videos, abriuHoje, verVideo, abrir, casa: { ...casa, restam: MOLDURAS_DO_VIDEO.length }, somarCasa };
}
