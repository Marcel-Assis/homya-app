/* O painel de Eu (o desenho aprovado do app novo, com a identidade Ticto): a capa preta com três anéis, um dentro do outro
   (Hábitos: quantos dos seus já estão feitos; Mover: corrida e treino; Dormir: a última noite), depois um cartão por hábito, dois
   por fileira, com o número grande e o toque do dia (+ copo, a carinha do humor, ▶ para estudar, respirar e lutar, ✓ no do seu
   jeito), e a Constância: os últimos 21 dias com algum registro e a sequência. Anel ou cartão sem hábito não aparece.
   Os anéis enchem ao abrir, como no app Fitness do iPhone (ArcoQueEnche). */
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Stop } from 'react-native-svg';
import { Check, Play, Plus } from 'lucide-react-native';

import { ArcoQueEnche, Barra, Capa, FioDoAlto, FundoBrilho, Icone, Texto, useAviso } from '@/components/ui';
import { useHabitos } from '@/dados/habitos';
import { cfgDe, doDia, num, podeMarcar, type Ctx, type Habito } from '@/dados/regras/habitos';
import { AGUA, aguaDoDia, ml } from '@/dados/regras/habitos/agua';
import { HUMORES } from '@/dados/regras/habitos/humor';
import { noite } from '@/dados/regras/habitos/sono';
import { economia } from '@/dados/regras/habitos/parar';
import { cfgJejum } from '@/dados/regras/habitos/jejum';
import { noAlvo, progresso, rotuloDoAnel } from '@/dados/regras/habitos/progresso';
import { ICONE_HUMOR, IconeHabito } from './IconeHabito';
import { brl, curto, deYmd, somarDias } from '@/lib/datas';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { coresDe, degradeDe, type Cor } from '@/tema/tokens';

const MOVER = ['run', 'gym'];
/* os que o anel abre (o primeiro de Mover e o sono) não ganham cartão; o segundo de Mover (o treino de quem também corre) ganha,
   senão ficaria sem lugar para abrir */
