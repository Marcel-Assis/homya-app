/* Levar para outra casa (Gus 10/12/2026, retornos do teste da Mya; print 5-6-listas-e-mudar-de-casa): tarefa, conta, hábito e lista
   vão para outra casa onde a pessoa também mora. Mover tira daqui e leva o histórico; Copiar deixa nas duas e a cópia começa do zero.
   Só aparece para quem mora em mais de uma casa. O banco confere tudo (mudar_de_casa, v209): só quem criou move, e quem fazia ou
   pagava e não mora na outra casa fica sem dono lá. */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowLeftRight, Check } from 'lucide-react-native';

import { Botao, BotaoSeda, FolhaSeda, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { chamarFuncao } from '@/dados/fila';
import { useSessao } from '@/dados/sessao';
import { textoDoLevar, type TipoLevar } from '@/dados/regras/levarParaCasa';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

type Props = {
  tipo: TipoLevar;
  /* a tarefa, a conta ou o hábito; na lista, o nome dela */
  id?: string;
  lista?: string;
  titulo: string;
  /* só quem criou move; os outros só copiam */
  podeMover: boolean;
  /* ao mover: tira da tela na hora (a fila grava) e fecha o que estiver aberto */
  aoMover?: () => void;
};

export function BotaoLevarParaCasa(p: Props) {
  const { casas } = useSessao();
  const { casaId } = useDados();
  const [aberta, setAberta] = useState(false);
  const outras = casas.filter(c => c.id !== casaId);
  if (!outras.length) return null;
  return (
    <>
      <Botao titulo="Levar para outra casa" tipo="contorno" icone={ArrowLeftRight} className="mt-2" onPress={() => setAberta(true)} />
      {aberta ? <FolhaLevar {...p} aoFechar={() => setAberta(false)} /> : null}
    </>
  );
}

function FolhaLevar({ tipo, id, lista, titulo, podeMover, aoMover, aoFechar }: Props & { aoFechar: () => void }) {
  const { cores } = useSeda();
  const { casas } = useSessao();
  const { casaId } = useDados();
  const aviso = useAviso();
  const outras = casas.filter(c => c.id !== casaId);
  const [jeito, setJeito] = useState<'mover' | 'copiar'>(podeMover ? 'mover' : 'copiar');
  const [destino, setDestino] = useState(outras[0]?.id ?? '');
  const casa = outras.find(c => c.id === destino);
  const T = textoDoLevar(tipo, jeito, casa?.name ?? '');
  const levar = () => {
    if (!casa || !casaId) return;
    chamarFuncao('mudar_de_casa', { p_tipo: tipo, p_id: id ?? null, p_lista: lista ?? null, p_destino: casa.id, p_copiar: jeito === 'copiar' }, casaId);
    aoFechar();
    if (jeito === 'mover') aoMover?.();
    aviso(T.feito.replace('{titulo}', titulo));
  };
  return (
    <FolhaSeda aberta titulo="Levar para outra casa" aoFechar={aoFechar}>
      <Text style={[s.nome, { color: cores['texto-suave'] }]}>{titulo}</Text>
      {podeMover ? (
        <View>
          <View style={[s.seg, { backgroundColor: cores['superficie-2'] }]} accessibilityRole="radiogroup">
            {(['mover', 'copiar'] as const).map(j => (
              <Pressable
                key={j}
                accessibilityRole="radio"
                accessibilityState={{ checked: jeito === j }}
                onPress={() => setJeito(j)}
                style={[s.segOp, jeito === j && { backgroundColor: cores.acao }]}>
                <Text style={[s.segTexto, { color: jeito === j ? cores['acao-texto'] : cores['texto-suave'] }]}>{j === 'mover' ? 'Mover' : 'Copiar'}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={[s.explica, { color: cores['texto-suave'] }]}>{T.explica}</Text>
        </View>
      ) : (
        <Text style={[s.explica, { color: cores['texto-suave'] }]}>{T.explica}</Text>
      )}
      <View style={s.casas} accessibilityRole="radiogroup" accessibilityLabel="Para qual casa">
        {outras.map(c => {
          const sel = c.id === destino;
          return (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: sel }}
              accessibilityLabel={`${c.name}, ${c.member_count} ${c.member_count === 1 ? 'pessoa' : 'pessoas'}`}
              onPress={() => setDestino(c.id)}
              style={[s.casa, { borderColor: sel ? cores.texto : cores.borda }]}>
              <Text style={[s.casaNome, { color: cores.texto }]}>{c.name}</Text>
              <Text style={[s.casaPessoas, { color: cores['texto-suave'] }]}>{`${c.member_count} ${c.member_count === 1 ? 'pessoa' : 'pessoas'}`}</Text>
              <View style={[s.marca, { borderColor: sel ? cores.texto : cores.borda, backgroundColor: sel ? cores.texto : 'transparent' }]}>
                {sel ? <Check color={cores.fundo} size={tam(14)} strokeWidth={3} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <BotaoSeda titulo={T.botao} onPress={levar} disabled={!casa} />
    </FolhaSeda>
  );
}

const s = StyleSheet.create({
  nome: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular, marginTop: -ESPACO_SEDA[2] },
  seg: { flexDirection: 'row', borderRadius: RAIO_SEDA.cartao, padding: 4 },
  segOp: { flex: 1, minHeight: 44, borderRadius: RAIO_SEDA.cartao - 4, alignItems: 'center', justifyContent: 'center' },
  segTexto: { fontSize: tam(16), fontFamily: FONTE.media },
  explica: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
  casas: { gap: ESPACO_SEDA[2] },
  casa: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], minHeight: 56, paddingHorizontal: ESPACO_SEDA[4], borderWidth: 1, borderRadius: RAIO_SEDA.cartao },
  casaNome: { fontSize: tam(17), fontFamily: FONTE.regular },
  casaPessoas: { flex: 1, fontSize: tam(14), fontFamily: FONTE.regular },
  marca: { width: tam(22), height: tam(22), borderRadius: tam(11), borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
