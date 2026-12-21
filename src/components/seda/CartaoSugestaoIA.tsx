/* O cartão de sugestão da IA logo abaixo do cartão principal de cada tela (lugar escolhido pelo Gus em 10/12/2026) (Gus 10/12/2026, EST-31; prints em project-files/estrategia/prints-gpt-seda/ia-*.png).
   As regras e os textos ficam em src/dados/regras/cartaoDaIA.ts: aparecer não gasta pedido; o toque abre o chat com o pedido já
   enviado e a ideia sai (não volta por 30 dias; no balão, nenhuma outra aparece na aba até amanhã). "Agora não" esconde aquele caso por 30 dias, só neste aparelho, sem dizer o prazo na tela
   (Gus 12/12/2026: "volta daqui a 30 dias" não fazia sentido para a pessoa). No Grátis (IA só no Plus, DEC-M-062), o cartão vira o convite
   do Plus mostrando o que se perde. Cada toque é medido (ia_cartao), para saber quais casos convertem. */
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { ChevronRight, X } from 'lucide-react-native';

import { BotaoSeda, CartaoVidro, ContornoNeon, FolhaSeda, MarcaIA, Mya, useAviso } from '@/components/ui';
import { JanelaPlanos } from '@/components/eu/Planos';
import { useTravas } from '@/components/eu/Plus';
import { useGuardar } from '@/components/dinheiro/Guardar';
import { useDados } from '@/dados/dados';
import { useIALiberada } from '@/dados/homya2';
import { useUsoGuardado } from '@/dados/usoIA';
import { medir } from '@/dados/uso';
import { PLAN_IA } from '@/dados/regras/planos';
import { ritmo } from '@/dados/regras/guardar';
import { tipoDoGasto, totalDoMes } from '@/dados/regras/dinheiro';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { mesChave } from '@/lib/datas';
import { comodosDe } from '@/dados/regras/casa';
import { balaoDescansa, cartaoDaTela, casosDaTela, casosDoBloco, type BlocoDaMya, descansarVaga, textoDoGratis, usarIdeia, vagaDaLinha, type TelaDoCartao } from '@/dados/regras/cartaoDaIA';
import { gravar, ler } from '@/lib/guardado';
import { chamarFuncao } from '@/dados/fila';
import { financasParaAviso } from '@/dados/regras/myaAvisos';
import { hojeStr } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { useBalaoDaMya } from '@/components/ui/TelaSeda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* a Mya por cima do cartão: 56 px, centro a 46 px da borda esquerda, 70% dela acima da borda de cima (para o cartão ficar baixo) */
/* Gus 10/12/2026: maior e mais perto do texto, pegando parte do espaço de cima do cartão. O corpo dela vai até ~78% da caixa e o texto
   começa ~30 px abaixo da borda (a folga do CartaoVidro + a do cartão), então a Mya para uns 12 px acima da primeira linha (Gus: com 4 px ficou "bem colado no texto"). */
const MYA_NO_CARTAO = tam(100);
const MYA_ACIMA = Math.round(MYA_NO_CARTAO * 0.78 - tam(22));

/* as ideias escondidas, uma cópia só para todas as linhas da Mya montadas (por pessoa) */
const escondidosGuardados: Record<string, Record<string, string>> = {};
const ouvintesDosEscondidos = new Set<() => void>();
const ouvirEscondidos = (f: () => void) => (ouvintesDosEscondidos.add(f), () => void ouvintesDosEscondidos.delete(f));
const porEscondidos = (chave: string, e: Record<string, string>) => {
  escondidosGuardados[chave] = e;
  ouvintesDosEscondidos.forEach(f => f());
};
/* a mudança vale na hora em todas as linhas e é gravada sobre o que está guardado agora (Codex #465) */
const mudarEscondidosDe = (chave: string, mudar: (e: Record<string, string>) => Record<string, string>) => {
  porEscondidos(chave, mudar(escondidosGuardados[chave] ?? {}));
  ler<Record<string, string>>(chave, {}).then(atual => {
    const novo = mudar(atual);
    porEscondidos(chave, novo);
    gravar(chave, novo);
  });
};
const chaveDosEscondidos = (eu: string | null | undefined) => `homya-ia-cartao-fora-${eu ?? ''}`;
/* o resumo do Hoje visto ou dispensado: a linha da Mya do Hoje não entra no lugar dele até amanhã (Gus 21/12/2026) */
export const descansarLinhaDoHoje = (eu: string | null | undefined) => mudarEscondidosDe(chaveDosEscondidos(eu), e => descansarVaga(e, vagaDaLinha('hoje', undefined, true), hojeStr()));

