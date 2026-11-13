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
const SEM_ANUNCIO = [/^voce$/, /^eu\/(ajustes|perfil|plus|aparencia|personalizar|novidades|mensagens|ajuda|casas)/, /^hoje\/editar$/, /^mercado$/];
export function lugarDaRota(nome: string): LugarDoAnuncio | null {
  if (SEM_ANUNCIO.some(r => r.test(nome))) return null;
  if (nome === 'index') return 'hoje';
  if (/^(compras|historico|nota\/)/.test(nome)) return 'compras';
  if (/^(dinheiro|conta\/|analises|plano|carro)/.test(nome)) return 'dinheiro';
  if (/^(casa|comodo\/|tarefas|notas)/.test(nome)) return 'casa';
  return 'metas'; // metas, hábitos, projetos e o Eu
}

/* o teste do admin (Gus, 01/11: "deixa uma opção pra mim, que sou adm, pra deixar ativo ou desativado a opção de ver anúncios pra
   eu testar nas builds"): a chave em Seu perfil, só nesta conta e só neste aparelho; ligada, o anúncio aparece sem olhar plano,
   chave do painel nem os 7 dias. O app novo usa outro banco, ainda sem ninguém em app_admins, então vai pelo e-mail da conta. */
export const ADMINS_DE_TESTE = ['marcel.hrzn@gmail.com'];
export const ehAdminDeTeste = (email: string | null | undefined) => !!email && ADMINS_DE_TESTE.includes(email.trim().toLowerCase());

/* os IDs dos blocos do AdMob (não são segredo: vão dentro do app). Só iOS por enquanto; no Android, nada até a Play aprovar */
export const BLOCO_DO_TOPO: Partial<Record<'ios' | 'android', string>> = { ios: 'ca-app-pub-8439643460318091/2533747616' };
/* o vídeo premiado (recompensa 1 "surpresa"): entra no app junto com as funções do banco que dão a borda (SDK_DO_PREMIO) */
export const BLOCO_PREMIADO: Partial<Record<'ios' | 'android', string>> = { ios: 'ca-app-pub-8439643460318091/7722942227' };
