/* A surpresa do dia (bordas) sem o vídeo premiado: os anúncios e o vídeo do AdMob saíram na limpeza do layout novo (Gus 04/12/2026).
   Fica só abrir a surpresa pelo uso (o banco segura os limites do dia, open_gift); o modo do prêmio é sempre nenhum, então Seu perfil
   e Editar casa não mostram mais "Ver um vídeo" nem a surpresa da casa por vídeo. */
import { useCallback } from 'react';

import { useDados } from './dados';
import { usePerfil } from './perfil';
import { MOLDURAS_DO_VIDEO, type ModoDoPremio, type SurpresaDaCasa } from './regras/premios';

type Erro = { erro: string };
export type Premio = {
  modo: ModoDoPremio;
  temVideo: boolean;
  videos: number;
  abriuHoje: boolean;
  verVideo: () => Promise<{ ok: true } | Erro>;
  abrir: () => Promise<{ k: number; rar: string } | Erro>;
  casa: SurpresaDaCasa;
  somarCasa: (tem: string[]) => Promise<{ saiu: string | null } | Erro>;
};

const SEM_VIDEO: Erro = { erro: 'O vídeo saiu do Homya.' };

export function usePremio(): Premio {
  const { mudar } = useDados();
  const { ctx, abrirSurpresa } = usePerfil();
  const abrir = useCallback(async (): Promise<{ k: number; rar: string } | Erro> => {
    const r = await abrirSurpresa();
    if ('k' in r) mudar(d => ({ ...d, perfil: { ...d.perfil, presente: d.perfil.presente ? { ...d.perfil.presente, videos: 0 } : d.perfil.presente } }));
    return r;
  }, [abrirSurpresa, mudar]);
  return {
    modo: null,
    temVideo: false,
    videos: 0,
    abriuHoje: !!ctx?.presente?.today,
    verVideo: async () => SEM_VIDEO,
    abrir,
    casa: { feitos: 0, euHoje: false, restam: MOLDURAS_DO_VIDEO.length },
    somarCasa: async () => SEM_VIDEO,
  };
}
