/* A semana com a IA (Gus 06/12/2026, DEC-M-054; prints 6 e 7 do plano do Plus, ok 21:35Z): no alto da Sua semana, no lugar do
   "Como foi a semana?". O texto é escrito no domingo às 19h pela função semana-ia (v203) e só a própria pessoa lê (public.semanas_ia).
   Só vai para a IA quem liga aqui (o ok, regra 5.1.2 da Apple): a linha de baixo diz o que vai. Grátis: o resumo e 1 sugestão;
   Plus: cada área com a sugestão. O texto vem com a leitura da casa (a parte semanasIA): fica guardado e aparece sem internet. */
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useTextoDoConvite } from '@/components/eu/Plus';

import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { useDados } from '@/dados/dados';
import { chamarFuncao } from '@/dados/fila';
import { planoDe } from '@/dados/regras/planos';
import { gravar, ler } from '@/lib/guardado';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

type Area = { area: string; como_foi?: string; sugestao: string };
type TextoDaSemana = { resumo: string; areas: Area[] };

export function SemanaComIA({ w, atual }: { w: string; atual: string }) {
  const router = useRouter();
  const convite = useTextoDoConvite(); // o presente quando ainda está livre, como todo convite (DEC-M-163)
  const { cores } = useSeda();
  const { eu, casaId, dados, carregando, recarregar } = useDados();
  const [ligada, setLigada] = useState<boolean | null>(null);
  const chave = eu ? `homya-semana-ia-${eu}` : '';
  useEffect(() => {
    if (chave) void ler<boolean>(chave, false).then(setLigada);
  }, [chave]);
  // ao abrir (e ao trocar de semana): relê, porque o texto de domingo pode ter chegado com o app aberto
  useEffect(() => {
    if (eu) void recarregar(['semanasIA']);
  }, [eu, w, recarregar]);
  const daSemana = dados.semanasIA.find(x => x.semana === w);
  const lido = daSemana?.texto as TextoDaSemana | null | undefined;
  // texto sem resumo ou sem áreas (um formato que mudou): não mostra nada quebrado
  const texto: TextoDaSemana | null | undefined = lido && typeof lido.resumo === 'string' && Array.isArray(lido.areas) ? lido : carregando ? undefined : null;
  if (!eu) return null;
  const ligar = (v: boolean) => {
    chamarFuncao('set_semana_ia', { p_ligada: v }, casaId);
    setLigada(v);
    void gravar(chave, v);
  };
  // o plano de verdade (o servidor só escreve para o Plus): na web o app libera tudo, mas a leitura não vem para o Grátis
  const plusAqui = planoDe(eu, dados.perfil.planos) === 'plus';

  if (texto) {
    return (
      <CartaoVidro>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>A SEMANA COM A MYA</Text>
        <Text style={[s.resumo, { color: cores.texto }]}>{texto.resumo}</Text>
        {texto.areas.map(a => (
          <View key={a.area} style={s.area}>
            <Text style={[s.areaNome, { color: cores.texto }]}>{a.area}</Text>
            {a.como_foi ? <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{a.como_foi}</Text> : null}
            <Text style={[s.detalhe, { color: cores.texto }]}>{a.sugestao}</Text>
          </View>
        ))}
        {!plusAqui ? (
          <View style={s.botao}>
            <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>No Plus, a Mya escreve uma sugestão para cada área da sua semana.</Text>
            <BotaoSeda titulo={convite} contorno onPress={() => router.push('/eu/plus')} />
          </View>
        ) : null}
      </CartaoVidro>
    );
  }
  if (w !== atual || texto === undefined || ligada === null) return null;
  // só no Plus (Gus 07/12/2026, cartão das 10:47Z): o Grátis vê o que deixa de receber e o caminho para o Plus
  if (!plusAqui) {
    return (
      <CartaoVidro>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>A SEMANA COM A MYA</Text>
        <Text style={[s.detalhe, { color: cores.texto }]}>
          No Plus, todo domingo a Mya lê a sua semana (tarefas, contas, gastos e hábitos) e escreve aqui como foi e o que dá para melhorar em cada área.
        </Text>
        <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>No Grátis, esta semana fica sem essa leitura.</Text>
        <View style={s.botao}>
          <BotaoSeda titulo={convite} contorno onPress={() => router.push('/eu/plus')} />
        </View>
      </CartaoVidro>
    );
  }
  return (
    <CartaoVidro>
      <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>A SEMANA COM A MYA</Text>
      {ligada ? (
        <Text style={[s.detalhe, { color: cores.texto }]}>Domingo, às 19h, a Mya escreve aqui como foi a sua semana e o que dá para melhorar.</Text>
      ) : (
        <>
          <Text style={[s.detalhe, { color: cores.texto }]}>
            Todo domingo, a Mya escreve como foi a sua semana e o que dá para melhorar. Não gasta os seus pedidos.
          </Text>
          <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>
            Para isso, os números da semana (tarefas, contas, gastos e hábitos) vão para a Mya, que usa a IA da Anthropic. Nada de nomes de pessoas.
          </Text>
          <View style={s.botao}>
            <BotaoSeda titulo="Receber a semana" onPress={() => ligar(true)} />
          </View>
        </>
      )}
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  rotulo: { fontSize: tam(12), letterSpacing: 0.8, fontFamily: FONTE.media, marginBottom: ESPACO_SEDA[2] },
  resumo: { fontSize: tam(17), lineHeight: tam(24), fontFamily: FONTE.regular },
  area: { marginTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[1] },
  areaNome: { fontSize: tam(15), fontFamily: FONTE.media },
  detalhe: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[1] },
  botao: { marginTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[2] },
});
