/* A linha de um hábito (goalRow do PWA): à esquerda o círculo de marcar (o hábito do seu jeito, "Fiz hoje") ou o anel pequeno do
   progresso; o nome e uma linha de detalhe (o que falta, ou pausado/conquistado; o cadeado "só eu" quando é só seu); à direita,
   o toque do dia quando há um (+ copo, +1, Respirar, Lutar). Tocar no nome abre a janela do hábito. */
import { Pressable, View } from 'react-native';
import { Check } from 'lucide-react-native';

import { Anel, Icone, Texto, useAviso } from '@/components/ui';
import { useHabitos } from '@/dados/habitos';
import { doDia, num, podeMarcar, type Ctx, type Habito } from '@/dados/regras/habitos';
import { progresso } from '@/dados/regras/habitos/progresso';
import { aguaDoDia, AGUA, ml } from '@/dados/regras/habitos/agua';
import { cfgDe } from '@/dados/regras/habitos';
import { emojiDe } from '@/dados/regras/habitos/tipos';
import { cn } from '@/lib/cn';

type Props = { g: Habito; c: Ctx; rapido?: boolean; aoAbrir: () => void; aoRespirar?: () => void; aoLutar?: () => void };

export function LinhaHabito({ g, c, rapido, aoAbrir, aoRespirar, aoLutar }: Props) {
  const { marcar, definirDia } = useHabitos();
  const aviso = useAviso();
  const P = progresso(g, c),
    vivo = g.status === 'active',
    pode = rapido && vivo && podeMarcar(g, c);
  const fezHoje = g.kind === 'habit' && (!!doDia(g, c) || P.log.some(r => r.tarefa && r.dia === c.hoje && r.uid === c.eu));
  const st = g.status === 'paused' ? 'pausado' : g.status === 'done' ? 'conquistado' : P.falta || `${P.val}${P.de ? ` de ${P.de}` : ''}`;
  const det = [g.private && c.membros.length > 1 ? 'só eu' : '', st].filter(Boolean).join(' · ');
  const tocar = (r: { texto: string; desfazer?: () => void }) => r.texto && aviso(r.texto, r.desfazer ? { desfazer: r.desfazer } : undefined);

  /* o toque da direita: o mais usado de cada pronto */
  let acao: { t: string; rot: string; fn: () => void } | null = null;
  if (pode) {
    if (g.kind === 'count') acao = { t: '+1', rot: `Somar 1 em ${g.title}`, fn: () => tocar(marcar(g)) };
    else if (g.kind === 'water') {
      const cup = num(cfgDe(g, AGUA).cup) || 250,
        tem = aguaDoDia(g, c);
      acao = {
        t: '+ copo',
        rot: `Tomei um copo de ${ml(cup)}`,
        fn: () => aviso(`💧 ${ml(tem + cup)} hoje`, { desfazer: definirDia(g, tem + cup) }),
      };
    } else if (g.kind === 'calm' && aoRespirar) acao = { t: 'Respirar', rot: 'Respirar agora', fn: aoRespirar };
    else if (g.kind === 'fight' && aoLutar) acao = { t: 'Lutar', rot: 'Começar os rounds', fn: aoLutar };
  }

  return (
    <View className={cn('min-h-toque flex-row items-center gap-3 py-2 pl-2 pr-3', !vivo && 'opacity-60')}>
      {pode && g.kind === 'habit' ? (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: fezHoje }}
          accessibilityLabel={fezHoje ? `Desfazer o de hoje em ${g.title}` : `Fiz hoje: ${g.title}`}
          onPress={() => tocar(marcar(g))}
          className="h-11 w-11 items-center justify-center">
          <View className={cn('h-[24px] w-[24px] items-center justify-center rounded-full border-2', fezHoje ? 'border-foreground bg-foreground' : 'border-input')}>
            {fezHoje ? <Icone icone={Check} tamanho={14} cor="background" /> : null}
          </View>
        </Pressable>
      ) : (
        <View className="h-11 w-11 items-center justify-center" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Anel pct={P.anel ? P.anel.pct : P.pct} rotulo="" tamanho={30} />
        </View>
      )}
      <Pressable
        className="flex-1 self-stretch justify-center"
        onPress={aoAbrir}
        accessibilityRole="button"
        accessibilityLabel={`${g.title}: ${P.val}${P.de ? ` de ${P.de}` : ''}, ${st}`}>
        <Texto numberOfLines={2}>{`${emojiDe(g)} ${g.title}`}</Texto>
        {det ? (
          <Texto estilo="detalhe" tom={g.status === 'done' || P.pct >= 1 ? 'feito' : 'suave'} numberOfLines={1}>
            {det}
          </Texto>
        ) : null}
      </Pressable>
      {acao ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={acao.rot}
          onPress={acao.fn}
          className="min-h-toque min-w-toque items-center justify-center rounded-full border border-border px-4 active:bg-accent">
          <Texto estilo="detalhe" className="font-semi">
            {acao.t}
          </Texto>
        </Pressable>
      ) : null}
    </View>
  );
}
