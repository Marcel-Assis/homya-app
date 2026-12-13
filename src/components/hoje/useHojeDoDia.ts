/* O seu dia, montado uma vez só para o Hoje e para o widget Hoje da tela inicial do celular (os dois mostram o mesmo "Para hoje"):
   a lista (montarHoje, com o carro, os hábitos, os filmes, as refeições e as etapas de hoje), o resumo ("3 de 8 feitas") e o texto
   da capa. Segue o Editar Hoje (sem os hábitos ou sem as contas) e vira o dia sozinho à meia-noite. Só o que é seu. */
import { useEffect, useMemo, useState } from 'react';

import { useDados } from '@/dados/dados';
import { useFinancas } from '@/dados/perfil';
import { useCtxHabitos } from '@/dados/habitos';
import { permDe } from '@/dados/regras/acesso';
import { ehMinha, montarHoje, resumoDoDia, textoDoResumo } from '@/dados/regras/hoje';
import { carroNoHoje, contasPagasHoje, etapasFeitasHoje, etapasNoHoje, filmesNoHoje, habitosFeitosHoje, refeicoesFeitasHoje, refeicoesNoHoje } from '@/dados/regras/hoje-mais';
import { hojeStr } from '@/lib/datas';

export const minAgora = () => new Date().getHours() * 60 + new Date().getMinutes();
/* virada do dia com o app aberto (hojeDiaWatch do PWA): um relógio até a meia-noite redesenha o Hoje no dia novo; de hora em hora no
   máximo, porque o relógio do celular pode mudar (voltar ao app já relê tudo, em dados.tsx) */
export function useDia() {
  const [x, setX] = useState({ dia: hojeStr(), n: 0 });
  useEffect(() => {
    const n = new Date(),
      meia = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 2);
    const t = setTimeout(() => setX(v => ({ dia: hojeStr(), n: v.n + 1 })), Math.min(meia.getTime() - n.getTime(), 36e5));
    return () => clearTimeout(t);
  }, [x.n]);
  return x.dia;
}

export function useHojeDoDia() {
  const { dados, eu } = useDados();
  const ctxH = useCtxHabitos();
  const diaDeHoje = useDia();
  /* o Editar Hoje saiu (limpeza, Gus 04/12): os hábitos de hoje e as contas que vencem sempre entram */
  /* as contas só com Finanças liberada (no Grátis, Finanças fica no Plus; Gus 06/12/2026) */
  const comHabitos = true,
    comContas = useFinancas();
  const h = useMemo(() => {
    if (!eu) return null;
    const hoje = hojeStr();
    return montarHoje(comContas ? dados : { ...dados, contas: [] }, eu, hoje, minAgora(), {
      carro: carroNoHoje(dados.carros, dados.abastecimentos, dados.itensCarro, dados.membros, eu, hoje),
      /* os hábitos moram no Pessoal; no Hoje ficam só as tarefas deles, para marcar ou iniciar (o treino, o estudo, a refeição da
         dieta), e não o hábito em si (Gus 06/12/2026: "os hábitos ficam no pessoal e as tarefas dos hábitos ficam no hoje") */
      habitos: [],
      filmes: filmesNoHoje(dados.filmes, dados.pessoasFilmes, eu, hoje),
      refeicoes: ctxH && comHabitos ? refeicoesNoHoje(ctxH) : [],
      etapas: etapasNoHoje(dados.habitos, eu, hoje, dados.entradas, dados.conclusoes),
    });
  }, [dados, eu, ctxH, comHabitos, comContas, diaDeHoje]); // eslint-disable-line react-hooks/exhaustive-deps

  /* os hábitos que você marcou hoje e saíram da lista: contam na capa e ficam riscados no Hoje */
  const habitosFeitos = useMemo<ReturnType<typeof habitosFeitosHoje>>(() => [], []);
  /* o que saiu da lista hoje sem virar conclusão: as contas que você pagou hoje, as etapas, as refeições e os hábitos que você marcou */
  const R = h
    ? resumoDoDia(
        h,
        (comContas ? contasPagasHoje(dados.contas, dados.pagamentos, eu, hojeStr()) : 0) + (eu ? etapasFeitasHoje(dados.habitos, eu, hojeStr(), dados.entradas, dados.conclusoes) : 0) + (ctxH && comHabitos ? refeicoesFeitasHoje(ctxH) : 0) + habitosFeitos.length,
        minAgora(),
      )
    : null;
  /* o dia sem nada a fazer: com tarefas nos próximos dias, o botão leva a Tarefas; quem não cria tarefas não ganha o Anotar */
  const TR = R
    ? textoDoResumo(R, {
        outrosDias: !!eu && dados.tarefas.some(t => t.status === 'open' && t.due_date > hojeStr() && ehMinha(t, eu, dados.membros)),
        podeCriar: permDe(dados.membros.find(m => m.user_id === eu), 'own_tasks'),
      })
    : { titulo: '', linha: '', botao: null };
  return { h, R, TR, ctxH, habitosFeitos };
}
