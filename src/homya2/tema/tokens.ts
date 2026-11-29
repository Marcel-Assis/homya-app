/** Tokens semânticos independentes do tema legado. */
export type ModoLab = 'claro' | 'escuro';
export const espacoLab = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const raioLab = { cartao: 16, botao: 12 } as const;
export const temasLab = {
  claro: { fundo: '#F8FAF9', superficie: '#FFFFFF', texto: '#152520', suave: '#496259', borda: '#687E75', destaque: '#146655', sobreDestaque: '#FFFFFF' },
  escuro: { fundo: '#101917', superficie: '#192522', texto: '#F0F7F4', suave: '#B2C8BE', borda: '#849E91', destaque: '#87DCC3', sobreDestaque: '#10251E' },
} as const;
export type CoresLab = typeof temasLab[ModoLab];
