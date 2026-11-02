/* O painel de Eu (o desenho aprovado do app novo, com a identidade Ticto): a capa preta com três anéis, um dentro do outro
   (Hábitos: quantos dos seus já estão feitos; Mover: corrida e treino; Dormir: a última noite), depois um cartão por hábito, dois
   por fileira, com o número grande e o toque do dia (+ copo, a carinha do humor, ▶ para estudar, respirar e lutar, ✓ no do seu
   jeito), e a Constância: os últimos 21 dias com algum registro e a sequência. Anel ou cartão sem hábito não aparece.
   Os anéis enchem ao abrir, como no app Fitness do iPhone (ArcoQueEnche). */
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Stop } from 'react-native-svg';
import { CalendarCheck, Check, Play, Plus } from 'lucide-react-native';

import { ArcoQueEnche, Barra, Capa, Cartao, CartaoNovo, Cartoes, CORES_DO_CARTAO, FundoBrilho, Icone, Texto, useAviso, type AcaoDoCartao } from '@/components/ui';
import { useHabitos } from '@/dados/habitos';
import { cfgDe, doDia, num, podeMarcar, type Ctx, type Habito } from '@/dados/regras/habitos';
import { AGUA, aguaDoDia, ml } from '@/dados/regras/habitos/agua';
import { HUMORES } from '@/dados/regras/habitos/humor';
import { noite } from '@/dados/regras/habitos/sono';
import { economia } from '@/dados/regras/habitos/parar';
import { cfgJejum } from '@/dados/regras/habitos/jejum';
import { noAlvo, progresso, rotuloDoAnel } from '@/dados/regras/habitos/progresso';
import { ICONE_HUMOR, IconeHabito } from './IconeHabito';
import { CartaoNotas } from './CartaoNotas';
import { CartaoTarefas } from './CartaoTarefas';
import { CartaoDinheiro } from './CartaoDinheiro';
import { brl, curto, deYmd, somarDias } from '@/lib/datas';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { corDoHabito, degradeDe, type Cor } from '@/tema/tokens';

const MOVER = ['run', 'gym'];
/* os que o anel abre (o primeiro de Mover e o sono) não ganham cartão; o segundo de Mover (o treino de quem também corre) ganha,
   senão ficaria sem lugar para abrir */
