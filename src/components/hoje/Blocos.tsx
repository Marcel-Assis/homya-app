/* Os primeiros passos do Hoje (casa nova neste aparelho). As partes antigas do fim do Hoje (Amanhã, Próximo passo, surpresa do dia,
   pílulas, Passar para alguém, Próximos dias e o Editar Hoje) saíram na limpeza do layout novo (Gus 04/12/2026, aprovou os 9 itens).
   As regras moram em src/dados/regras/boasvindas.ts. */
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { useCriarDireto } from '@/components/CriarJanela';
import { AcaoNoPe, Divisoria, Grupo, LinhaItem } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useFinancas } from '@/dados/perfil';
import { useDicas } from '@/dados/dicas';
import { permDe } from '@/dados/regras/acesso';
import { PASSOS_FORA, primeirosPassos, type Meta, type PrimeiroPasso } from '@/dados/regras/boasvindas';
import { chaveMetas } from '@/dados/boasvindas';
import { gravar, ler } from '@/lib/guardado';

/* ---------- Primeiros passos (casa nova neste aparelho): até 3, das respostas do começo, logo abaixo do resumo do dia ----------
   Somem ao completar os 3 (uma vez feitos, não voltam) ou no Dispensar, nunca por tempo. Enquanto aparecem, o Próximo passo e a
   linha da casa esperam (welcomeOn do PWA: não há o que medir ainda).
   O Dispensar e o fim ficam também na conta (a chave PASSOS_FORA, pelo useDicas): antes só no aparelho, e o bloco voltava quando o
   navegador limpava o guardado ou noutro aparelho (Gus, 02/11). Até a conta e o aparelho serem lidos, nada aparece (sem piscar) */

export function usePrimeirosPassos() {
  const { dados, eu, casaId } = useDados();
  const kM = casaId ? chaveMetas(casaId) : '',
    kV = `homya-boasvindas-${casaId}`;
  const [metas, setMetas] = useState<Meta[] | null>(null);
  const [visto, setVisto] = useState(true);
  const dicas = useDicas();
  useEffect(() => {
    if (!casaId) return;
    ler<Meta[] | null>(kM, null).then(setMetas);
    ler<boolean>(kV, false).then(setVisto);
  }, [casaId, kM, kV]);
  const fin = useFinancas();
  const xs = useMemo<PrimeiroPasso[]>(() => {
    if (!metas || !eu) return [];
    const m = dados.membros.find(x => x.user_id === eu);
    return primeirosPassos(metas, {
      sozinho: dados.casa.sozinho || dados.membros.length < 2,
      dinheiro: permDe(m, 'bills') && fin,
      compras: permDe(m, 'shop'),
      habitos: false, // os hábitos saíram do Homya (DEC-M-228): sem o passo "Criar um hábito para você"
      tem: {
        tarefas: dados.tarefas.length > 0 || dados.conclusoes.length > 0,
        compras: dados.compras.length + dados.idas.length > 0,
        contas: dados.contas.length > 0,
        gastos: dados.gastos.length > 0,
        agenda: dados.compromissos.length > 0,
        habito: dados.habitos.some(g => g.created_by === eu && g.kind !== 'meta' && g.kind !== 'rotina'),
        juntar: dados.objetivos.some(g => g.created_by === eu && g.kind === 'save'),
        projeto: dados.habitos.some(g => g.created_by === eu && g.kind === 'steps'),
      },
    });
  }, [metas, eu, dados, fin]);
  const todos = xs.length > 0 && xs.every(x => x.feito);
  /* feito uma vez, não volta: apagar a tarefa depois não reabre os passos */
  const naConta = !dicas.mostra(PASSOS_FORA);
  const { marcar } = dicas;
  useEffect(() => {
    if (todos && !visto) (setVisto(true), gravar(kV, true), marcar(PASSOS_FORA));
  }, [todos, visto, kV, marcar]);
  const dispensar = () => (setVisto(true), gravar(kV, true), marcar(PASSOS_FORA));
  return visto || naConta || !xs.length || todos ? null : { xs, dispensar };
}

/* o que cada primeiro passo abre: uma opção do Criar (GRUPOS_CRIAR) */
const CRIAR_DO_PASSO: Record<PrimeiroPasso['k'], string> = { lembrar: 'tarefa', dividir: 'tarefa', mercado: 'compra', contas: 'conta', gastos: 'gasto', juntar: 'juntar', cuidar: 'habito', agenda: 'compromisso', grande: 'projeto' };

export function PrimeirosPassos({ p }: { p: { xs: PrimeiroPasso[]; dispensar: () => void } }) {
  const criar = useCriarDireto();
  const feitos = p.xs.filter(x => x.feito).length;
  return (
    <View>
      <Divisoria titulo={`Primeiros passos · ${feitos} de ${p.xs.length}`} />
      <Grupo className="mb-0">
        {p.xs.map(x => (
          <LinhaItem
            key={x.k}
            titulo={x.titulo}
            feito={x.feito}
            detalhe={[x.feito ? 'feito' : x.ex ? `ex.: ${x.ex}` : '']}
            seta={!x.feito}
            rotuloConcluir={x.titulo}
            /* cada passo abre a janela ou a página de criar o que ele pede (Gus 16/11: o Criar não tem mais o campo de escrever) */
            aoTocar={x.feito ? undefined : () => criar(CRIAR_DO_PASSO[x.k])}
            rotuloTocar={x.titulo}
          />
        ))}
      </Grupo>
      <AcaoNoPe titulo="Dispensar os primeiros passos" aoTocar={p.dispensar} />
    </View>
  );
}
