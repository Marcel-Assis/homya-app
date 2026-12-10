/* O Mural e as Anotações da casa à vista na Casa (Gus, 05/12/2026: "o mural e anotações da casa pode ficar mais aparente? pro
   usuario usar mais"). Antes moravam só em "Mais da casa", no fim. Agora um bloco logo abaixo de "Na semana": o último recado do
   mural (de quem, há quanto e o texto; o ponto colorido marca o que é novo) ou o convite para deixar o primeiro, e a linha das
   Anotações da casa com quantas há. "Escrever" abre o mural já na janela de escrever. O Mural só existe com quem mora junto
   (useJogo().mural); sozinho, o bloco mostra só as Anotações. Desde 10/12/2026 é um cartão logo abaixo do cartão do alto. */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { NotebookPen } from 'lucide-react-native';

import { BotaoPilula, CartaoVidro, LinhaSeda, SecaoSeda } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useJogo, useMural } from '@/dados/pontos';
import { useTela } from '@/dados/telas';
import { iniciais } from '@/dados/regras/casaSeda';
import { haQuanto, valorDasNotas } from '@/dados/regras/notas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* quantos recados aparecem na Casa: o resto fica no Mural */
const NA_CASA = 2;

export function MuralNaCasa() {
  const { dados, eu } = useDados();
  const { mural: existe } = useJogo();
  /* as escolhas de Personalizar › Casa valem aqui também (as mesmas chaves das linhas do Mais da casa) */
  const tela = useTela('casa');
  const mural = existe && tela.ligado('mural', true);
  const comNotas = tela.ligado('notas', true);
  const M = useMural();
  const router = useRouter();
  const { cores } = useSeda();
  const ultimos = M.recados.slice(0, NA_CASA);
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(m => m.user_id === u)?.display_name.split(/\s+/)[0] ?? 'Alguém'));
  const notas = valorDasNotas(dados.notas);
  const abrirMural = () => router.push('/casa/mural');
  const escrever = () => router.push({ pathname: '/casa/mural', params: { abrir: 'escrever' } });
  const linhaNotas = (
    <LinhaSeda
      icone={NotebookPen}
      titulo="Anotações da casa"
      valor={notas || 'Nova anotação'}
      tomValor="texto-suave"
      aoTocar={() => router.push({ pathname: '/notas', params: { de: 'casa' } })}
    />
  );

  if (!mural && !comNotas) return null;
  if (!mural)
    return (
      <SecaoSeda titulo="Anotações">
        <CartaoVidro>{linhaNotas}</CartaoVidro>
      </SecaoSeda>
    );

  /* o redesenho aprovado pelo Gus em 10/12/2026 (print 2-casa-v3): o mural num cartão logo abaixo do cartão do alto, com os 2
     últimos recados e, embaixo, "Novo recado" e "Anotações da casa" */
  const novos = M.recados.filter(p => M.ehNovo(p)).length;
  return (
    <CartaoVidro>
      <View style={s.cabeca}>
        <Text style={[s.titulo, { color: cores['texto-suave'] }]} accessibilityRole="header">
          Mural
        </Text>
        {novos ? <Text style={[s.mini, { color: cores['texto-suave'] }]}>{novos === 1 ? '1 recado novo' : `${novos} recados novos`}</Text> : null}
      </View>
      {ultimos.length ? (
        ultimos.map(p => {
          const novo = M.ehNovo(p);
          return (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={`${novo ? 'Novo recado' : 'Recado'} de ${nome(p.user_id)}, ${haQuanto(p.created_at)}: ${p.body}. Abrir o mural`}
              onPress={abrirMural}
              style={({ pressed }) => [s.recado, pressed && { opacity: 0.6 }]}>
              <View style={[s.bola, { backgroundColor: cores[p.user_id === eu ? 'morador-1' : 'morador-2'] }]}>
                <Text style={[s.bolaTexto, { color: cores[p.user_id === eu ? 'morador-1-texto' : 'morador-2-texto'] }]}>
                  {iniciais(dados.membros.find(m => m.user_id === p.user_id)?.display_name ?? '?')}
                </Text>
              </View>
              <View style={s.texto}>
                <Text style={[s.corpo, { color: cores.texto }]} numberOfLines={2}>
                  {p.body}
                </Text>
                <Text style={[s.mini, { color: cores['texto-suave'] }]} numberOfLines={1}>
                  {`${nome(p.user_id)} · ${haQuanto(p.created_at)}`}
                </Text>
              </View>
              {novo ? <View style={[s.ponto, { backgroundColor: cores.marca }]} /> : null}
            </Pressable>
          );
        })
      ) : (
        <Text style={[s.corpo, s.vazio, { color: cores['texto-suave'] }]}>Deixe um recado para a casa: um aviso, um combinado, um lembrete para todos.</Text>
      )}
      <View style={s.botoes}>
        <BotaoPilula titulo="Novo recado" aoTocar={escrever} rotulo="Escrever um recado no mural" />
        {comNotas ? <BotaoPilula titulo={notas ? `Anotações da casa · ${notas}` : 'Anotações da casa'} aoTocar={() => router.push({ pathname: '/notas', params: { de: 'casa' } })} /> : null}
      </View>
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  cabeca: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: ESPACO_SEDA[1] },
  titulo: { fontSize: tam(15), fontFamily: FONTE.regular },
  recado: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[2], minHeight: ESPACO_SEDA.toque },
  vazio: { paddingVertical: ESPACO_SEDA[2] },
  botoes: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[3] },
  bola: { width: tam(28), height: tam(28), borderRadius: tam(14), alignItems: 'center', justifyContent: 'center', marginTop: tam(2) },
  bolaTexto: { fontSize: tam(11), fontFamily: FONTE.forte },
  texto: { flex: 1, gap: tam(2) },
  mini: { fontSize: tam(13), fontFamily: FONTE.regular },
  corpo: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  ponto: { width: tam(8), height: tam(8), borderRadius: tam(4) },
});