const doAnel = (ativos: Habito[]) => new Set([ativos.find(g => MOVER.includes(g.kind))?.id, ativos.find(g => g.kind === 'sleep')?.id]);
const horas = (h: number) => `${Math.floor(h)}h${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

type Props = { ativos: Habito[]; c: Ctx; aoAbrir: (id: string) => void; aoRespirar: (g: Habito) => void; aoLutar: (g: Habito) => void; abaixoDaCapa?: ReactNode; aoNovo?: () => void; dinheiro?: boolean };

export function PainelEu({ ativos, c, aoAbrir, aoRespirar, aoLutar, abaixoDaCapa, aoNovo, dinheiro }: Props) {
  const anel = doAnel(ativos),
    nosAneis = (g: Habito) => anel.has(g.id);
  return (
    <>
      <Aneis ativos={ativos} c={c} aoAbrir={aoAbrir} />
      {/* os atalhos da seção, logo abaixo do primeiro cartão (Gus 02/11) */}
      {abaixoDaCapa ? <View className="mt-3">{abaixoDaCapa}</View> : null}
      {/* os primeiros cartões são o das suas anotações (Gus 31/10) e o das suas tarefas de hoje (Gus 01/11: tarefa em cartão,
          não em anel); os hábitos vêm depois, nas cores seguintes */}
      <Cartoes>
        <CartaoNotas cor={COR_CARTAO[0]} />
        <CartaoTarefas cor={COR_CARTAO[1]} />
        {/* o seu dinheiro (Gus 02/11): quanto falta pagar e a próxima conta; com Dinheiro desligado, não aparece */}
        {dinheiro ? <CartaoDinheiro cor={COR_CARTAO[2]} largo={!ativos.some(g => !nosAneis(g))} /> : null}
          {ativos
            .filter(g => !nosAneis(g))
            .map((g, i, xs) => (
              <CartaoHabito
                key={g.id}
                largo={(xs.length + (dinheiro ? 1 : 0)) % 2 === 1 && i === xs.length - 1}
                g={g}
                c={c}
                cor={corDoHabito(g.cfg?.cor) ?? COR_CARTAO[(i + (dinheiro ? 3 : 2)) % COR_CARTAO.length]}
                aoAbrir={() => aoAbrir(g.id)} aoRespirar={() => aoRespirar(g)} aoLutar={() => aoLutar(g)} />
            ))}
        {/* no fim dos cartões, o Adicionar hábito (Gus 02/11, como o Adicionar cômodo da Casa), na fileira toda: ao lado de um
            cartão ele esticava até a altura dele e virava uma caixa vazia */}
        {aoNovo ? <CartaoNovo titulo="Adicionar hábito" aoTocar={aoNovo} largo /> : null}
      </Cartoes>
      <Constancia ativos={ativos} c={c} />
    </>
  );
}

/* os três anéis, na capa: as cores do gráfico do tema aberto (a capa é clara no claro e escura no escuro desde o Suave) */
function Aneis({ ativos, c, aoAbrir }: { ativos: Habito[]; c: Ctx; aoAbrir: (id: string) => void }) {
  const { cores: k } = useTema();
  /* no alvo: o que bateu o alvo do período (o estudo em 0 de 2h não conta como feito) */
  const feitos = ativos.filter(g => noAlvo(g, c)).length;
  const mov = ativos.filter(g => MOVER.includes(g.kind));
  const dorme = ativos.find(g => g.kind === 'sleep');
  const linhas: { id?: string; nome: string; valor: string; per?: string; pct: number; cor: string; deg: Cor }[] = [
    { nome: 'Hábitos', valor: `${feitos} de ${ativos.length}`, per: 'no alvo', pct: ativos.length ? feitos / ativos.length : 0, cor: k['grafico-3'], deg: 'grafico-1' },
  ];
  if (mov.length) {
    const P = mov.map(g => progresso(g, c)),
      r = rotuloDoAnel(mov[0], P[0]);
    linhas.push({ id: mov[0].id, nome: 'Mover', valor: r.rot, per: r.per, pct: P.reduce((s, p) => s + Math.min(1, p.pct), 0) / P.length, cor: k['grafico-2'], deg: 'grafico-2' });
  }
  if (dorme) {
    const n = [doDia(dorme, c), doDia(dorme, c, somarDias(c.hoje, -1))].find(Boolean);
    const h = n ? noite(n).h : 0;
    linhas.push({
      id: dorme.id,
      nome: 'Dormir',
      valor: n ? horas(h) : 'sem registro',
      per: n ? `alvo ${horas(num(dorme.target))}` : '',
      pct: h / (num(dorme.target) || 8),
      cor: k['grafico-1'],
      deg: 'grafico-3',
    });
  }
  /* com um anel só (sem Mover e Dormir), a capa fica mais baixa */
  const T = linhas.length > 1 ? 128 : 108,
    w = 11;
  return (
    <Capa className="mb-3">
      <View className="flex-row items-center gap-5">
        <View accessible accessibilityRole="image" accessibilityLabel={linhas.map(l => `${l.nome}: ${l.valor}`).join(', ')}>
          <Svg width={T} height={T} viewBox={`0 0 ${T} ${T}`}>
            {linhas.map((l, i) => {
              const r = T / 2 - w / 2 - i * (w + 4),
                p = Math.max(0, Math.min(1, l.pct));
              return (
                <G key={l.nome}>
                  <Defs>
                    <LinearGradient id={`anel${i}`} x1="0" y1="0" x2="1" y2="1">
                      <Stop offset="0" stopColor={degradeDe(k, l.deg)[0]} />
                      <Stop offset="1" stopColor={degradeDe(k, l.deg)[1]} />
                    </LinearGradient>
                  </Defs>
                  <Circle cx={T / 2} cy={T / 2} r={r} fill="none" stroke={l.cor} strokeOpacity={0.22} strokeWidth={w} />
                  {p > 0 ? (
                    <ArcoQueEnche c={T / 2} r={r} pct={p} stroke={`url(#anel${i})`} largura={w} />
                  ) : null}
                </G>
              );
            })}
          </Svg>
          {/* no centro, o número dos hábitos no alvo (o anel de fora); com os três anéis o vão do meio é pequeno (46 px), então o
             número desce de tamanho para ficar com folga dentro do anel de dentro */}
          <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
            <Texto estilo={linhas.length < 3 ? 'numero' : `${feitos}/${ativos.length}`.length > 4 ? 'corpo' : 'titulo'} className="font-regular text-capa-texto">
              {`${feitos}/${ativos.length}`}
            </Texto>
          </View>
        </View>
        <View className="flex-1 gap-3">
          {linhas.map(l => (
            <Pressable
              key={l.nome}
              disabled={!l.id}
              onPress={() => l.id && aoAbrir(l.id)}
              accessibilityRole={l.id ? 'button' : undefined}
              accessibilityLabel={`${l.nome}: ${l.valor}${l.per ? `, ${l.per}` : ''}`}
              className="active:opacity-70">
              {/* a cor do anel vai na bolinha (3:1), e o nome fica em cinza (4,5:1): letra de 13 px na cor do gráfico não passa no AA */}
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full" style={{ backgroundColor: l.cor }} />
                <Texto estilo="rotulo" tom="suave">
                  {l.nome}
                </Texto>
              </View>
              {/* o valor em todas as linhas, também nos Hábitos (o centro do anel é pequeno e "no alvo" sozinho não dizia
                  quanto; curadoria 01/11) */}
              {/* o valor em 20 px (28 px quando é a única linha, para não sobrar vazio ao lado do anel) e a legenda em 15 px
                  (antes 16 e 13, Gus 01/11); sem numberOfLines, para nunca cortar a palavra com "…": se faltar espaço, quebra a linha */}
              <Texto estilo={linhas.length > 1 ? 'titulo' : 'numero'} className="mt-0.5 text-capa-texto">
                {l.valor}
              </Texto>
              {l.per ? (
                <Texto estilo="detalhe" tom="suave">
                  {l.per}
                </Texto>
              ) : null}
            </Pressable>
          ))}
        </View>
      </View>
    </Capa>
  );
}

