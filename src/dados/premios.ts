/* O vídeo premiado (Gus, 01/11): as regras moram em regras/premios.ts e no banco (v166: gift_video, open_gift, house_video,
   house_video_state). Aqui, se o prêmio abre para esta pessoa e os toques: ver um vídeo na surpresa do dia (Grátis e Plus), abrir
   a surpresa e somar a sua parte na surpresa da casa. O vídeo só vale assistido até o fim (o AdMob avisa); o banco conta e segura
   os limites do dia. O exemplo (homya-anuncio-exemplo) existe para os prints e não toca no banco. */
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { useVideoPremiado, type SemVideo } from './admob';
import { useAnuncios, useTesteDeAnuncios } from './anuncios';
import { useDados } from './dados';
import { novoId } from './fila';
import { usePerfil } from './perfil';
import { ehDependente } from './regras/casa';
import { GIFT_BORDERS } from './regras/perfil';
import { modoDoPremio, MOLDURAS_DO_VIDEO, VIDEOS_DA_CASA, VIDEOS_DA_SURPRESA, type ModoDoPremio, type SurpresaDaCasa } from './regras/premios';
import { supabase } from './supabase';

/* liga o vídeo premiado (precisa da v166 no banco do app novo) */
export const SDK_DO_PREMIO = true;

type Erro = { erro: string };
export type Premio = {
  modo: ModoDoPremio;
  /* dá para ver vídeo neste aparelho (no Plus da web, o botão não aparece) */
  temVideo: boolean;
  /* Seu perfil: os vídeos de hoje na barra da surpresa, ver mais um e abrir quando enche */
  videos: number;
  abriuHoje: boolean;
  verVideo: () => Promise<{ ok: true } | Erro>;
  abrir: () => Promise<{ k: number; rar: string } | Erro>;
  casa: SurpresaDaCasa;
  /* a sua parte de hoje na surpresa da casa; devolve a borda que saiu, quando a rodada fechou */
  somarCasa: (tem: string[]) => Promise<{ saiu: string | null } | Erro>;
};

const NAO_VALEU: Record<'saiu' | SemVideo, string> = {
  saiu: 'O vídeo só vale assistido até o fim.',
  carregando: 'O vídeo ainda está carregando. Tente de novo em alguns segundos.',
  'sem-estoque': 'Não há vídeo disponível agora. Tente de novo mais tarde.',
  erro: 'O vídeo não carregou. Confira a internet e tente de novo.',
};
const msg = (e: unknown) => {
  const m = String((e as { message?: string } | null)?.message || '');
  return /internet|fetch|network/i.test(m) || !m ? 'Precisa de internet para o vídeo valer.' : m;
};

