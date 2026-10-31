/* Manda para os widgets da tela inicial do celular a foto do que cada um mostra (fotos.ts), sempre que ela muda: o app grava, a foto
   muda, o widget redesenha. O widget roda sem o app; o que outra pessoa da casa faz chega na próxima vez que o app abrir.
   No iPhone, à meia-noite o widget Hoje troca sozinho para "Abra o Homya", para não mostrar o dia de ontem como se fosse hoje.
   Fica em todas as abas (o layout das abas), não desenha nada e não roda na web. */
import { useEffect, useMemo, useRef } from 'react';
import { Platform } from 'react-native';

import { useHojeDoDia } from '@/components/hoje/useHojeDoDia';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { aPagarDoMes, atrasadas, faltaPagar, totalDoMes, type Vista } from '@/dados/regras/dinheiro';
import { meusAtivos, ordemDeHoje, progresso } from '@/dados/regras/habitos/progresso';
import { vencimento } from '@/dados/regras/hoje';
import { hojeStr, mesChave } from '@/lib/datas';
import { coresDe, PALETA_PADRAO } from '@/tema/tokens';
import { useTema } from '@/tema/TemaProvider';
import { coresDoWidget, fotoCompras, fotoDinheiro, fotoHabito, fotoHoje, habitoW, itensTexto, type ParDeCores } from './fotos';
import { useValoresNoWidget } from './preferencia';

type Registro = typeof import('./ios');
/* as peças de cada sistema (o widget do iPhone e o do Android têm o mesmo nome e a mesma foto) */
function registro(): Registro | null {
  if (Platform.OS === 'web') return null;
  try {
    return Platform.OS === 'ios' ? require('./ios') : require('./android');
  } catch {
    return null; // sem o módulo nativo (Expo Go, testes): sem widget
  }
}

export function Widgets() {
  const { dados, eu, carregando } = useDados();
  const { h, R, TR, ctxH } = useHojeDoDia();
  const d = useDadosDinheiro();
  const { temaCor } = useTema();
  const [mostrar] = useValoresNoWidget();
  const ocultos = dados.perfil.ocultos || [];

  const cores: ParDeCores = useMemo(
    () => ({ claro: coresDoWidget(coresDe('claro', PALETA_PADRAO, 'off', temaCor)), escuro: coresDoWidget(coresDe('escuro', PALETA_PADRAO, 'off', temaCor)) }),
    [temaCor],
  );

  const fotos = useMemo(() => {
    if (!eu || carregando || !h || !R) return null;
    const hoje = hojeStr(),
      agora = new Date();
    const naLista = dados.compras.filter(i => !i.checked).length;
    const hojeF = fotoHoje({ itens: h.itens, resumo: R, titulo: TR.titulo, linha: TR.linha, mercado: naLista ? itensTexto(naLista) : null, cores, agora });
    const habs = ctxH && !ocultos.includes('goals') ? ordemDeHoje(meusAtivos(ctxH), ctxH).map(g => habitoW(g, progresso(g, ctxH))) : [];
    /* Dinheiro: o seu (com mais gente na casa, o que é seu de pagar), no mês de agora, como a capa de Dinheiro */
    const vista: Vista = dados.membros.length > 1 ? 'eu' : 'tudo';
    const T = totalDoMes(d, mesChave(), eu, hoje, vista);
    const velhas = atrasadas(d, hoje, eu, vista),
      abertas = aPagarDoMes(d, T.M, eu, hoje);
    const falta = faltaPagar(abertas, velhas, T.M.carroPrev);
    const din = fotoDinheiro(
      {
        falta: falta.v,
        n: falta.n,
        velhas: velhas.map(x => ({ titulo: x.c.title, venc: x.venc })),
        abertas: abertas.map(x => ({ titulo: x.c.title, venc: vencimento(x.c, x.k) })),
        mostrar,
        hoje,
      },
      cores,
    );
    return { Hoje: hojeF, Habito: fotoHabito(habs, cores), Compras: fotoCompras(dados.compras, cores), Dinheiro: din };
  }, [eu, carregando, h, R, TR, dados.compras, dados.membros.length, ctxH, ocultos.join(), d, mostrar, cores]); // eslint-disable-line react-hooks/exhaustive-deps

  /* manda só o que mudou, um segundo depois da última mudança (marcar várias coisas seguidas manda uma vez) */
  const enviadas = useRef<Record<string, string>>({});
  useEffect(() => {
    const W = fotos && registro();
    if (!fotos || !W) return;
    const t = setTimeout(() => {
      (Object.keys(fotos) as (keyof typeof fotos)[]).forEach(k => {
        const json = JSON.stringify(fotos[k]);
        if (enviadas.current[k] === json) return;
        try {
          if (k === 'Hoje' && Platform.OS === 'ios') {
            const f = fotos.Hoje,
              n = new Date(),
              meia = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 5);
            const amanha = { ...f, dia: '', falta: 0, feitas: 0, total: 0, venceu: '', proximo: '', linhas: [], mais: 0, titulo: 'Um dia novo', linha: 'Abra o Homya para ver o seu dia.' };
            W.Hoje.updateTimeline([
              { date: n, props: f },
              { date: meia, props: amanha },
            ]);
          } else (W[k] as { updateSnapshot: (p: unknown) => void }).updateSnapshot(fotos[k]);
          enviadas.current[k] = json;
        } catch {
          // o widget nunca derruba o app: na próxima mudança tenta de novo
        }
      });
    }, 1000);
    return () => clearTimeout(t);
  }, [fotos]);

  return null;
}