/* as cores dos cartões, na ordem dos anéis (as do gráfico, que seguem a paleta): cada hábito com a sua, o fundo num véu dela */
const COR_CARTAO = CORES_DO_CARTAO;

/* um cartão por hábito: o nome, o número grande e o toque do dia no canto, na cor do cartão */
/* largo: o último quando sobra sozinho na fileira ocupa a largura toda (com um hábito só, a metade da direita ficava vazia) */
function CartaoHabito({ g, c, cor, largo, aoAbrir, aoRespirar, aoLutar }: { g: Habito; c: Ctx; cor: Cor; largo?: boolean; aoAbrir: () => void; aoRespirar: () => void; aoLutar: () => void }) {
  const { cores } = useTema();
  const { marcar, definirDia } = useHabitos();
  const aviso = useAviso();
  const P = progresso(g, c),
    R = rotuloDoAnel(g, P),
    pode = podeMarcar(g, c);
  const tocar = (r: { texto: string; desfazer?: () => void }) => r.texto && aviso(r.texto, r.desfazer ? { desfazer: r.desfazer } : undefined);

  let num1 = P.val,
    num2 = P.de ? `de ${P.de}` : '',
    acao: AcaoDoCartao | null = null,
    detalhe: string | undefined,
    baixo: React.ReactNode = <Barra pct={P.pct} rotulo={R.aria} cor={cor} />;

  if (g.kind === 'water') {
    const cup = num(cfgDe(g, AGUA).cup) || 250,
      tem = aguaDoDia(g, c),
      alvo = Math.max(1, Math.round(num(g.target) / cup)),
      copos = Math.round(tem / cup);
    num1 = String(copos);
    num2 = `de ${alvo} copos`;
    if (pode) acao = { icone: Plus, rot: `Tomei um copo de ${ml(cup)}`, fn: () => aviso(`${ml(tem + cup)} de água hoje`, { desfazer: definirDia(g, tem + cup) }) };
    baixo = (
      <View className="flex-row gap-1" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: Math.min(alvo, 12) }, (_, i) => (
          <View key={i} className={cn('h-2 flex-1 rounded-full', i >= copos && 'bg-muted')} style={i < copos ? { backgroundColor: cores[cor] } : undefined} />
        ))}
      </View>
    );
  } else if (g.kind === 'mood') {
    const hoje = doDia(g, c)?.amount;
    num1 = '';
    num2 = hoje ? (HUMORES.find(h => h[0] === hoje)?.[2] ?? '') : 'Como você está?';
    baixo = (
      <View className="flex-row justify-between" accessibilityRole="radiogroup" accessibilityLabel="Como você está hoje">
        {HUMORES.map(([n, , nome]) => (
          <Pressable
            key={n}
            disabled={!pode}
            accessibilityRole="radio"
            accessibilityState={{ selected: hoje === n }}
            accessibilityLabel={nome}
            onPress={() => aviso(`Humor de hoje: ${nome.toLowerCase()}`, { desfazer: definirDia(g, n) })}
            hitSlop={4}
            className="h-[24px] w-[24px] items-center justify-center rounded-full"
            style={hoje === n ? { backgroundColor: cores[cor] } : undefined}>
            <Icone icone={ICONE_HUMOR[n]} tamanho={20} cor={hoje === n ? 'primary-foreground' : hoje ? 'muted-foreground' : 'foreground'} />
          </Pressable>
        ))}
      </View>
    );
  } else if (g.kind === 'quit') {
    /* parar de…: os dias sem, grandes; embaixo, o que deixou de gastar e a barra até o alvo */
    const E = economia(g, c);
    num1 = String(P.cur);
    num2 = P.cur === 1 ? 'dia sem' : 'dias sem';
    if (E) detalhe = `${brl(E.total)} no bolso`;
  } else if (pode && g.kind === 'count') acao = { icone: Plus, rot: `Somar 1 em ${g.title}`, fn: () => tocar(marcar(g)) };
  else if (pode && g.kind === 'habit') {
    const fez = !!doDia(g, c);
    acao = { icone: Check, rot: fez ? `Desfazer o de hoje em ${g.title}` : `Fiz hoje: ${g.title}`, fn: () => tocar(marcar(g)) };
  } else if (pode && g.kind === 'calm') acao = { icone: Play, rot: 'Respirar agora', fn: aoRespirar };
  else if (pode && g.kind === 'fight') acao = { icone: Play, rot: 'Começar os rounds', fn: aoLutar };
  else if (pode && g.kind === 'study') acao = { icone: Play, rot: 'Estudar agora', fn: aoAbrir };
  else if (pode && g.kind === 'fast' && !cfgJejum(g).on) acao = { icone: Play, rot: 'Começar o jejum', fn: aoAbrir };
  /* os outros (leitura, corrida, treino, sono, dieta…) ganham o + no mesmo lugar, que abre o registro de hoje: todo cartão
     mostra onde se registra, sempre no mesmo canto (curadoria de 26/10) */
  else if (pode && g.kind !== 'fast') acao = { icone: Plus, rot: `Registrar hoje: ${g.title}`, fn: aoAbrir };

  return (
    <Cartao
      nome={g.title}
      simbolo={<IconeHabito kind={g.kind} tamanho={16} cor={cor} />}
      cor={cor}
      numero={num1 || undefined}
      unidade={num2 || undefined}
      detalhe={detalhe}
      baixo={baixo}
      acao={acao}
      largo={largo}
      aoTocar={aoAbrir}
      aria={`${g.title}: ${R.aria}`}
    />
  );
}

