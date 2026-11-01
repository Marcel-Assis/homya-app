/* Anúncios no plano Grátis (Gus, 01/11), sem tela e sem rede. Onde o anúncio aparece e para quem. Regras:
   - só no Grátis, com a chave do admin (app_config.flags.anuncios), e só no celular (a web não tem AdMob);
   - nunca para dependente (pode ser criança: o AdMob pede o conteúdo "para todos" e sem personalização) nem nos 7 primeiros dias;
   - um por tela, no alto de toda seção e página, logo abaixo do título (Gus, 01/11: "em todas as seções e páginas", "no topo, sem
     estragar a usabilidade nem o layout"), numa linha de altura fixa; nunca em janela, no Criar, nos ajustes do Seu perfil, na página
     do Plus nem no Mercado com o carrinho aberto (toques rápidos na loja);
   - nativo (parece uma linha do app, com o selo "Anúncio"); sem tela cheia e sem faixa fixa;
   - em troca de vídeo (opcional, a pessoa escolhe): ver uma análise do Plus por 24 h. Nunca pontos (estragaria as ligas). */
export type LugarDoAnuncio = 'hoje' | 'compras' | 'casa' | 'dinheiro' | 'metas';
export const DIAS_SEM_ANUNCIO = 7;
export const HORAS_DO_VIDEO = 24;

export function mostraAnuncio(o: { plano: 'free' | 'plus'; flag: boolean; web: boolean; dependente: boolean; diasDeUso: number }) {
  return o.flag && o.plano === 'free' && !o.web && !o.dependente && o.diasDeUso >= DIAS_SEM_ANUNCIO;
}
/* palavras que o AdMob recebe para escolher um anúncio que combina com a tela (nunca o conteúdo da pessoa) */
export const PALAVRAS_DO_LUGAR: Record<LugarDoAnuncio, string[]> = {
  hoje: ['casa', 'organização', 'delivery'],
  compras: ['supermercado', 'mercado', 'delivery'],
  casa: ['casa', 'limpeza', 'decoração'],
  dinheiro: ['finanças', 'banco', 'cartão'],
  metas: ['saúde', 'bem-estar', 'cursos'],
};

/* as rotas sem anúncio (a página é de ajuste, de compra ou de uso rápido) e o assunto de cada rota, pelo nome da rota da Tela */
const SEM_ANUNCIO = [/^voce$/, /^eu\/(ajustes|perfil|plus|aparencia|novidades|mensagens|ajuda|casas)/, /^hoje\/editar$/, /^mercado$/];
export function lugarDaRota(nome: string): LugarDoAnuncio | null {
  if (SEM_ANUNCIO.some(r => r.test(nome))) return null;
  if (nome === 'index') return 'hoje';
  if (/^(compras|historico|nota\/)/.test(nome)) return 'compras';
  if (/^(dinheiro|conta\/|analises|plano|carro)/.test(nome)) return 'dinheiro';
  if (/^(casa|comodo\/|tarefas|notas)/.test(nome)) return 'casa';
  return 'metas'; // metas, hábitos, projetos e o Eu
}
