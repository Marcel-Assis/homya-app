/* na web não há AdMob (admob.ts é o do celular) */
export const comecarAdmob = () => Promise.resolve(null);
export const blocoDoTopo = (): string | null => null;
export function useVideoPremiado(_ativo: boolean): { assistir: () => Promise<'ganhou' | 'saiu' | 'sem-video'> } {
  return { assistir: async () => 'sem-video' };
}
