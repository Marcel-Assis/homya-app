/* Peças das janelas de Compras: o rótulo de um campo, a quantidade com − e + e a unidade em fichas (qtyPickHtml do PWA),
   e o campo de dinheiro com "R$" à esquerda. */
import { Pressable, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';

import { Fichas, Icone, Texto, EntradaDeTexto } from '@/components/ui';
import { somarQtd, UNIDADES, type Medida, type Unidade } from '@/dados/regras/compras';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';

export function Rotulo({ children, className }: { children: string; className?: string }) {
  return (
    <Texto estilo="rotulo" tom="suave" className={cn('mb-2 ml-2 normal-case tracking-normal', className)}>
      {children}
    </Texto>
  );
}

export function Erro({ frase }: { frase?: string | null }) {
  return frase ? (
    <Texto estilo="detalhe" tom="atrasado" className="-mt-1 mb-4 ml-2" accessibilityLiveRegion="polite">
      {frase}
    </Texto>
  ) : null;
}

const Passo = ({ sinal, rotulo, aoTocar, desligado }: { sinal: 1 | -1; rotulo: string; aoTocar: () => void; desligado?: boolean }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={rotulo}
    accessibilityState={{ disabled: !!desligado }}
    disabled={desligado}
    onPress={aoTocar}
    className={cn('h-12 w-12 items-center justify-center rounded-full border border-border bg-card active:bg-accent', desligado && 'opacity-40')}>
    <Icone icone={sinal > 0 ? Plus : Minus} tamanho={20} />
  </Pressable>
);

/* a quantidade (− e +, ou escrita) e a unidade embaixo; quantidade sem unidade pede a unidade (erro embaixo das fichas) */
export function Quantidade({ m, aoMudar, erro, rotulo = 'Quantidade' }: { m: Medida; aoMudar: (m: Medida) => void; erro?: string | null; rotulo?: string }) {
  const { cores } = useTema();
  const livre = !m.unidade && /[^\d.,\s]/.test(m.qtd); // "1 maço": texto que já estava salvo, fica como está
  return (
    <View className="mb-4">
      <Rotulo>{rotulo}</Rotulo>
      <View className="mb-3 flex-row items-center gap-3">
        <Passo sinal={-1} rotulo="Diminuir a quantidade" aoTocar={() => aoMudar(somarQtd(m, -1))} desligado={livre || !m.qtd} />
        <EntradaDeTexto
          accessibilityLabel={rotulo}
          value={m.qtd}
          onChangeText={qtd => aoMudar({ ...m, qtd })}
          keyboardType={livre ? 'default' : 'decimal-pad'}
          placeholder="1"
          placeholderTextColor={cores.exemplo}
          maxLength={20}
          className="min-h-[52px] min-w-0 flex-1 rounded-full border border-input bg-card px-5 py-3 text-center font-regular text-corpo text-foreground"
        />
        <Passo sinal={1} rotulo="Aumentar a quantidade" aoTocar={() => aoMudar(somarQtd(m, 1))} desligado={livre} />
      </View>
      <Fichas<Unidade> rotulo="Unidade" opcoes={UNIDADES.map(u => [u, u] as [Unidade, string])} valor={m.unidade || null} aoTocar={u => aoMudar({ ...m, unidade: m.unidade === u ? '' : u })} />
      {erro ? (
        <Texto estilo="detalhe" tom="atrasado" className="mt-2 ml-2" accessibilityLiveRegion="polite">
          {erro}
        </Texto>
      ) : null}
    </View>
  );
}

/* o dinheiro: "R$" à esquerda e o teclado de números; o erro fica embaixo */
export function CampoDinheiro({
  rotulo,
  valor,
  aoMudar,
  erro,
  placeholder = '0,00',
  autoFocus,
  aoEnviar,
  semRotulo,
}: {
  rotulo: string;
  /* o rótulo já está acima (com o link que troca o tipo de preço): só o leitor de tela o lê */
  semRotulo?: boolean;
  valor: string;
  aoMudar: (v: string) => void;
  erro?: string | null;
  placeholder?: string;
  autoFocus?: boolean;
  aoEnviar?: () => void;
}) {
  const { cores } = useTema();
  return (
    <View className="mb-4">
      {semRotulo ? null : <Rotulo>{rotulo}</Rotulo>}
      <View className={cn('min-h-[52px] flex-row items-center rounded-full border bg-card px-5', erro ? 'border-destructive' : 'border-input')}>
        <Texto tom="suave" className="mr-2">
          R$
        </Texto>
        <EntradaDeTexto
          accessibilityLabel={rotulo}
          value={valor}
          onChangeText={aoMudar}
          keyboardType="decimal-pad"
          placeholder={placeholder}
          placeholderTextColor={cores.exemplo}
          autoFocus={autoFocus}
          returnKeyType="done"
          onSubmitEditing={aoEnviar}
          className="min-h-[50px] min-w-0 flex-1 font-regular text-corpo text-foreground"
        />
      </View>
      {erro ? (
        <Texto estilo="detalhe" tom="atrasado" className="mt-2 ml-2" accessibilityLiveRegion="polite">
          {erro}
        </Texto>
      ) : null}
    </View>
  );
}

export const valorEscrito = (v: number | null | undefined) => (v == null ? '' : v.toFixed(2).replace('.', ','));

/* Pacotes iguais (Gus 01/11): "café 500 g, peguei 3" vira 3 × 500 g, com − e + numa linha (em g, ml e L) */
export function Pacotes({ n, aoMudar, rotulo = 'Pacotes iguais' }: { n: number; aoMudar: (n: number) => void; rotulo?: string }) {
  return (
    <View className="mb-4 flex-row items-center gap-3 rounded-[20px] bg-card px-4 py-2" accessibilityLabel={`${rotulo}: ${n}`}>
      <Texto className="flex-1">{rotulo}</Texto>
      <Passo sinal={-1} rotulo={`Menos ${rotulo.toLowerCase()}`} aoTocar={() => aoMudar(Math.max(1, n - 1))} desligado={n <= 1} />
      <Texto estilo="titulo" className="min-w-[40px] text-center" accessibilityLiveRegion="polite">{`× ${n}`}</Texto>
      <Passo sinal={1} rotulo={`Mais ${rotulo.toLowerCase()}`} aoTocar={() => aoMudar(Math.min(99, n + 1))} />
    </View>
  );
}
