/* Instalar o Homya na tela inicial, pela web (Gus, 01/11): duas situações, um aviso só, no alto do Hoje.
   - Ícone antigo: quem pôs o site antigo (o PWA) na tela inicial do iPhone continua com o ícone e o nome velhos, porque o iPhone
     não troca o ícone de um app da web já instalado. O ícone novo abre em START_DO_ICONE (o start_url do public/manifest.json);
     o antigo abria em /index.html, sem a marca. No Android o Chrome troca o ícone sozinho (o mesmo id "/" no manifest), então lá
     não há aviso.
   - Instalar: quem abre homya.app no navegador do celular e ainda não instalou. No Android, o toque abre o "Instalar app" do
     Chrome quando ele deixa (beforeinstallprompt); no iPhone, e no Android sem ele, abre os passos.
   "Agora não" guarda a data neste aparelho (é do aparelho, não da conta) e o aviso volta depois de DIAS_SEM_AVISO. */

export const MARCA_DO_ICONE = 'icone';
export const START_DO_ICONE = `/?${MARCA_DO_ICONE}=novo`;
export const DIAS_SEM_AVISO = { instalar: 30, 'icone-antigo': 7 } as const;

export type Plataforma = 'iphone' | 'android' | 'outro';
export type CasoDeInstalar = 'icone-antigo' | 'instalar' | null;

/* o iPad com iPadOS se apresenta como Mac: tem toque, então é iPad */
export function plataformaDe(ua: string, pontosDeToque = 0): Plataforma {
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && pontosDeToque > 1)) return 'iphone';
  if (/Android/i.test(ua)) return 'android';
  return 'outro';
}

export function casoDeInstalar(p: {
  web: boolean;
  plataforma: Plataforma;
  /* aberto pela tela inicial (display-mode standalone ou navigator.standalone) */
  instalado: boolean;
  /* esta abertura veio do ícone novo (START_DO_ICONE) */
  iconeNovo: boolean;
  /* quando a pessoa tocou em "Agora não", em ms, por caso */
  dispensado: Partial<Record<'icone-antigo' | 'instalar', number>>;
  agora: number;
}): CasoDeInstalar {
  if (!p.web || p.plataforma === 'outro') return null;
  const caso: CasoDeInstalar = p.instalado ? (p.plataforma === 'iphone' && !p.iconeNovo ? 'icone-antigo' : null) : 'instalar';
  if (!caso) return null;
  const quando = p.dispensado[caso];
  if (quando && p.agora - quando < DIAS_SEM_AVISO[caso] * 864e5) return null;
  return caso;
}
