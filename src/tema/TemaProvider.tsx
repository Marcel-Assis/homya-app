/* Tema e paleta do app: Automático, Claro ou Escuro, a cor da casa da Homya Seda (Verde, Azul, Âmbar ou Ametista, Gus 04/12/2026) e as cores
   para daltonismo. Ficam só neste aparelho, como no PWA. A cor de destaque do Suave não se escolhe mais: segue a cor da casa (paletaDaCor),
   para as telas que ainda não passaram para a Seda.
   As cores entram na raiz como variáveis (vars do NativeWind) e também saem em useTema().cores, para o que pede cor
   em JavaScript (ícones, barra de status, navegação). */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, useColorScheme, View } from 'react-native';
import { vars } from 'nativewind';

import { ler, gravar } from '@/lib/guardado';
import { coresSeda, corDaPaleta, CORES_DA_CASA, COR_DA_CASA_PADRAO, ESTILO_PADRAO, ESTILOS, FUNDO_SEDA_PADRAO, FUNDOS_SEDA, paletaDaCor, VERSAO_DO_FUNDO, type CorDaCasa, type EstiloVisual, type FundoSeda } from './seda';
import { coresDe, CORES, DALTONISMO, PALETA_PADRAO, type Cores, type Daltonismo, type Modo, type Paleta } from './tokens';

export type PrefModo = 'auto' | Modo;
type Tema = {
  cores: Cores;
  modo: Modo;
  prefModo: PrefModo;
  paleta: Paleta;
  cvd: Daltonismo;
  setCvd: (d: Daltonismo) => void;
  setPrefModo: (m: PrefModo) => void;
  setPaleta: (p: Paleta) => void;
  /* a cor da casa (Seda), escolhida em Aparência */
  corDaCasa: CorDaCasa;
  setCorDaCasa: (c: CorDaCasa) => void;
  /* o desenho do fundo (Vidro ou Luz, Gus 13/12/2026), escolhido em Aparência */
  fundo: FundoSeda;
  setFundo: (f: FundoSeda) => void;
  /* o estilo da tela, Seda ou Caderno (Gus 25/12/2026, DEC-M-243), escolhido em Aparência */
  estiloVisual: EstiloVisual;
  setEstilo: (e: EstiloVisual) => void;
  /* as variáveis de cor, para o que abre fora da raiz (a Janela, que é um Modal) */
  estilo: ReturnType<typeof vars>;
};

const Ctx = createContext<Tema | null>(null);
const CHAVE = 'homya-aparencia';

export function TemaProvider({ children }: { children: ReactNode }) {
  const sistema = useColorScheme();
  const [prefModo, setPrefModo] = useState<PrefModo>('auto');
  const [corDaCasa, setCorDaCasa] = useState<CorDaCasa>(COR_DA_CASA_PADRAO);
  const paleta: Paleta = paletaDaCor(corDaCasa);
  const [fundo, setFundo] = useState<FundoSeda>(FUNDO_SEDA_PADRAO);
  const [cvd, setCvd] = useState<Daltonismo>('off');
  const [estilo, setEstilo] = useState<EstiloVisual>(ESTILO_PADRAO);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    ler(CHAVE, { modo: 'auto' as PrefModo, paleta: PALETA_PADRAO as Paleta, cor: undefined as CorDaCasa | undefined, fundo: FUNDO_SEDA_PADRAO as FundoSeda, fundoV: 0, cvd: 'off' as Daltonismo, estilo: ESTILO_PADRAO as EstiloVisual }).then(p => {
      setPrefModo(p.modo);
      setEstilo(ESTILOS.some(x => x.id === p.estilo) ? p.estilo : ESTILO_PADRAO);
      setCvd(DALTONISMO.some(x => x.id === p.cvd) ? p.cvd : 'off');
      /* quem já tinha escolhido uma cor de destaque no Suave começa na cor da casa mais perto dela */
      setCorDaCasa(CORES_DA_CASA.some(x => x.id === p.cor) ? (p.cor as CorDaCasa) : corDaPaleta(p.paleta));
      /* Curva e Dobra saíram, e quem estava na Luz antes do Vidro passa a ele uma vez (DEC-M-176) */
      setFundo((p.fundoV ?? 0) >= VERSAO_DO_FUNDO && FUNDOS_SEDA.some(x => x.id === p.fundo) ? p.fundo : FUNDO_SEDA_PADRAO);
      setPronto(true);
    });
  }, []);
  useEffect(() => {
    if (pronto) gravar(CHAVE, { modo: prefModo, paleta, cor: corDaCasa, fundo, fundoV: VERSAO_DO_FUNDO, cvd, estilo });
  }, [pronto, prefModo, paleta, corDaCasa, fundo, cvd, estilo]);

  const modo: Modo = prefModo === 'auto' ? (sistema === 'dark' ? 'escuro' : 'claro') : prefModo;
  /* um tema só (Gus 01/11): a cor de destaque segue a cor da casa; o daltonismo segue desligado */
  const cores = useMemo(() => noEstilo(coresDe(modo, paleta, 'off'), modo, estilo), [modo, paleta, estilo]);
  const estiloCss = useMemo(() => estiloDe(cores), [cores]);
  /* na web (homya.app instalado na tela inicial), a barra de status do celular segue o tema do app, não o do sistema:
     com o Escuro escolhido e o celular no claro, ela ficava branca sobre o app escuro (Gus, 01/11) */
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') corDaBarraDoSistema(cores.background, modo);
  }, [cores.background, modo]);
  const valor = useMemo(
    () => ({
      cores, modo, prefModo, paleta, cvd: 'off' as Daltonismo, setCvd, setPrefModo,
      setPaleta: (p: Paleta) => setCorDaCasa(corDaPaleta(p)), corDaCasa, setCorDaCasa, fundo, setFundo, estilo: estiloCss, estiloVisual: estilo, setEstilo,
    }),
    [cores, modo, prefModo, paleta, corDaCasa, fundo, estiloCss, estilo],
  );

  return (
    <Ctx.Provider value={valor}>
      <View style={[{ flex: 1, backgroundColor: cores.background }, estiloCss]}>{children}</View>
    </Ctx.Provider>
  );
}

