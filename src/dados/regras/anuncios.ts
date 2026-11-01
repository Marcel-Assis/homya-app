/* PROPOSTA (Gus, 01/11: anúncios no plano grátis), sem tela e sem rede. Onde o anúncio aparece e para quem. Regras:
   - só no Grátis, com a chave do admin (app_config.flags.anuncios), e só no celular (a web não tem AdMob);
   - nunca para dependente (pode ser criança: o AdMob pede o conteúdo "para todos" e sem personalização) nem nos 7 primeiros dias;
   - um por tela, no fim (zona 6 ou 7), nunca no Hoje, em janela, no Criar, no fluxo de marcar feito nem no Mercado com o carrinho aberto;
   - nativo (parece uma linha do app, com o selo "Anúncio"); sem tela cheia e sem faixa fixa;
   - em troca de vídeo (opcional, a pessoa escolhe): ver uma análise do Plus por 24 h. Nunca pontos (estragaria as ligas). */
export type LugarDoAnuncio = 'compras' | 'casa' | 'dinheiro' | 'metas';
export const LUGARES_DO_ANUNCIO: LugarDoAnuncio[] = ['compras', 'casa', 'dinheiro', 'metas'];
export const DIAS_SEM_ANUNCIO = 7;
export const HORAS_DO_VIDEO = 24;

export function mostraAnuncio(o: { lugar: LugarDoAnuncio; plano: 'free' | 'plus'; flag: boolean; web: boolean; dependente: boolean; diasDeUso: number }) {
  return o.flag && o.plano === 'free' && !o.web && !o.dependente && o.diasDeUso >= DIAS_SEM_ANUNCIO && LUGARES_DO_ANUNCIO.includes(o.lugar);
}
/* palavras que o AdMob recebe para escolher um anúncio que combina com a tela (nunca o conteúdo da pessoa) */
export const PALAVRAS_DO_LUGAR: Record<LugarDoAnuncio, string[]> = {
  compras: ['supermercado', 'mercado', 'delivery'],
  casa: ['casa', 'limpeza', 'decoração'],
  dinheiro: ['finanças', 'banco', 'cartão'],
  metas: ['saúde', 'bem-estar', 'cursos'],
};
