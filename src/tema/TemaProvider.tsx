/* Tema e paleta do app: Automático, Claro ou Escuro, e uma das 6 paletas. Ficam só neste aparelho, como no PWA.
   As cores entram na raiz como variáveis (vars do NativeWind) e também saem em useTema().cores, para o que pede cor
   em JavaScript (ícones, barra de status, navegação). */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme, View } from 'react-native';
import { vars } from 'nativewind';

import { ler, gravar } from '@/lib/guardado';
import { coresDe, CORES, PALETA_PADRAO, PALETAS, type Cores, type Modo, type Paleta } from './tokens';

export type PrefModo = 'auto' | Modo;
type Tema = {
  cores: Cores;
  modo: Modo;
  prefModo: PrefModo;
  paleta: Paleta;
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
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    ler(CHAVE, { modo: 'auto' as PrefModo, paleta: PALETA_PADRAO as Paleta }).then(p => {
      setPrefModo(p.modo);
      setPaleta(PALETAS.some(x => x.id === p.paleta) ? p.paleta : PALETA_PADRAO); // as paletas de antes (Aurora, Framboesa, Azul…) viram o Índigo
      setPronto(true);
    });
  }, []);
  useEffect(() => {
    if (pronto) gravar(CHAVE, { modo: prefModo, paleta });
  }, [pronto, prefModo, paleta]);

  const modo: Modo = prefModo === 'auto' ? (sistema === 'dark' ? 'escuro' : 'claro') : prefModo;
  const cores = useMemo(() => coresDe(modo, paleta), [modo, paleta]);
  const estilo = useMemo(() => estiloDe(cores), [cores]);
  const valor = useMemo(() => ({ cores, modo, prefModo, paleta, setPrefModo, setPaleta, estilo }), [cores, modo, prefModo, paleta, estilo]);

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
  const cores = useMemo(() => coresDe('escuro', t.paleta), [t.paleta]);
  const valor = useMemo(() => ({ ...t, cores, modo: 'escuro' as Modo, estilo: estiloDe(cores) }), [t, cores]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useTema() {
  const t = useContext(Ctx);
  if (!t) throw new Error('useTema fora do TemaProvider');
  return t;
}