/* a Constância: as 3 últimas semanas, uma por linha, de segunda a domingo, com a data da segunda à esquerda
   (como em Tarefas › Mês); um ponto por dia, cheio quando você registrou algum hábito, e a sequência */
function Constancia({ ativos, c }: { ativos: Habito[]; c: Ctx }) {
  const { cores } = useTema();
  const ids = new Set(c.habitos.filter(g => g.kind !== 'quit').map(g => g.id));
  const dias = new Set(c.entradas.filter(e => e.user_id === c.eu && ids.has(e.goal_id)).map(e => e.on_day));
  if (!ativos.length) return null; // sem registro ainda, fica à vista com "Comece hoje" (Gus 02/11)
  const seg = somarDias(c.hoje, -((deYmd(c.hoje).getDay() + 6) % 7));
  const semanas = [-14, -7, 0].map(o => somarDias(seg, o));
  let seq = 0;
  for (let d = dias.has(c.hoje) ? c.hoje : somarDias(c.hoje, -1); dias.has(d); d = somarDias(d, -1)) seq++;
  const n = semanas.flatMap(s0 => Array.from({ length: 7 }, (_, i) => somarDias(s0, i))).filter(d => d <= c.hoje && dias.has(d)).length;
  return (
    <Cartoes>
      <Cartao
        largo
        nome="Constância"
        icone={CalendarCheck}
        numero={seq ? String(seq) : undefined}
        unidade={seq ? (seq === 1 ? 'dia seguido' : 'dias seguidos') : 'Comece hoje'}
        aria={`Constância: ${n} dias com registro nas últimas 3 semanas. Sequência de ${seq} dias.`}
        baixo={
      <View className="gap-2">
        {/* as iniciais de segunda a domingo; a coluna de hoje em destaque */}
        <View className="flex-row" importantForAccessibility="no-hide-descendants">
          <View className="w-12" />
          {'STQQSSD'.split('').map((l, i) => (
            <Texto key={i} estilo="rotulo" tom={somarDias(seg, i) === c.hoje ? 'normal' : 'suave'} className={cn('flex-1 text-center', somarDias(seg, i) === c.hoje && 'font-semi')}>
              {l}
            </Texto>
          ))}
        </View>
        {/* um ponto por dia: cheio no degradê da marca quando teve registro; hoje ganha o anel na cor de destaque; os dias que ainda não chegaram ficam só no contorno */}
        {semanas.map(s0 => (
          <View key={s0} className="flex-row items-center">
            <Texto estilo="rotulo" tom="suave" className="w-12">
              {curto(s0)}
            </Texto>
            {Array.from({ length: 7 }, (_, i) => somarDias(s0, i)).map(d => (
              <View key={d} className="flex-1 items-center">
                <View className={cn('h-8 w-8 items-center justify-center rounded-full', d === c.hoje && 'border-2 border-primary')}>
                  <View
                    className={cn(
                      'overflow-hidden rounded-full',
                      d === c.hoje ? 'h-5 w-5' : 'h-6 w-6',
                      d > c.hoje ? 'border border-border' : !dias.has(d) && 'bg-muted',
                    )}>
                    {dias.has(d) ? <FundoBrilho de={degradeDe(cores, 'grafico-1')} /> : null}
                  </View>
                </View>
              </View>
            ))}
          </View>
        ))}
      </View>
        }
      />
    </Cartoes>
  );
}