const tipoDoCaso = (id: string) => id.split('-').slice(0, 2).join('-');

/* jeito: 'linha' (o padrão desde o redesenho aprovado pelo Gus em 10/12/2026: a ideia numa linha com o contorno da IA, o botão e o X),
   'cartao' (o cartão inteiro), 'faixa' (uma linha fina que abre o cartão numa janela), 'bolha' (pílula flutuante acima do campo),
   'balao' (Gus 11/12/2026, no lugar do cartão fixo: um balão de fala que sai da Mya flutuante; vai na prop balao da TelaSeda),
   'pergunta' (Gus 13/12/2026, DEC-M-140, no lugar do balão: a Mya pequena, a ideia numa pergunta, a seta e o X, logo abaixo do bloco) */
export type JeitoDoCartao = 'linha' | 'cartao' | 'faixa' | 'bolha' | 'balao' | 'pergunta';
/* o botão da linha: o verbo do caso quando é curto (Dividir, Revezar); senão "Ver", que abre a explicação numa janela */
export const botaoDaLinha = (botao: string) => (botao.length <= 12 ? botao : 'Ver');

/* mes: o mês como a tela mostra (Finanças passa o do mês e do bolso abertos, para a ideia bater com o número da tela) */
export type MesDoCartao = { renda: number; sobra: number; tipos: Record<string, number>; nome?: string; sobraMensal?: number };
/* a linha da Mya em pergunta (DEC-M-140): a Mya pequena, a pergunta, a seta e o X, no contorno da IA. A mesma peça para toda ideia
   da Mya numa linha, também o resumo pronto do Hoje (Gus 14/12/2026, print 2 da coerência) */
export function PerguntaDaMya({ texto, aoTocar, aoFechar, rotulo, rotuloFechar = 'Fechar a sugestão da Mya' }: { texto: string; aoTocar: () => void; aoFechar: () => void; rotulo?: string; rotuloFechar?: string }) {
  const { cores } = useSeda();
  return (
    /* a mesma luz que gira devagar atrás do campo do chat (ContornoNeon vivo, DEC-M-199, Gus 14/12/2026: "aquele brilho sutil no
       fundo"), nos tons da cor da casa; atrás do vidro ela aparece de leve por dentro da borda. Com menos movimento, a borda parada. */
    <ContornoNeon raio={RAIO_SEDA.cartao} vivo>
      <CartaoVidro semRecuo estilo={s.perguntaCartao}>
        <View style={s.pergunta}>
          <Pressable accessibilityRole="button" accessibilityLabel={rotulo ?? `Mya: ${texto}`} onPress={aoTocar} style={s.perguntaToque}>
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <Mya tamanho={tam(44)} />
            </View>
            <Text style={[s.perguntaTexto, { color: cores.texto }]}>{texto}</Text>
            <ChevronRight color={cores['texto-suave']} size={tam(20)} strokeWidth={2} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={rotuloFechar} onPress={aoFechar} style={s.perguntaFechar}>
            <X color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
          </Pressable>
        </View>
      </CartaoVidro>
    </ContornoNeon>
  );
}

/* a linha da Mya numa página (DEC-M-140: "não só na seção mas nas páginas também"): só com a Mya liberada */
export function LinhaDaMya({ tela, bloco }: { tela: TelaDoCartao; bloco?: BlocoDaMya }) {
  return useIALiberada() ? <CartaoSugestaoIA tela={tela} jeito="pergunta" bloco={bloco} /> : null;
}

