/* A bolinha nas abas do menu: guarda no aparelho a última visita a cada aba (por casa) e lê a última abertura do sino.
   As contas moram em regras/bolinhas.ts. */
import { useEffect, useMemo, useState } from 'react';

import { gravar, ler } from '@/lib/guardado';
import { hojeStr } from '@/lib/datas';
import { useCtxCasa } from './casa';
import { useDados } from './dados';
import { abasComNovidade, type Aba } from './regras/bolinhas';
import { naCasa } from './regras/casa';
import { placarNaTela } from './regras/pontos';

const ABAS: Aba[] = ['index', 'eu', 'casa', 'financas'];
/* Compras e as outras telas de dentro marcam a aba da seção */
const DENTRO: Record<string, Aba> = { compras: 'casa', mercado: 'casa', historico: 'casa', analises: 'financas', carro: 'financas' };

export function useBolinhas(atual: string | undefined) {
  const { dados, eu, casaId } = useDados();
  const ctx = useCtxCasa();
  const [visitas, setVisitas] = useState<Partial<Record<Aba, number>>>({});
  const [sino, setSino] = useState(0);
  const aba = atual ? ((ABAS as string[]).includes(atual) ? (atual as Aba) : DENTRO[atual]) : undefined;
  /* ao entrar numa aba: marca a visita e relê o sino */
  useEffect(() => {
    if (!casaId) return;
    let vivo = true;
    const k = `homya-abas-${casaId}`;
    Promise.all([ler<Partial<Record<Aba, number>>>(k, {}), ler<string>('homya-sino-visto', '')]).then(([v, s]) => {
      if (!vivo) return;
      const nova = aba ? { ...v, [aba]: Date.now() } : v;
      if (aba) gravar(k, nova);
      setVisitas(nova);
      setSino(s ? new Date(s).getTime() : 0);
    });
    return () => {
      vivo = false;
    };
  }, [casaId, aba]);

  const jogo = placarNaTela(!(dados.perfil.ocultos || []).includes('game'));
  return useMemo(() => {
    if (!ctx || !eu) return new Set<Aba>();
    const hoje = hojeStr();
    const eventos = naCasa(ctx, { compras: dados.compras, pagamentos: dados.pagamentos, contas: dados.contas, recados: dados.recados }, jogo);
    const temParaHoje = dados.tarefas.some(
      t => t.status === 'open' && !!t.due_date && t.due_date <= hoje && (!t.assigned_to || t.assigned_to === eu) && (!t.private || t.created_by === eu || t.assigned_to === eu),
    );
    const inicio = new Date();
    inicio.setHours(0, 0, 0, 0);
    const s = abasComNovidade({ eventos, eu, visitas, sino, inicioDoDia: inicio.getTime(), temParaHoje });
    /* a aba aberta nunca tem bolinha */
    if (aba) s.delete(aba);
    return s;
  }, [ctx, eu, dados, jogo, visitas, sino, aba]);
}
