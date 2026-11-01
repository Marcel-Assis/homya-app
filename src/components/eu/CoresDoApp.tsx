/* Seu perfil › Aparência › Cores: os temas de cor (Gus 26/10). Cada um troca as 4 cores do brilho, e com elas todos os degradês do app
   (barras, anéis, gráficos, o sol da capa, o menu e o botão principal). A grade mostra a prévia de cada um: o degradê principal
   em cima e o quente embaixo, nas cores do modo aberto. Como os ícones coloridos, os que não são o Homya levam o selo do Plus no
   Grátis e abrem o convite; quem já escolheu continua com ele. */
import { View } from 'react-native';
import { Gem } from 'lucide-react-native';

import { Apertavel, Grupo, Icone, Texto } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { coresDe, FRASE_TEMA_COR, TEMAS_COR, type TemaCor } from '@/tema/tokens';
import { useJanelaPlanos, useTravas } from './Plus';

export const podeUsarTemaCor = (plus: boolean, gratis: boolean) => !plus || !gratis;

export function CoresDoApp() {
  const { modo, paleta, temaCor, setTemaCor } = useTema();
  const { gratis } = useTravas();
  const planos = useJanelaPlanos();

  const escolher = (id: TemaCor, plus: boolean) => {
    if (id === temaCor) return;
    if (!podeUsarTemaCor(plus, gratis)) return planos.abrir(FRASE_TEMA_COR);
    setTemaCor(id);
  };

  return (
    <>
      <Grupo rotulo="Cores" nota="Muda a cor dos botões e dos gráficos. Fica só neste aparelho.">
        <View className="flex-row px-2 py-3">
          {TEMAS_COR.map(t => {
            const on = t.id === temaCor;
            const trava = !podeUsarTemaCor(t.plus, gratis);
            const cs = coresDe(modo, paleta, 'off', t.id);
            return (
              <Apertavel
                key={t.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={trava ? `${t.nome}, do Homya Plus` : t.nome}
                onPress={() => escolher(t.id, t.plus)}
                className="w-1/3 items-center gap-1.5 py-2">
                <View className={cn('rounded-xl border-2 p-0.5', on ? 'border-destaque' : 'border-transparent')}>
                  {/* Suave: o destaque em cima e as 4 cores do gráfico embaixo, lisas */}
                  <View className="h-[64px] w-[88px] overflow-hidden rounded-lg">
                    <View className="flex-1" style={{ backgroundColor: cs.destaque }} />
                    <View className="h-[18px] flex-row">
                      {(['grafico-1', 'grafico-2', 'grafico-3', 'grafico-4'] as const).map(k => (
                        <View key={k} className="flex-1" style={{ backgroundColor: cs[k] }} />
                      ))}
                    </View>
                  </View>
                  {trava ? (
                    <View className="absolute -right-1 -top-1 h-6 w-6 items-center justify-center rounded-full border border-border bg-card">
                      <Icone icone={Gem} tamanho={13} cor="destaque" />
                    </View>
                  ) : null}
                </View>
                <Texto estilo="detalhe" tom={on ? 'normal' : 'suave'} className={on ? 'font-media' : undefined} numberOfLines={1}>
                  {t.nome}
                </Texto>
              </Apertavel>
            );
          })}
        </View>
      </Grupo>
      {planos.janela}
    </>
  );
}
