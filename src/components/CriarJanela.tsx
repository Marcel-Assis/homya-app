/* Criar (o + do menu, em qualquer tela): abre a janela Adicionar já no tipo da aba, com Tarefa · Gasto · Conta · Compra no alto e os
   outros tipos embaixo (Gus 21/12/2026, DEC-M-217). Desde 31/12/2026 (Marcel, DEC-M-257) é uma tela inteira, e trocar de tipo muda
   só os campos: nenhuma janela nova abre por cima. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { AdicionarRapido } from '@/components/AdicionarRapido';
import { JanelasDoCriar, useIrPara, useMostrar } from '@/components/Criar';
import { Janela } from '@/components/ui';
import { TIPOS_RAPIDOS, tipoDaAba, type TipoRapido } from '@/dados/regras/adicionar';
import { GRUPOS_CRIAR, type Destino, type SecaoCriar } from '@/dados/regras/busca';
import { gravar, ler } from '@/lib/guardado';

/* abrir(secao?, tipo?): a janela abre no tipo pedido ou, sem ele, no da aba (tipoDaAba); criar(id): abre direto uma opção (o vazio de
   Tarefas pede a tarefa, os Primeiros passos pedem o que cada um precisa) */
type Abrir = { abrir: (secao?: SecaoCriar, tipo?: TipoRapido) => void; criar: (id: string) => void };
const Ctx = createContext<Abrir>({ abrir: () => {}, criar: () => {} });
export const useAbrirCriar = () => useContext(Ctx).abrir;
export const useCriarDireto = () => useContext(Ctx).criar;

/* a janela do + (DEC-M-257): a mesma de tela inteira das outras, com os tipos que esta pessoa vê no alto e, embaixo, os outros na
   ordem do uso deste aparelho */
const USOS = 'homya-criar-usos';
function JanelaCriar({ aoIr, tipo, aoFechar }: { aoIr: (d: Destino) => void; tipo: TipoRapido; aoFechar: () => void }) {
  const mostrar = useMostrar();
  const [usos, setUsos] = useState<Record<string, number>>({});
  useEffect(() => {
    void ler<Record<string, number>>(USOS, {}).then(setUsos);
  }, []);
  const todas = GRUPOS_CRIAR.flatMap(g => g.opcoes).filter(mostrar);
  const tipos = TIPOS_RAPIDOS.filter(t => todas.some(o => o.id === t));
  const outros = todas.filter(o => !(TIPOS_RAPIDOS as string[]).includes(o.id)).sort((a, b) => (usos[b.id] ?? 0) - (usos[a.id] ?? 0));
  const abrir = (d: Destino) => {
    const o = GRUPOS_CRIAR.flatMap(g => g.opcoes).find(x => x.ir === d);
    if (o) void gravar(USOS, { ...usos, [o.id]: (usos[o.id] ?? 0) + 1 });
    aoIr(d);
  };
  return <AdicionarRapido inicial={tipos.includes(tipo) ? tipo : 'tarefa'} tipos={tipos} outros={outros} aoIr={abrir} aoFechar={aoFechar} />;
}

export function CriarProvider({ children }: { children: ReactNode }) {
  const [aberta, setAberta] = useState(false);
  const [tipo, setTipo] = useState<TipoRapido>('tarefa');
  const fechar = useCallback(() => setAberta(false), []);
  const { ir, janela, fechar: fecharJanela } = useIrPara(fechar);
  const abrir = useCallback((x?: SecaoCriar, pedido?: TipoRapido) => {
    setTipo(pedido ?? tipoDaAba(x));
    setAberta(true);
  }, []);
  const criar = useCallback(
    (id: string) => {
      /* a tarefa, o gasto, a conta e a compra abrem sempre a mesma janela, venha o toque de onde vier */
      if ((TIPOS_RAPIDOS as string[]).includes(id)) return abrir(undefined, id as TipoRapido);
      const o = GRUPOS_CRIAR.flatMap(g => g.opcoes).find(x => x.id === id);
      if (o) ir(o.ir);
    },
    [ir, abrir],
  );
  const valor = useMemo(() => ({ abrir, criar }), [abrir, criar]);
  return (
    <Ctx.Provider value={valor}>
      {children}
      <Janela aberta={aberta} titulo="Adicionar" aoFechar={fechar}>
        {aberta ? <JanelaCriar aoIr={ir} tipo={tipo} aoFechar={fechar} /> : null}
      </Janela>
      <JanelasDoCriar janela={janela} aoFechar={fecharJanela} />
    </Ctx.Provider>
  );
}