export function usePremio(): Premio {
  const { dados, eu, mudar } = useDados();
  const { plano, ctx, abrirSurpresa } = usePerfil();
  const { exemplo } = useAnuncios();
  const T = useTesteDeAnuncios();
  const flag = (dados.perfil.flags as Record<string, unknown> | null | undefined)?.anuncios === true;
  const modo =
    exemplo || SDK_DO_PREMIO
      ? modoDoPremio({
          plano: plano === 'plus' ? 'plus' : 'free',
          flag: exemplo || flag || T.ligado,
          web: !exemplo && Platform.OS === 'web',
          dependente: ehDependente(dados.membros.find(m => m.user_id === eu)),
        })
      : null;
  const temVideo = exemplo || (modo !== null && Platform.OS !== 'web');
  const video = useVideoPremiado(!exemplo && temVideo);

  /* o exemplo dos prints: a barra começa no meio e nada vai ao banco */
  const [ex, setEx] = useState({ videos: 0, abriu: false, casa: { feitos: 0, euHoje: false } });
  useEffect(() => {
    if (exemplo) setEx({ videos: 1, abriu: false, casa: { feitos: 2, euHoje: false } });
  }, [exemplo]);

  /* a surpresa da casa, lida do banco quando o prêmio abre */
  const [casa, setCasa] = useState({ feitos: 0, euHoje: false });
  useEffect(() => {
    if (exemplo || !modo) return;
    let vivo = true;
    Promise.resolve(supabase.rpc('house_video_state')).then(
      r => vivo && !r.error && r.data && setCasa(r.data as { feitos: number; euHoje: boolean }),
      () => null,
    );
    return () => {
      vivo = false;
    };
  }, [exemplo, modo]);

  const p = ctx?.presente;
  const videos = exemplo ? ex.videos : (p?.videos ?? 0);
  const abriuHoje = exemplo ? ex.abriu : !!p?.today;

  const assistir = useCallback(async (): Promise<Erro | null> => {
    if (modo === 'plus' && !temVideo) return null;
    const r = await video.assistir();
    return r === 'ganhou' ? null : { erro: NAO_VALEU[r] };
  }, [modo, temVideo, video]);

  const verVideo = useCallback(async (): Promise<{ ok: true } | Erro> => {
    if (exemplo) return (setEx(e => ({ ...e, videos: Math.min(VIDEOS_DA_SURPRESA, e.videos + 1) })), { ok: true });
    const falhou = await assistir();
    if (falhou) return falhou;
    const r = await Promise.resolve(supabase.rpc('gift_video', { p_op: novoId() })).then(
      x => x,
      e => ({ data: null, error: e }),
    );
    if (r.error) return { erro: msg(r.error) };
    const n = (r.data as { videos?: number } | null)?.videos ?? videos + 1;
    mudar(d => ({ ...d, perfil: { ...d.perfil, presente: d.perfil.presente ? { ...d.perfil.presente, videos: n } : d.perfil.presente } }));
    return { ok: true };
  }, [exemplo, assistir, mudar, videos]);

  const abrir = useCallback(async (): Promise<{ k: number; rar: string } | Erro> => {
    if (exemplo) {
      const b = GIFT_BORDERS.find(g => !(ctx?.presente?.owned ?? []).includes(g[0]));
      if (!b) return { erro: 'Você já tem todas as bordas da surpresa.' };
      setEx(e => ({ ...e, abriu: true }));
      return { k: b[0], rar: b[2] };
    }
    const r = await abrirSurpresa();
    if ('k' in r) mudar(d => ({ ...d, perfil: { ...d.perfil, presente: d.perfil.presente ? { ...d.perfil.presente, videos: 0 } : d.perfil.presente } }));
    return r;
  }, [exemplo, ctx, abrirSurpresa, mudar]);

  const somarCasa = useCallback(
    async (tem: string[]): Promise<{ saiu: string | null } | Erro> => {
      if (exemplo) {
        const feitos = ex.casa.feitos + 1;
        const fecha = feitos >= VIDEOS_DA_CASA;
        setEx(e => ({ ...e, casa: { feitos: fecha ? 0 : feitos, euHoje: true } }));
        return { saiu: fecha ? (MOLDURAS_DO_VIDEO.find(m => !tem.includes(m[0]))?.[0] ?? null) : null };
      }
      /* no Plus, a parte de hoje entra sem vídeo */
      if (modo !== 'plus') {
        const falhou = await assistir();
        if (falhou) return falhou;
      }
      const r = await Promise.resolve(supabase.rpc('house_video', { p_op: novoId() })).then(
        x => x,
        e => ({ data: null, error: e }),
      );
      if (r.error) return { erro: msg(r.error) };
      const d = r.data as { feitos: number; euHoje: boolean; saiu?: string | null };
      setCasa({ feitos: d.feitos, euHoje: true });
      return { saiu: d.saiu ?? null };
    },
    [exemplo, ex.casa.feitos, modo, assistir],
  );

  return { modo, temVideo, videos, abriuHoje, verVideo, abrir, casa: { ...(exemplo ? ex.casa : casa), restam: MOLDURAS_DO_VIDEO.length }, somarCasa };
}
