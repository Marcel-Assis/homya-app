/* O que o Anotar abre por cima (escolha do Gus, 21/10): a busca de funções no mesmo campo e as fichas de criar embaixo.
   Aqui moram as janelas que a busca e as fichas abrem fora das abas delas (tarefa, compromisso, gasto, conta, hábito, abastecer,
   aparência, Pix e renda; Gus 01/11: a Tarefa do + ia para a página de Tarefas sem abrir a janela); a anotação é página da Casa. O índice e as fichas ficam em src/dados/regras/busca.ts. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';

import type { RascunhoRapido } from '@/components/AdicionarRapido';
import { JanelaAbastecer } from '@/components/dinheiro/Carro';
import { JanelaConta, JanelaGastos, JanelaPix, JanelaRenda } from '@/components/dinheiro/Janelas';
import { JanelaHabito } from '@/components/eu/JanelaHabito';
import { JanelaCompromisso } from '@/components/tarefas/JanelaCompromisso';
import { JanelaRemedio } from '@/components/tarefas/JanelaRemedio';
import { JanelaTarefa } from '@/components/tarefas/JanelaTarefa';
import { useDados } from '@/dados/dados';
import { useFinancas } from '@/dados/perfil';
import { useNasceSoMeu } from '@/dados/origem';
import { BOLSO_CASA, BOLSO_PESSOAL } from '@/dados/regras/dinheiro';
import { carroDe } from '@/dados/regras/carro';
import { planosLigados } from '@/dados/regras/planos';
import { daCasa, type Destino, type Funcao, type Janela } from '@/dados/regras/busca';
import { hojeStr } from '@/lib/datas';

/* o que aparece para esta pessoa: some o que ela desligou (Ajustes › O que aparece nas telas), o abastecer sem carro e, sem os planos
   ligados no painel, o Plus e as Recompensas */
export function useMostrar() {
  const { dados, eu } = useDados();
  const ocultos = useMemo(() => dados.perfil.ocultos || [], [dados.perfil.ocultos]);
  const dep = dados.membros.find(m => m.user_id === eu)?.role === 'dependent';
  const fin = useFinancas();
  const carro = carroDe(dados.carros);
  const ligados = planosLigados(dados.perfil.flags);
  return useCallback(
    (f: { id?: string; parte?: Funcao['parte'] }) =>
      f.id && !daCasa({ id: f.id })
        ? false
        : f.parte === 'bills'
        ? fin && !dep
        : f.parte === 'goals'
          ? !ocultos.includes('goals')
          : f.parte === 'carro'
            ? fin && !!carro
            : f.parte === 'plus'
              ? ligados
              : true,
    [ocultos, dep, carro, ligados, fin],
  );
}

/* abre o destino depois que o Anotar fecha (no celular, uma janela não abre enquanto a outra ainda está saindo).
   semEspera: não havia janela aberta (o + de Finanças), então abre na hora */
export function useIrPara(fecharAnotar: () => void) {
  const router = useRouter();
  const soMeu = useNasceSoMeu(); // o que abre em outra aba (o Projeto, em Tarefas) leva junto que veio do Pessoal
  const [janela, setJanela] = useState<Janela | null>(null);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (t.current && clearTimeout(t.current)), []);
  const ir = useCallback(
    (d: Destino, semEspera = false) => {
      fecharAnotar();
      if ('rota' in d) return router.navigate((soMeu && d.rota.startsWith('/tarefas?abrir=projetos') ? `${d.rota}&pessoal=1` : d.rota) as never);
      t.current = setTimeout(() => setJanela(d.janela), Platform.OS === 'web' || semEspera ? 0 : 400);
    },
    [fecharAnotar, router, soMeu],
  );
  return { ir, janela, fechar: () => setJanela(null) };
}

/* rascunho: o que foi escrito na janela rápida do + antes de "Mais detalhes" (DEC-M-217) */
export function JanelasDoCriar({ janela, aoFechar, rascunho }: { janela: Janela | null; aoFechar: () => void; rascunho?: RascunhoRapido | null }) {
  const { dados } = useDados();
  const carro = carroDe(dados.carros);
  const mes = hojeStr().slice(0, 8) + '01';
  /* no Pessoal, o gasto e a conta do + nascem no bolso Pessoal (Gus, 06/12/2026); tarefa, compromisso e hábito leem a rota sozinhos */
  const soMeu = useNasceSoMeu();
  return (
    <>
      <JanelaTarefa alvo={janela === 'tarefa' ? { t: null, inicial: rascunho?.tarefa } : null} aoFechar={aoFechar} />
      <JanelaRemedio alvo={janela === 'remedio' ? { hs: [] } : null} aoFechar={aoFechar} />
      <JanelaCompromisso alvo={janela === 'compromisso' ? { e: null } : null} aoFechar={aoFechar} />
      <JanelaGastos
        aberta={janela === 'gasto'}
        mes={mes}
        novo
        aoFechar={aoFechar}
        bolso={soMeu ? BOLSO_PESSOAL : undefined}
        rascunho={rascunho ? { titulo: rascunho.titulo, valor: '', soEu: rascunho.soEu, bolso: rascunho.soEu ? BOLSO_PESSOAL : BOLSO_CASA } : undefined}
      />
      <JanelaConta aberta={janela === 'conta'} conta={null} mes={mes} aoFechar={aoFechar} inicial={rascunho?.titulo ? { titulo: rascunho.titulo, valor: null } : soMeu ? { titulo: '', valor: null, soEu: true, bolso: BOLSO_PESSOAL } : undefined} />
      <JanelaHabito alvo={janela === 'habito' ? { novo: true } : janela === 'treino' ? { novo: true, kind: 'gym' } : janela === 'estudo' ? { novo: true, kind: 'study' } : janela === 'dieta' ? { novo: true, kind: 'diet' } : null} aoFechar={aoFechar} />
      {carro ? <JanelaAbastecer alvo={janela === 'abastecer' ? { l: null } : null} carro={carro} aoFechar={aoFechar} /> : null}
      <JanelaPix aberta={janela === 'pix'} aoFechar={aoFechar} />
      <JanelaRenda aberta={janela === 'renda'} mes={mes} aoFechar={aoFechar} />
    </>
  );
}