const doAnel = (ativos: Habito[]) => new Set([ativos.find(g => MOVER.includes(g.kind))?.id, ativos.find(g => g.kind === 'sleep')?.id]);
const horas = (h: number) => `${Math.floor(h)}h${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

type Props = { ativos: Habito[]; c: Ctx; aoAbrir: (id: string) => void; aoRespirar: (g: Habito) => void; aoLutar: (g: Habito) => void };

export function PainelEu({ ativos, c, aoAbrir, aoRespirar, aoLutar }: Props) {
  const anel = doAnel(ativos),
    nosAneis = (g: Habito) => anel.has(g.id);
  return (
    <>
      <Aneis ativos={ativos} c={c} aoAbrir={aoAbrir} />
      {ativos.some(g => !nosAneis(g)) ? (
        <View className="mb-3 flex-row flex-wrap justify-between gap-y-3">
          {ativos
            .filter(g => !nosAneis(g))
            .map((g, i, xs) => (
              <Cartao
                key={g.id}
                largo={xs.length % 2 === 1 && i === xs.length - 1}
                g={g}
                c={c}
                cor={COR_CARTAO[i % COR_CARTAO.length]}
                aoAbrir={() => aoAbrir(g.id)} aoRespirar={() => aoRespirar(g)} aoLutar={() => aoLutar(g)} />
            ))}
        </View>
      ) : null}
      <Constancia ativos={ativos} c={c} />
    </>
  );
}

/* os três anéis, na capa: cores dos gráficos do tema escuro (a capa é preta nos dois temas) */
function Aneis({ ativos, c, aoAbrir }: { ativos: Habito[]; c: Ctx; aoAbrir: (id: string) => void }) {
  const { paleta, temaCor } = useTema();
  const k = coresDe('escuro', paleta, 'off', temaCor);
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
        <View className="flex-1 gap-2.5">
          {linhas.map(l => (
            <Pressable
              key={l.nome}
              disabled={!l.id}
              onPress={() => l.id && aoAbrir(l.id)}
              accessibilityRole={l.id ? 'button' : undefined}
              accessibilityLabel={`${l.nome}: ${l.valor}${l.per ? `, ${l.per}` : ''}`}
              className="active:opacity-70">
              <Texto estilo="rotulo" style={{ color: l.cor }}>
                {l.nome}
              </Texto>
              {/* o valor dos Hábitos já está no centro do anel: aqui, só o nome e o "no alvo" */}
              {l.id ? (
                <Texto estilo="botao" className="text-capa-texto" numberOfLines={1}>
                  {l.valor}
                </Texto>
              ) : null}
              {l.per ? (
                <Texto estilo="detalhe" className="text-rotulo text-capa-texto opacity-60" numberOfLines={1}>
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
const COR_CARTAO: Cor[] = ['grafico-1', 'grafico-2', 'grafico-3', 'grafico-4'];

/* um cartão por hábito: o nome, o número grande e o toque do dia no canto, na cor do cartão */
/* largo: o último quando sobra sozinho na fileira ocupa a largura toda (com um hábito só, a metade da direita ficava vazia) */
function Cartao({ g, c, cor, largo, aoAbrir, aoRespirar, aoLutar }: { g: Habito; c: Ctx; cor: Cor; largo?: boolean; aoAbrir: () => void; aoRespirar: () => void; aoLutar: () => void }) {
  const { cores } = useTema();
  const { marcar, definirDia } = useHabitos();
  const aviso = useAviso();
  const P = progresso(g, c),
    R = rotuloDoAnel(g, P),
    pode = podeMarcar(g, c);
  const tocar = (r: { texto: string; desfazer?: () => void }) => r.texto && aviso(r.texto, r.desfazer ? { desfazer: r.desfazer } : undefined);

  let num1 = P.val,
    num2 = P.de ? `de ${P.de}` : '',
    acao: { icone: typeof Plus; rot: string; fn: () => void } | null = null,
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
    baixo = (
      <View className="gap-1.5">
        {E ? (
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {`${brl(E.total)} no bolso`}
          </Texto>
        ) : null}
        <Barra pct={P.pct} rotulo={R.aria} cor={cor} />
      </View>
    );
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
    <Pressable
      onPress={aoAbrir}
      accessibilityRole="button"
      accessibilityLabel={`${g.title}: ${R.aria}`}
      className={cn('min-h-[132px] justify-between overflow-hidden rounded-lg border border-border bg-card p-4 active:opacity-80', largo ? 'w-full' : 'w-[48.5%]')}>
      {/* a cor do cartão: a linha de degradê no alto, o ícone, o número e o botão do toque */}
      <FioDoAlto de={degradeDe(cores, cor)} />
      <View>
        <View className="flex-row items-center gap-2">
          <IconeHabito kind={g.kind} tamanho={16} cor={cor} />
          <Texto estilo="detalhe" className="flex-1 font-semi" numberOfLines={1}>
            {g.title}
          </Texto>
        </View>
        <View className="mt-2 flex-row items-start gap-2">
          <Texto className="flex-1" numberOfLines={3}>
            {num1 ? (
              <Texto estilo="numero" style={{ color: cores[cor] }}>
                {num1}
              </Texto>
            ) : null}
            {num2 ? (
              <Texto estilo="detalhe" tom="suave">
                {num1 ? ` ${num2}` : num2}
              </Texto>
            ) : null}
          </Texto>
          {acao ? (
            <Pressable
              onPress={acao.fn}
              accessibilityRole="button"
              accessibilityLabel={acao.rot}
              hitSlop={8}
              className="-mr-1 h-10 w-10 items-center justify-center overflow-hidden rounded-full active:opacity-80">
              <FundoBrilho de={degradeDe(cores, cor)} />
              <View>
                <Icone icone={acao.icone} tamanho={18} cor="primary-foreground" />
              </View>
            </Pressable>
          ) : null}
        </View>
      </View>
      <View className="mt-3">{baixo}</View>
    </Pressable>
  );
}

/* a Constância: as 3 últimas semanas, uma por linha, de segunda a domingo, com a data da segunda à esquerda
   (como em Tarefas › Mês); um ponto por dia, cheio quando você registrou algum hábito, e a sequência */
function Constancia({ ativos, c }: { ativos: Habito[]; c: Ctx }) {
  const { cores } = useTema();
  const ids = new Set(c.habitos.filter(g => g.kind !== 'quit').map(g => g.id));
  const dias = new Set(c.entradas.filter(e => e.user_id === c.eu && ids.has(e.goal_id)).map(e => e.on_day));
  if (!ativos.length || !dias.size) return null;
  const seg = somarDias(c.hoje, -((deYmd(c.hoje).getDay() + 6) % 7));
  const semanas = [-14, -7, 0].map(o => somarDias(seg, o));
  let seq = 0;
  for (let d = dias.has(c.hoje) ? c.hoje : somarDias(c.hoje, -1); dias.has(d); d = somarDias(d, -1)) seq++;
  const n = semanas.flatMap(s0 => Array.from({ length: 7 }, (_, i) => somarDias(s0, i))).filter(d => d <= c.hoje && dias.has(d)).length;
  return (
    <View
      className="mb-6 overflow-hidden rounded-lg border border-border bg-card p-4"
      accessible
      accessibilityLabel={`Constância: ${n} dias com registro nas últimas 3 semanas. Sequência de ${seq} dias.`}>
      <FioDoAlto de={degradeDe(cores, 'grafico-1')} />
      <View className="mb-3 flex-row items-baseline justify-between">
        <Texto estilo="detalhe" className="font-semi">
          Constância
        </Texto>
        <Texto estilo="detalhe" tom="suave">
          {seq ? `sequência de ${seq} ${seq === 1 ? 'dia' : 'dias'}` : 'comece hoje'}
        </Texto>
      </View>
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
    </View>
  );
}
