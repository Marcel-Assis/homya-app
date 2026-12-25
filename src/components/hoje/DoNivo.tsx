/* "Do Nivo" no Hoje (Gus 24/12/2026, print hoje-junto/1-hoje-do-homya aprovado 25/12 01:24Z; DEC-M-241). Quem ligou o Hoje junto vê,
   depois das coisas da casa, os passos dos planos e os hábitos de hoje do Nivo. Só a pessoa vê (o rótulo diz), marcar aqui vale no Nivo
   e tocar no nome abre o Nivo. Se o principal é o Nivo, fica só uma linha para abrir o Nivo. Sem ligar ou sem nada do Nivo hoje, some. */
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ExternalLink } from 'lucide-react-native';

import { CartaoVidro, DivisorSeda, LinhaAgenda, LinhaSeda, SecaoSeda, useAviso } from '@/components/ui';
import { useHojeJunto } from '@/dados/hojeJunto';
import { ATE_NIVO, comoMostrar, detalheDoNivo, textoDaLinhaDoNivo } from '@/dados/regras/hojeJunto';
import { abrirLink } from '@/lib/abrirLink';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

/* daCasa: quantas coisas da casa de hoje vão para o Nivo (o número da linha quando o principal é o Nivo) */
export function DoNivo({ daCasa }: { daCasa: number }) {
  const { ligacao, itens, marcar, nivo } = useHojeJunto();
  const { cores } = useSeda();
  const aviso = useAviso();
  const [tudo, setTudo] = useState(false);
  const como = comoMostrar(ligacao);
  if (!como) return null;
  const abrir = () => void abrirLink(nivo);

  if (como === 'linha') {
    const t = textoDaLinhaDoNivo(itens.filter(i => !i.feito).length, daCasa);
    return (
      <CartaoVidro>
        <LinhaSeda icone={ExternalLink} titulo={t.titulo} detalhe={t.detalhe} aoTocar={abrir} rotulo={`${t.titulo}: ${t.detalhe}. Abrir o Nivo`} />
      </CartaoVidro>
    );
  }
  if (!itens.length) return null;
  const visiveis = tudo ? itens : itens.slice(0, ATE_NIVO);
  return (
    <SecaoSeda titulo="Do Nivo" acao={{ titulo: 'Abrir', aoTocar: abrir, rotulo: 'Abrir o Nivo' }}>
      <Text style={[s.nota, { color: cores['texto-suave'] }]}>Só você vê. Marcar aqui já conta no Nivo.</Text>
      <CartaoVidro>
        {visiveis.map((i, k) => (
          <View key={i.id}>
            {k ? <DivisorSeda /> : null}
            <LinhaAgenda
              semana=""
              dia=""
              semData
              categoria="cat-lazer"
              nome={i.titulo}
              detalhe={detalheDoNivo(i)}
              setor={i.area ? { texto: i.area, cor: 'anel-lima' } : undefined}
              feito={i.feito}
              aoMarcar={() => {
                const desfazer = marcar(i, !i.feito);
                aviso(i.feito ? `${i.titulo}: voltou para fazer` : `${i.titulo}: feito`, { desfazer });
              }}
              aoTocar={abrir}
              rotuloTocar={`${i.titulo}, do Nivo. Abrir no Nivo`}
            />
          </View>
        ))}
        {itens.length > ATE_NIVO ? (
          <>
            <DivisorSeda />
            <LinhaSeda
              titulo={tudo ? 'Ver menos' : `Ver mais ${itens.length - ATE_NIVO}`}
              aoTocar={() => setTudo(v => !v)}
              rotulo={tudo ? 'Ver menos do Nivo' : `Ver mais ${itens.length - ATE_NIVO} do Nivo`}
            />
          </>
        ) : null}
      </CartaoVidro>
    </SecaoSeda>
  );
}

const s = StyleSheet.create({
  nota: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, marginBottom: ESPACO_SEDA[2] },
});