/* todos: na 'pergunta', a melhor ideia da tela inteira, com as dos blocos (o Hoje, que tem uma linha da Mya só: Gus 14/12/2026) */
export function CartaoSugestaoIA({ tela, jeito = 'linha', mes, bloco, todos }: { tela: TelaDoCartao; jeito?: JeitoDoCartao; mes?: MesDoCartao; bloco?: BlocoDaMya; todos?: boolean }) {
  const router = useRouter();
  const aviso = useAviso();
  const { cores, modo } = useSeda();
  const balao = useBalaoDaMya();
  const { dados, eu, carregando, casaId } = useDados();
  const { gratis } = useTravas();
  const uso = useUsoGuardado();
  const guardar = useGuardar('tudo');
  const dinheiro = useDadosDinheiro();
  const [planos, setPlanos] = useState(false);
  const [aberto, setAberto] = useState(false);
  const chave = chaveDosEscondidos(eu);
  /* o que está escondido é um só para todas as linhas e abas montadas (Codex #477: fechar numa página deixava a mesma ideia na aba) */
  const escondidos = useSyncExternalStore(ouvirEscondidos, () => (eu ? (escondidosGuardados[chave] ?? null) : null));
  useEffect(() => {
    if (eu && !(chave in escondidosGuardados)) ler<Record<string, string>>(chave, {}).then(e => (chave in escondidosGuardados ? null : porEscondidos(chave, e)));
  }, [eu, chave]);

  const hoje = hojeStr();
  const { casos, fin } = useMemo(() => {
    if (!eu || carregando) return { casos: [], fin: null };
    const dividas = guardar.lista.filter(g => g.kind === 'debt').map(g => ({ titulo: g.title, resta: guardar.prog(g).resta })).filter(x => x.resta > 0);
    const guardarAtrasado = guardar.lista
      .filter(g => g.kind === 'save' && g.created_by === eu)
      .filter(g => ritmo(g, guardar.prog(g), hoje)?.estado === 'atencao')
      .map(g => ({ titulo: g.title }));
    const entrada = {
      ...dados,
      dividas,
      guardarAtrasado,
      guardando: guardar.lista.filter(g => g.kind === 'save' && g.created_by === eu && g.status === 'active').length,
      /* o tipo do gasto como em Finanças: o escolhido ou o que o nome diz */
      gastos: dados.gastos.map(g => ({ ...g, category: g.category ?? tipoDoGasto(g.title) })),
      limites: dados.planoDinheiro?.l ?? {},
      /* a verba do mercado só quando é do mês (a de cada ida ou da semana não compara com o mês) */
      mercado: { verba: dados.mercado.periodo === 'month' ? dados.mercado.valor : null, dia: dados.mercado.dia },
      comodos: comodosDe(dados.casa),
      /* o mês como Finanças mostra (Codex #421): a renda, a sobra com contas, gastos, mercado e carro, e o total de cada tipo */
      ...(mes
        ? { mes }
        : tela === 'financas'
        ? (() => {
            const T = totalDoMes(dinheiro, mesChave(), eu, hoje, dados.membros.length > 1 ? 'eu' : 'tudo');
            return { mes: { renda: T.M.renda, sobra: T.sobra, tipos: T.tipos } };
          })()
        : {}),
    };
    return {
      casos: casosDaTela(tela, entrada, eu, hoje, dados.casa.sozinho, new Date().getHours()),
      /* o que o aviso da Mya das 19h usa (limite e mês apertado), com o número desta tela */
      fin: tela === 'financas' ? financasParaAviso(entrada.limites, entrada.mes, hoje, casaId) : null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- guardar muda a cada render; os dados de que ele depende já estão aqui
  }, [tela, dados, dinheiro, eu, carregando, hoje, mes, casaId]);
  /* guarda no banco só quando muda (no máximo uma gravação por mudança, por aparelho) */
  const finTexto = fin ? JSON.stringify(fin) : '';
  useEffect(() => {
    if (!eu || !finTexto) return;
    const k = `homya-mya-fin-${eu}`;
    ler<string>(k, '').then(antes => {
      if (antes === finTexto) return;
      gravar(k, finTexto);
      chamarFuncao('mya_guardar_financas', { p_dados: JSON.parse(finTexto) }, null);
    });
  }, [eu, finTexto]);
  /* depois de usar ou fechar uma ideia, nenhuma outra aparece naquele lugar até amanhã (DEC-M-118; na linha em pergunta, cada bloco
     é um lugar: Gus 21/12/2026, "depois de clicar na recomendação, ela continua aparecendo") */
  const vaga = jeito === 'pergunta' ? vagaDaLinha(tela, bloco, todos) : tela;
  const c = !escondidos
    ? null
    : (jeito === 'pergunta' || jeito === 'balao') && balaoDescansa(escondidos, vaga, hoje)
    ? null
    : jeito === 'pergunta'
    ? cartaoDaTela(todos ? casos : casosDoBloco(casos, tela, bloco), escondidos, hoje)
    : cartaoDaTela(casos, escondidos, hoje);
  /* no balão, a Mya olha para ele só quando há uma ideia */
  const avisar = balao.avisar;
  const tem = jeito === 'balao' && !!c;
  useEffect(() => avisar(tem), [avisar, tem]);
  if (!c) return null;

  /* no Grátis (sem pedidos desde DEC-M-062): o convite do Plus; o presente de 14 dias vem como Plus (uso.plus) e segue com o cartão normal */
  const semPlus = gratis || (!!uso && !uso.plus);
  const limite = uso && !uso.plus ? uso.limite : PLAN_IA.gratis;
  const restam = uso && !uso.plus ? Math.max(0, uso.limite - uso.usados) : PLAN_IA.gratis;
  const G = semPlus ? textoDoGratis(c, restam, limite) : null;
  const frase = G?.frase ?? `${c.fato} ${c.oferta}`;
  const mudarEscondidos = (mudar: (e: Record<string, string>) => Record<string, string>) => mudarEscondidosDe(chave, mudar);
  const tocar = () => {
    medir('ia_cartao', { tela, caso: tipoDoCaso(c.id), acao: G?.plus ? 'plus' : 'pedir' });
    if (G?.plus) return setPlanos(true);
    /* usada, a ideia sai (Gus 12/12/2026: ao voltar do chat o balão seguia lá): fecha o balão, esconde o caso por 30 dias e o balão
       da aba descansa até amanhã (para não surgir outra ideia no lugar ao voltar) */
    balao.fechar();
    mudarEscondidos(e => usarIdeia(e, c.id, vaga, hoje));
    router.push({ pathname: '/pedir', params: { pedido: c.pedido, vez: String(Date.now()), ...(tela === 'pessoal' ? { de: 'eu' } : {}) } });
  };
  const agoraNao = () => {
    medir('ia_cartao', { tela, caso: tipoDoCaso(c.id), acao: 'agora_nao' });
    const id = c.id;
    const tinha = escondidos?.[id];
    const lugar = `usada-${vaga}`;
    const lugarTinha = escondidos?.[lugar];
    /* fechar também deixa o lugar descansar até amanhã: senão outra ideia surgia ali na hora (Gus 21/12/2026) */
    mudarEscondidos(e => usarIdeia(e, id, vaga, hoje));
    aviso('Sugestão escondida', {
      desfazer: () =>
        mudarEscondidos(e => {
          const { [id]: _fora, [lugar]: _lugar, ...resto } = e;
          return { ...resto, ...(tinha ? { [id]: tinha } : {}), ...(lugarTinha ? { [lugar]: lugarTinha } : {}) };
        }),
    });
  };
  const corpo = (
    <>
      <Text style={[s.frase, { color: cores.texto }]}>{frase}</Text>
      <View style={s.botoes}>
        <BotaoSeda titulo={G?.botao ?? c.botao} contorno onPress={() => (setAberto(false), tocar())} rotulo={G?.plus ? 'Ver o que o Plus faz' : `${c.botao} com a Mya`} />
        <Pressable accessibilityRole="button" accessibilityLabel="Agora não. Esconder esta sugestão" onPress={() => (setAberto(false), agoraNao())} style={s.agoraNao}>
          <Text style={[s.agoraNaoTexto, { color: cores['texto-suave'] }]}>Agora não</Text>
        </Pressable>
      </View>
    </>
  );
  const pilula = G ? (
    <View style={[s.pilula, { backgroundColor: cores.superficie }]}>
      <Text style={[s.pilulaTexto, { color: cores['texto-suave'] }]}>{G.pilula}</Text>
    </View>
  ) : null;
  /* o "Ver" abre a folha curta que sobe de baixo (Gus 10/12/2026: a tela inteira ficava quase vazia): a Mya e o nome da ideia no alto,
     o fato em destaque, o que a IA faz em letra suave, o botão largo e o Agora não perto do dedo */
  const janela = (
    <FolhaSeda aberta={aberto} titulo={c.titulo} aoFechar={() => setAberto(false)} topo={<Mya tamanho={tam(40)} />}>
      {pilula ? <View style={s.pilulaNaJanela}>{pilula}</View> : null}
      <View style={s.folhaTextos}>
        <Text style={[s.folhaFato, { color: cores.texto }]}>{G ? G.frase : c.fato}</Text>
        {G ? null : <Text style={[s.folhaOferta, { color: cores['texto-suave'] }]}>{c.oferta}</Text>}
      </View>
      <View style={s.folhaBotoes}>
        <BotaoSeda titulo={G?.botao ?? c.botao} onPress={() => (setAberto(false), tocar())} rotulo={G?.plus ? 'Ver o que o Plus faz' : `${c.botao} com a Mya`} />
        <Pressable accessibilityRole="button" accessibilityLabel="Agora não. Esconder esta sugestão" onPress={() => (setAberto(false), agoraNao())} style={s.agoraNao}>
          <Text style={[s.agoraNaoTexto, { color: cores['texto-suave'] }]}>Agora não</Text>
        </Pressable>
      </View>
    </FolhaSeda>
  );
  const plus = planos ? <JanelaPlanos aberta motivo={frase} aoFechar={() => setPlanos(false)} /> : null;

  if (jeito === 'linha') {
    const curto = !G?.plus && botaoDaLinha(c.botao) !== 'Ver';
    return (
      <>
        {/* a Mya (56 px) senta por cima da borda de cima, à esquerda, e o cartão fica inteiro, sem recorte
            (Gus 10/12/2026, print 23b "B nova. Por cima"); a margem de cima abre lugar para a parte dela que sai do cartão */}
        <View style={s.linhaLugar}>
          <ContornoNeon raio={RAIO_SEDA.cartao}>
            <CartaoVidro estilo={s.linhaCartao}>
              <View style={s.linha}>
                {/* o dado e a sugestão (Gus 10/12/2026: só o dado não parecia sugestão); o dado menor, a sugestão em destaque */}
                {/* o texto sempre inteiro (Gus 10/12/2026: "não deixa os cartões de sugestões ficarem com textos incompletos"): o cartão cresce */}
                <View style={s.linhaTextos}>
                  <Text style={[s.linhaDado, { color: cores['texto-suave'] }]}>
                    {c.fato}
                  </Text>
                  <Text style={[s.linhaTexto, { color: cores.texto }]}>
                    {c.oferta}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={curto ? `${c.botao} com a Mya: ${c.oferta}` : `Ver a ideia da Mya: ${c.fato}`}
                  onPress={() => (curto ? tocar() : setAberto(true))}
                  style={[s.linhaBotao, { backgroundColor: cores.acao }]}>
                  <Text style={[s.linhaBotaoTexto, { color: cores['acao-texto'] }]}>{curto ? c.botao : 'Ver'}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Agora não. Esconder esta sugestão" onPress={agoraNao} style={s.linhaFechar}>
                  <X color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
                </Pressable>
              </View>
            </CartaoVidro>
          </ContornoNeon>
          <View pointerEvents="none" style={s.linhaMya} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Mya tamanho={MYA_NO_CARTAO} />
          </View>
        </View>
        {janela}
        {plus}
      </>
    );
  }

  if (jeito === 'pergunta') {
    const pergunta = G?.plus ? G.frase : c.pergunta;
    return (
      <>
        <PerguntaDaMya texto={pergunta} aoTocar={tocar} aoFechar={agoraNao} rotulo={G?.plus ? 'Ver o que o Plus faz' : `Mya: ${pergunta}`} />
        {plus}
      </>
    );
  }

  if (jeito === 'balao') {
    const curto = !G?.plus && c.botao.length <= 18;
    return (
      <>
        {balao.aberto ? (
          <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(160)} style={[s.balao, cantoDoBalao(balao.lado, balao.alinha), { backgroundColor: cores.superficie, borderColor: cores['mya-1'], shadowColor: modo === 'escuro' ? cores.fundo : cores.texto, shadowOpacity: modo === 'escuro' ? 0.6 : 0.12 }]}>
            <View style={s.balaoTopo}>
              <Text style={[s.balaoRotulo, { color: cores['texto-suave'] }]}>{c.titulo}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Fechar o balão da Mya" onPress={balao.fechar} hitSlop={8} style={s.balaoFechar}>
                <X color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
              </Pressable>
            </View>
            <Text style={[s.balaoTexto, { color: cores.texto }]}>{frase}</Text>
            <View style={s.balaoBotoes}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={G?.plus ? 'Ver o que o Plus faz' : curto ? `${c.botao} com a Mya` : `Ver a ideia da Mya: ${c.fato}`}
                onPress={() => (G?.plus || curto ? tocar() : setAberto(true))}
                style={[s.balaoBotao, { backgroundColor: cores.acao }]}>
                <Text style={[s.balaoBotaoTexto, { color: cores['acao-texto'] }]}>{G?.plus ? G.botao : curto ? c.botao : 'Ver'}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Agora não. Esconder esta sugestão" onPress={agoraNao} style={[s.balaoBotao, s.balaoContorno, { borderColor: cores.borda }]}>
                <Text style={[s.balaoBotaoTexto, { color: cores.texto }]}>Agora não</Text>
              </Pressable>
            </View>
            {/* a pontinha do balão, apontando para a Mya */}
            <View style={[s.balaoPonta, pontaDoBalao(balao.lado, balao.alinha), { backgroundColor: cores.superficie, borderColor: cores['mya-1'] }]} />
          </Animated.View>
        ) : null}
        {janela}
        {plus}
      </>
    );
  }

  if (jeito === 'faixa')
    return (
      <>
        <Pressable accessibilityRole="button" accessibilityLabel={`Sugestão da Mya: ${c.fato}`} onPress={() => setAberto(true)}>
          <CartaoVidro>
            <View style={s.faixa}>
              <MarcaIA tamanho={18} />
              <View style={s.faixaTextos}>
                <Text style={[s.faixaRotulo, { color: cores['texto-suave'] }]}>IDEIA DA MYA</Text>
                <Text style={[s.faixaTexto, { color: cores.texto }]}>
                  {c.fato}
                </Text>
              </View>
              <ChevronRight color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
            </View>
          </CartaoVidro>
        </Pressable>
        {janela}
        {plus}
      </>
    );

  if (jeito === 'bolha')
    return (
      <>
        <View pointerEvents="box-none" style={s.bolhaLugar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`A Mya tem uma ideia: ${c.fato}`}
            onPress={() => setAberto(true)}
            style={[s.bolha, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
            <MarcaIA tamanho={16} />
            <Text style={[s.bolhaTexto, { color: cores.texto }]}>
              {c.titulo}
            </Text>
            <ChevronRight color={cores['texto-suave']} size={tam(16)} strokeWidth={2} />
          </Pressable>
        </View>
        {janela}
        {plus}
      </>
    );

  return (
    <>
      <CartaoVidro>
        <View style={s.topo}>
          <MarcaIA tamanho={20} />
          <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
            {c.titulo}
          </Text>
          {pilula}
        </View>
        {corpo}
      </CartaoVidro>
      {plus}
    </>
  );
}

/* a Mya é arrastável (DEC-M-098): o balão aponta para o lado dela e se alinha pelo alto ou pelo pé, conforme a altura em que ela está */
function cantoDoBalao(lado: 'dir' | 'esq', alinha: 'cima' | 'baixo') {
  const r = tam(8);
  if (lado === 'dir') return alinha === 'cima' ? { borderTopRightRadius: r } : { borderBottomRightRadius: r };
  return alinha === 'cima' ? { borderTopLeftRadius: r } : { borderBottomLeftRadius: r };
}
function pontaDoBalao(lado: 'dir' | 'esq', alinha: 'cima' | 'baixo') {
  const altura = alinha === 'cima' ? { top: tam(18) } : { bottom: tam(18) };
  return lado === 'dir'
    ? { ...altura, right: -tam(7), transform: [{ rotate: '45deg' }] }
    : { ...altura, left: -tam(7), transform: [{ rotate: '-135deg' }] };
}

const s = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  titulo: { flex: 1, fontSize: tam(18), fontFamily: FONTE.media },
  pilula: { borderRadius: RAIO_SEDA.pilula, paddingHorizontal: ESPACO_SEDA[3], paddingVertical: tam(4) },
  pilulaTexto: { fontSize: tam(13), fontFamily: FONTE.media },
  frase: { marginTop: ESPACO_SEDA[3], fontSize: tam(16), lineHeight: tam(23), fontFamily: FONTE.regular },
  botoes: { marginTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[1] },
  agoraNao: { minHeight: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  agoraNaoTexto: { fontSize: tam(15), fontFamily: FONTE.media },
  pilulaNaJanela: { alignItems: 'flex-start' },
  folhaTextos: { gap: ESPACO_SEDA[2] },
  folhaFato: { fontSize: tam(18), lineHeight: tam(25), fontFamily: FONTE.media },
  folhaOferta: { fontSize: tam(16), lineHeight: tam(23), fontFamily: FONTE.regular },
  folhaBotoes: { gap: ESPACO_SEDA[1] },
  faixa: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  faixaTextos: { flex: 1, gap: tam(2) },
  faixaRotulo: { fontSize: tam(12), letterSpacing: 1.2, fontFamily: FONTE.media },
  faixaTexto: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  bolhaLugar: { position: 'absolute', left: 0, right: 0, bottom: tam(200), alignItems: 'center' },
  bolha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ESPACO_SEDA[2],
    minHeight: ESPACO_SEDA.toque,
    maxWidth: '86%',
    paddingHorizontal: ESPACO_SEDA[4],
    borderRadius: RAIO_SEDA.pilula,
    borderWidth: 1,
  },
  perguntaCartao: { borderRadius: RAIO_SEDA.cartao, paddingVertical: ESPACO_SEDA[1], paddingLeft: ESPACO_SEDA[3] },
  pergunta: { flexDirection: 'row', alignItems: 'center' },
  perguntaToque: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], minHeight: ESPACO_SEDA.toque },
  perguntaTexto: { flex: 1, fontFamily: FONTE.regular, fontSize: tam(15), lineHeight: tam(20) },
  perguntaFechar: { width: ESPACO_SEDA.toque, height: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  linhaLugar: { marginTop: MYA_ACIMA },
  linhaMya: { position: 'absolute', top: -MYA_ACIMA, left: tam(46) - MYA_NO_CARTAO / 2 },
  /* o mesmo espaço em cima e embaixo (Gus 10/12/2026): o de cima já deixa o texto começar abaixo da Mya */
  linhaCartao: { paddingVertical: ESPACO_SEDA[4] },
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], marginRight: -ESPACO_SEDA[3] },
  linhaTextos: { flex: 1, gap: tam(2) },
  linhaDado: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular },
  linhaTexto: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.media },
  linhaBotao: { minHeight: ESPACO_SEDA.toque, minWidth: ESPACO_SEDA.toque, paddingHorizontal: ESPACO_SEDA[4], borderRadius: RAIO_SEDA.pilula, alignItems: 'center', justifyContent: 'center' },
  linhaBotaoTexto: { fontSize: tam(15), fontFamily: FONTE.semi },
  linhaFechar: { width: ESPACO_SEDA.toque, height: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  /* o balão: opaco (o texto de trás não aparece), contorno fino na cor da Mya e uma sombra curta; a ponta e o canto mais fechado ficam
     do lado da Mya (cantoDoBalao e pontaDoBalao) */
  balao: {
    borderWidth: 1,
    borderRadius: RAIO_SEDA.cartao,
    padding: ESPACO_SEDA[6],
    paddingTop: ESPACO_SEDA[5],
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  /* o rótulo na linha do X; o X fica no canto, com o toque de 44 px sem empurrar o texto */
  balaoTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[2], minHeight: tam(20) },
  balaoRotulo: { flex: 1, fontSize: tam(13), lineHeight: tam(18), letterSpacing: 0.2, fontFamily: FONTE.media },
  balaoFechar: { width: ESPACO_SEDA.toque, height: ESPACO_SEDA.toque, marginVertical: -ESPACO_SEDA[3], marginRight: -ESPACO_SEDA[3], alignItems: 'center', justifyContent: 'center' },
  balaoTexto: { marginTop: ESPACO_SEDA[2], fontSize: tam(16), lineHeight: tam(23), fontFamily: FONTE.regular },
  balaoBotoes: { flexDirection: 'row', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[5] },
  balaoBotao: { flexGrow: 1, minHeight: ESPACO_SEDA.toque, paddingHorizontal: ESPACO_SEDA[4], borderRadius: RAIO_SEDA.pilula, alignItems: 'center', justifyContent: 'center' },
  balaoContorno: { borderWidth: 1 },
  balaoBotaoTexto: { fontSize: tam(15), fontFamily: FONTE.semi },
  balaoPonta: { position: 'absolute', width: tam(12), height: tam(12), borderTopWidth: 1, borderRightWidth: 1, borderTopRightRadius: tam(3) },
  bolhaTexto: { flexShrink: 1, fontSize: tam(15), fontFamily: FONTE.media },
});
