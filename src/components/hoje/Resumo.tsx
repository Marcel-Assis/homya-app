/* O resumo da semana (domingo e segunda) e do mês (dia 1 ao 3), montado por regra fixa, sem IA (P2 da avaliação crítica, 12/12/2026):
   a linha da Mya no Hoje, que abre o Resumo só (DEC-M-190, src/app/(abas)/resumo.tsx; as telas uma por vez saíram em 14/12/2026).
   Regras em src/dados/regras/resumo.ts. É análise: do Plus (DEC-M-064); no Grátis, a linha mostra a perda e leva ao Plus. */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRouter } from 'expo-router';

import { descansarLinhaDoHoje, PerguntaDaMya } from '@/components/seda/CartaoSugestaoIA';
import { useTravas } from '@/components/eu/Plus';
import { useDados } from '@/dados/dados';
import { useJogo, useRanking } from '@/dados/pontos';
import { nomeDaLiga } from '@/dados/regras/casa';
import {
  chaveDoResumo, ligaNoResumo, montarResumo, periodoDoResumo, resumoDeHoje,
  type LigaDoResumo, type Periodo, type Resumo, type TipoResumo,
} from '@/dados/regras/resumo';
import { gravar, ler } from '@/lib/guardado';
import { hojeStr } from '@/lib/datas';

const CHAVE_VISTOS = 'homya-resumos-vistos';

/* o resumo de hoje (ou o pedido, para a prévia), já montado; null quando não é dia de resumo ou não há nada para contar */
export function useResumo(tipoPedido?: TipoResumo): { resumo: Resumo; liga: LigaDoResumo; nome: string; sozinho: boolean } | null {
  const { dados, eu } = useDados();
  const { liga: ligaOn } = useJogo();
  const { D } = useRanking(ligaOn);
  const hoje = hojeStr();
  const tipo = tipoPedido ?? resumoDeHoje(hoje);
  return useMemo(() => {
    if (!tipo) return null;
    const p = periodoDoResumo(hoje, tipo);
    const resumo = montarResumo(dados, p, hoje);
    if (resumo.vazio) return null;
    const liga = ligaOn && D ? ligaNoResumo({ nome: nomeDaLiga(D.league), rows: D.rows, publica: D.public }) : null;
    const nome = dados.membros.find(m => m.user_id === eu)?.display_name || 'você';
    return { resumo, liga, nome, sozinho: dados.membros.length < 2 };
  }, [tipo, hoje, dados, eu, ligaOn, D]);
}

/* o resumo de um período qualquer, para a página do Resumo (DEC-M-190); null quando a casa não tem nada no período */
export function useResumoDo(p: Periodo): { resumo: Resumo; liga: LigaDoResumo; nome: string; sozinho: boolean } | null {
  const { dados, eu } = useDados();
  const { liga: ligaOn } = useJogo();
  const { D } = useRanking(ligaOn);
  const hoje = hojeStr();
  return useMemo(() => {
    const resumo = montarResumo(dados, p, hoje);
    if (resumo.vazio) return null;
    const liga = ligaOn && D ? ligaNoResumo({ nome: nomeDaLiga(D.league), rows: D.rows, publica: D.public }) : null;
    const nome = dados.membros.find(m => m.user_id === eu)?.display_name || 'você';
    return { resumo, liga, nome, sozinho: dados.membros.length < 2 };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- o período muda pelo início e pelo tipo, não pelo objeto
  }, [p.tipo, p.de, hoje, dados, eu, ligaOn, D]);
}

/* a linha no Hoje: "O resumo da semana está pronto. Quer ver?", na mesma peça das ideias da Mya (Gus 14/12/2026, print 2 da coerência:
   saiu o cartão grande com botão preto). Some depois de visto ou dispensado (por período, pessoa e casa, no aparelho). Devolve a linha
   (null quando não há resumo a mostrar, para o Hoje pôr a outra ideia da Mya no lugar). O toque abre o Resumo só no período que fechou
   (DEC-M-190, src/app/(abas)/resumo.tsx); as telas uma por vez saíram. */
export function useLinhaDoResumo(): { linha: ReactNode | null } {
  const r = useResumo();
  const { gratis } = useTravas();
  const router = useRouter();
  const { eu, casaId } = useDados();
  const [vistos, setVistos] = useState<string[] | null>(null);
  useEffect(() => {
    void ler<string[]>(CHAVE_VISTOS, []).then(v => setVistos(Array.isArray(v) ? v : []));
  }, []);
  if (!r || !vistos) return { linha: null };
  // por pessoa e casa: quem mora em duas casas (ou troca de conta no aparelho) vê o resumo de cada uma
  const k = `${eu ?? ''}-${casaId ?? ''}-${chaveDoResumo(r.resumo.periodo)}`;
  if (vistos.includes(k)) return { linha: null };
  const marcarVisto = () => {
    const novo = [...vistos.filter(x => x !== k), k].slice(-30);
    setVistos(novo);
    void gravar(CHAVE_VISTOS, novo);
    /* a ideia da Mya não entra no lugar do resumo no mesmo dia (Gus 21/12/2026: "depois de clicar, ela continua aparecendo") */
    descansarLinhaDoHoje(eu);
  };
  const qual = r.resumo.periodo.tipo === 'semana' ? 'da semana' : `de ${r.resumo.rotulo}`;
  /* no Grátis, a linha mostra o que a pessoa está perdendo, com os números da casa, e leva ao Plus */
  const texto = gratis ? previaDoGratis(r.resumo) : `O resumo ${qual} está pronto. Quer ver?`;
  return {
    linha: (
      <PerguntaDaMya
        texto={texto}
        rotulo={gratis ? 'Ver o que o Plus faz' : `Ver o resumo ${qual}`}
        rotuloFechar="Dispensar o resumo"
        aoTocar={() => (gratis ? router.push('/eu/plus') : (marcarVisto(), router.push({ pathname: '/resumo', params: { tipo: r.resumo.periodo.tipo, de: r.resumo.periodo.de, parte: 'hoje' } })))}
        aoFechar={marcarVisto}
      />
    ),
  };
}

/* no Grátis, o cartão mostra o que a pessoa está perdendo, com os números da casa (Gus 06/12/2026: todo convite do Plus mostra a perda) */
export function previaDoGratis(r: Resumo) {
  const partes = [r.quem.total ? `${r.quem.total} ${r.quem.total === 1 ? 'tarefa' : 'tarefas'}` : null, r.contas.total ? `${r.contas.total} ${r.contas.total === 1 ? 'conta' : 'contas'}` : null, r.mercado.idas ? `${r.mercado.idas} ${r.mercado.idas === 1 ? 'ida ao mercado' : 'idas ao mercado'}` : null].filter(Boolean);
  return `${partes.length ? `Vocês tiveram ${partes.join(', ')}. ` : ''}Quem fez o quê e as contas, no Homya Plus.`;
}
