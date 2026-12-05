/* Manda para os widgets da tela inicial do celular a foto do que cada um mostra (fotos.ts), sempre que ela muda: o app grava, a foto
   muda, o widget redesenha. O widget roda sem o app; o que outra pessoa da casa faz chega na próxima vez que o app abrir.
   No iPhone, à meia-noite o widget Hoje troca sozinho para "Abra o Homya", para não mostrar o dia de ontem como se fosse hoje.
   Fica em todas as abas (o layout das abas), não desenha nada e não roda na web. */
import { useEffect, useMemo, useRef } from 'react';
import { Platform } from 'react-native';

import { useHojeDoDia } from '@/components/hoje/useHojeDoDia';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useHomya2Liberado } from '@/dados/homya2';
import { montarAmanha } from '@/dados/regras/amanha';
import { previsao, ultimosPrecos } from '@/dados/regras/compras';
import { aPagarDoMes, atrasadas, faltaPagar, pagasDoMes, quemDeve, totalDoMes, type Vista } from '@/dados/regras/dinheiro';
import { fraseDoAcerto } from '@/dados/regras/dinheiroSeda';
import { meusAtivos, ordemDeHoje, progresso } from '@/dados/regras/habitos/progresso';
import { vencimento } from '@/dados/regras/hoje';
import { hojeStr, mesChave, nomeMes, somarDias } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';
import { fotoCompras, fotoDinheiro, fotoHabito, fotoHoje, habitoW, paresDeCores, type QuemW } from './fotos';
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
  const { corDaCasa } = useTema();
  const [mostrar] = useValoresNoWidget();
  const comIA = useHomya2Liberado();
  const ocultos = dados.perfil.ocultos || [];

  /* as cores da Seda na cor da casa que a pessoa escolheu em Aparência, nos dois modos (o celular escolhe) */
  const cores = useMemo(() => paresDeCores(corDaCasa), [corDaCasa]);

  const fotos = useMemo(() => {
    if (!eu || carregando || !h || !R) return null;
    const hoje = hojeStr(),
      agora = new Date();
    const comCasa = dados.membros.length > 1;
    /* o primeiro nome de quem mora junto ("você" para a pessoa); morador 1 é você, 2 é outra pessoa, como no app */
    const nome = (u: string) => (u === eu ? 'você' : ((dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém').split(' ')[0] || 'Alguém'));
    const quem = (u: string | null | undefined): QuemW | null => (comCasa && u && dados.membros.some(m => m.user_id === u) ? { nome: nome(u), n: u === eu ? 1 : 2 } : null);

    const amanha = montarAmanha(dados, eu, hoje).itens;
    const hojeF = fotoHoje({ itens: h.itens, resumo: R, titulo: TR.titulo, linha: TR.linha, cores, agora, eu, comCasa, amanha, comIA, mostrar });
    const habs = ctxH && !ocultos.includes('goals') ? ordemDeHoje(meusAtivos(ctxH), ctxH).map(g => habitoW(g, progresso(g, ctxH))) : [];
    const faltaComprar = dados.compras.filter(i => !i.checked);
    const est = previsao(faltaComprar, ultimosPrecos(dados.itensIdas, dados.idas));

    /* Contas da casa: com mais gente na casa, as contas da casa (quem paga cada uma); sozinho, todas as suas. O mês de agora */
    const k = mesChave();
    const vista: Vista = comCasa ? 'casa' : 'tudo';
    const T = totalDoMes(d, k, eu, hoje, vista);
    const velhas = atrasadas(d, hoje, eu, vista),
      abertas = aPagarDoMes(d, T.M, eu, hoje),
      pagas = pagasDoMes(d, T.M, eu, hoje);
    const falta = faltaPagar(abertas, velhas, T.M.carroPrev);
    const dono = (c: { assigned_to?: string | null; private?: boolean | null }) => (c.assigned_to && !c.private ? quem(c.assigned_to) : null);
    /* a última conta que outra pessoa da casa pagou nesta semana (o aviso de "fulano pagou") */
    const semana = somarDias(hoje, -7);
    const pagou = comCasa
      ? pagas
          .filter(x => x.p?.paid_by && x.p.paid_by !== eu && x.p.paid_on && x.p.paid_on.slice(0, 10) >= semana)
          .sort((a, b) => (b.p!.paid_on! > a.p!.paid_on! ? 1 : -1))
          .map(x => ({ nome: nome(x.p!.paid_by!), titulo: x.c.title, dia: x.p!.paid_on!.slice(0, 10) }))[0] ?? null
      : null;
    /* o acerto: o que envolve você primeiro */
    const dividas = comCasa ? quemDeve(d, k, hoje) : [];
    const div = dividas.find(x => x.de === eu || x.para === eu) ?? dividas[0];
    const din = fotoDinheiro(
      {
        falta: falta.v,
        n: falta.n,
        mes: nomeMes(k),
        pagas: pagas.length,
        velhas: velhas.map(x => ({ titulo: x.c.title, venc: x.venc, quem: dono(x.c) })),
        abertas: abertas.map(x => ({ titulo: x.c.title, venc: vencimento(x.c, x.k), quem: dono(x.c) })),
        pagou,
        acerto: div ? { frase: fraseDoAcerto(div.de, div.para, eu, u => (u === eu ? 'você' : nome(u))), v: div.v } : null,
        mostrar,
        hoje,
      },
      cores,
    );
    return { Hoje: hojeF, Habito: fotoHabito(habs, cores), Compras: fotoCompras(dados.compras, cores, est), Dinheiro: din };
  }, [eu, carregando, h, R, TR, dados, ctxH, ocultos.join(), d, mostrar, cores, comIA]); // eslint-disable-line react-hooks/exhaustive-deps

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
            const amanha = { ...f, dia: '', sigla: '', falta: 0, feitas: 0, total: 0, rotulo: '', segs: [], venceu: '', proximo: '', linhas: [], amanha: [], mais: 0, titulo: 'Um dia novo', linha: 'Abra o Homya para ver o seu dia.' };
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
