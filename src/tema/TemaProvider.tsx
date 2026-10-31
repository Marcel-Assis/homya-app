/* Tema e paleta do app: Automático, Claro ou Escuro, as cores (Homya, Pôr do sol ou Noite calma), uma das paletas e as cores para daltonismo. Ficam só neste aparelho, como no PWA.
   As cores entram na raiz como variáveis (vars do NativeWind) e também saem em useTema().cores, para o que pede cor
   em JavaScript (ícones, barra de status, navegação). */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme, View } from 'react-native';
import { vars } from 'nativewind';

import { ler, gravar } from '@/lib/guardado';
import { coresDe, CORES, DALTONISMO, PALETA_PADRAO, PALETAS, TEMA_COR_PADRAO, TEMAS_COR, type Cores, type Daltonismo, type Modo, type Paleta, type TemaCor } from './tokens';

export type PrefModo = 'auto' | Modo;
type Tema = {
  cores: Cores;
  modo: Modo;
  prefModo: PrefModo;
  paleta: Paleta;
  cvd: Daltonismo;
  /* o tema de cor (Seu perfil › Aparência › Cores): as 4 cores do brilho e os degradês que saem delas */
  temaCor: TemaCor;
  setTemaCor: (t: TemaCor) => void;
  setCvd: (d: Daltonismo) => void;
  setPrefModo: (m: PrefModo) => void;
  setPaleta: (p: Paleta) => void;
  /* as variáveis de cor, para o que abre fora da raiz (a Janela, que é um Modal) */
  estilo: ReturnType<typeof vars>;
};

const Ctx = createContext<Tema | null>(null);
const CHAVE = 'homya-aparencia';

export function TemaProvider({ children }: { children: ReactNode }) {
  const sistema = useColorScheme();
  const [prefModo, setPrefModo] = useState<PrefModo>('auto');
  const [paleta, setPaleta] = useState<Paleta>(PALETA_PADRAO);
  const [cvd, setCvd] = useState<Daltonismo>('off');
  const [temaCor, setTemaCor] = useState<TemaCor>(TEMA_COR_PADRAO);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    ler(CHAVE, { modo: 'auto' as PrefModo, paleta: PALETA_PADRAO as Paleta, cvd: 'off' as Daltonismo, cor: TEMA_COR_PADRAO as TemaCor }).then(p => {
      setPrefModo(p.modo);
      setCvd(DALTONISMO.some(x => x.id === p.cvd) ? p.cvd : 'off');
      setPaleta(PALETAS.some(x => x.id === p.paleta) ? p.paleta : PALETA_PADRAO); // as paletas de antes (Aurora, Framboesa, Azul…) viram o Índigo
      setTemaCor(TEMAS_COR.some(x => x.id === p.cor) ? p.cor : TEMA_COR_PADRAO);
      setPronto(true);
    });
  }, []);
  useEffect(() => {
    if (pronto) gravar(CHAVE, { modo: prefModo, paleta, cvd, cor: temaCor });
  }, [pronto, prefModo, paleta, cvd, temaCor]);

  const modo: Modo = prefModo === 'auto' ? (sistema === 'dark' ? 'escuro' : 'claro') : prefModo;
  /* por enquanto só o tema principal (Gus 22/10): a paleta fica no Índigo e o daltonismo desligado, mesmo que o aparelho
     tenha guardado outra escolha. Para liberar de novo, use paleta e cvd aqui e volte o EscolherPaleta em Aparência.
     O tema de cor vale: ele troca o brilho e o destaque juntos, por cima da paleta. */
  const cores = useMemo(() => coresDe(modo, PALETA_PADRAO, 'off', temaCor), [modo, temaCor]);
  const estilo = useMemo(() => estiloDe(cores), [cores]);
  const valor = useMemo(
    () => ({ cores, modo, prefModo, paleta: PALETA_PADRAO, cvd: 'off' as Daltonismo, temaCor, setTemaCor, setCvd, setPrefModo, setPaleta, estilo }),
    [cores, modo, prefModo, temaCor, estilo],
  );

  return (
    <Ctx.Provider value={valor}>
      <View style={[{ flex: 1, backgroundColor: cores.background }, estilo]}>{children}</View>
    </Ctx.Provider>
  );
}

/* as variáveis de cor de um tema (o Homya Plus usa o escuro dentro de qualquer tema, com a paleta da pessoa) */
export const estiloDe = (cores: Cores) => vars(Object.fromEntries(CORES.map(c => [`--${c}`, cores[c]])));

/* um pedaço sempre no escuro: as peças lá dentro (ícones, botões, gráficos) leem as cores escuras */
export function TemaEscuro({ children }: { children: ReactNode }) {
  const t = useTema();
  const cores = useMemo(() => coresDe('escuro', t.paleta, t.cvd, t.temaCor), [t.paleta, t.cvd, t.temaCor]);
  const valor = useMemo(() => ({ ...t, cores, modo: 'escuro' as Modo, estilo: estiloDe(cores) }), [t, cores]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useTema() {
  const t = useContext(Ctx);
  if (!t) throw new Error('useTema fora do TemaProvider');
  return t;
}
