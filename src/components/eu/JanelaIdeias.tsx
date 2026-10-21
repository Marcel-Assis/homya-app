/* Ideias para você (GIDEAS do PWA): hábitos que a ciência mostra que fazem diferença, por tema, com o porquê em uma frase.
   Tocar abre o formulário já preenchido; o que já virou hábito ativo some da lista. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Fichas, Grupo, Janela, Texto, Vazio } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import { formDaIdeia, ideias, TEMAS, type Ideia } from '@/dados/regras/habitos/ideias';
import type { FormHabito } from '@/dados/regras/habitos/form';
import { Lightbulb } from 'lucide-react-native';
import { IconeHabito } from './IconeHabito';

/* a ideia vira o começo do formulário (priv "1" → só eu) */
export const formDe = (x: Ideia): { kind: string; inicial: Partial<FormHabito> } => {
  const f = formDaIdeia(x, true);
  const { kind, priv, idea: _i, contrib: _c, ...resto } = f;
  return { kind, inicial: { ...(resto as Partial<FormHabito>), priv: priv === '1' } };
};

export function JanelaIdeias({ aberta, aoFechar, aoEscolher }: { aberta: boolean; aoFechar: () => void; aoEscolher: (x: Ideia) => void }) {
  const { dados } = useDados();
  const { ctx } = useHabitos();
  const [tema, setTema] = useState('');
  const L = ctx
    ? ideias(
        tema,
        ctx.habitos.filter(g => g.status === 'active'),
        dados.membros.length <= 1,
        false,
      )
    : { xs: [], top: null };
  return (
    <Janela aberta={aberta} titulo="Ideias para você" aoFechar={aoFechar}>
      <Fichas rotulo="Tema" className="mb-5" opcoes={TEMAS.filter(([k]) => k !== 'dinheiro')} valor={tema} aoTocar={setTema} />
      {L.xs.length ? (
        <Grupo nota="Ideias com base em estudos sobre sono, corpo e bem-estar. Ajuste ao seu jeito antes de começar.">
          {L.xs.map(x => (
            <Pressable
              key={x.k}
              accessibilityRole="button"
              accessibilityLabel={`${x.t}. ${x.why}`}
              onPress={() => aoEscolher(x)}
              className="min-h-[56px] flex-row items-start gap-3 px-4 py-3 active:bg-accent">
              <View className="w-8 items-center pt-0.5">
                <IconeHabito kind={formDe(x).kind} tamanho={22} />
              </View>
              <View className="flex-1">
                <Texto>{x.k === L.top ? `${x.t} · comece por aqui` : x.t}</Texto>
                <Texto estilo="detalhe" tom="suave">
                  {x.why}
                </Texto>
              </View>
            </Pressable>
          ))}
        </Grupo>
      ) : (
        <Vazio icone={Lightbulb} titulo="Você já usa todas" texto="As ideias deste tema já viraram hábitos seus. Troque o tema acima." />
      )}
    </Janela>
  );
}