/* um theme-color só, com a cor do fundo do tema à vista (o index.html traz um por esquema, para o primeiro instante).
   O iPhone mais novo ignora o theme-color e tira a cor da barra do fundo da própria página (html e body), que ficava
   branco: por isso só as janelas, que cobrem a tela com o fundo delas, escureciam a barra (Gus, 01/11). Os dois levam
   a cor do tema, e o color-scheme diz se o texto da barra vai claro ou escuro */
export function corDaBarraDoSistema(cor: string, modo: Modo) {
  for (const el of [document.documentElement, document.body]) {
    el.style.backgroundColor = cor;
    el.style.colorScheme = modo === 'escuro' ? 'dark' : 'light';
  }
  const metas = Array.from(document.querySelectorAll('meta[name="theme-color"]'));
  const [meta, ...resto] = metas.length ? metas : [document.head.appendChild(document.createElement('meta'))];
  meta.setAttribute('name', 'theme-color');
  meta.removeAttribute('media');
  meta.setAttribute('content', cor);
  resto.forEach(m => m.remove());
}

/* no Caderno, as telas que ainda estão no Suave ganham o papel e a tinta do Caderno no fundo, no texto e no destaque, para não destoar */
function noEstilo(c: Cores, modo: Modo, estilo: EstiloVisual): Cores {
  if (estilo !== 'caderno') return c;
  const k = coresSeda(modo, COR_DA_CASA_PADRAO, 'caderno');
  return {
    ...c, background: k.fundo, foreground: k.texto, 'card-foreground': k.texto, 'muted-foreground': k['texto-suave'],
    card: modo === 'escuro' ? '#1A1915' : '#FBFAF6', capa: k.fundo, 'capa-texto': k.texto, vidro: `${k.fundo}F2`,
    'luz-1': k.fundo, 'luz-2': k.fundo, 'luz-3': k.fundo, destaque: k.marca, ring: k.marca, nome: k.marca,
  };
}

/* as variáveis de cor de um tema (o Homya Plus usa o escuro dentro de qualquer tema, com a paleta da pessoa) */
export const estiloDe = (cores: Cores) => vars(Object.fromEntries(CORES.map(c => [`--${c}`, cores[c]])));

/* um pedaço sempre no escuro: as peças lá dentro (ícones, botões, gráficos) leem as cores escuras */
export function TemaEscuro({ children }: { children: ReactNode }) {
  const t = useTema();
  const cores = useMemo(() => coresDe('escuro', t.paleta, t.cvd), [t.paleta, t.cvd]);
  const valor = useMemo(() => ({ ...t, cores, modo: 'escuro' as Modo, estilo: estiloDe(cores) }), [t, cores]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

/* o tema, ou null fora do TemaProvider (o FundoLuz também aparece em testes e prévias sem ele) */
export function useTemaOpcional() {
  return useContext(Ctx);
}

export function useTema() {
  const t = useContext(Ctx);
  if (!t) throw new Error('useTema fora do TemaProvider');
  return t;
}

/* as cores da identidade Homya Seda (src/tema/seda.ts) no tema da pessoa, com a cor da casa que ela escolheu em Aparência */
export function useSeda(outra?: CorDaCasa) {
  const { modo, corDaCasa, estiloVisual } = useTema();
  const cor = outra ?? corDaCasa;
  /* a prévia de uma cor da casa (outra) mostra sempre a Seda, que é de onde a cor vem */
  const estilo: EstiloVisual = outra ? 'seda' : estiloVisual;
  const cores = useMemo(() => coresSeda(modo, cor, estilo), [modo, cor, estilo]);
  return { cores, modo, cor, caderno: estilo === 'caderno' };
}
