/* na web não há AdMob (admob.ts é o do celular) */
export const comecarAdmob = () => Promise.resolve(null);
export const blocoDoTopo = (): string | null => null;
export type SemVideo = 'carregando' | 'sem-estoque' | 'erro';
export function useVideoPremiado(_ativo: boolean): { assistir: () => Promise<'ganhou' | 'saiu' | SemVideo> } {
  return { assistir: async () => 'erro' };
}
