/* Quanto cada um põe na casa (Gus, 24/12/2026, DEC-M-231, print 3-financas-casa): no lugar de "Sua renda". No alto, quanto entra na casa
   no mês (a soma do que cada um põe) contra o que saiu das contas e gastos da casa; embaixo, cada morador com o valor dele, e "Mudar quanto
   eu ponho". Cada um muda só o seu; a casa vê o que cada um põe, nunca o salário. O salário em partes, as fontes e "quem vê a sua renda"
   são da vida de cada um e foram para o Nivo (DEC-M-228); o que estava gravado fica no banco. Quem ainda não disse quanto põe e já mostrava
   a renda à casa conta com ela, como antes (regras/dinheiro.ts, mesDinheiro). */
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Pencil } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { BotaoSeda, Campo, CartaoVidro, DivisorSeda, JanelaSeda, LinhaSeda, SecaoSeda, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { paraDinheiro, useDinheiro } from '@/dados/dinheiro';
import { lerValor } from '@/dados/regras/compras';
import { mesDinheiro, quantoCadaUmPoe } from '@/dados/regras/dinheiro';
import { brl, hojeStr, mesChave, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE, ROTULO_DO_CARTAO } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const escrito = (v: number | null | undefined) => (v == null || !v ? '' : v.toFixed(2).replace('.', ','));

export default function QuantoCadaUmPoe() {
  const { dados, eu, cotacao } = useDados();
  const { salvarAporte } = useDinheiro();
  const aviso = useAviso();
  const { cores } = useSeda();
  const [mudar, setMudar] = useState(false);
  const k = mesChave(),
    hoje = hojeStr();
  const cada = useMemo(() => quantoCadaUmPoe({ ...dados, cotacao }, k), [dados, cotacao, k]);
  const M = useMemo(() => mesDinheiro(paraDinheiro(dados, cotacao), k, eu ?? '', hoje, false, 'casa'), [dados, cotacao, k, eu, hoje]);
  const entra = cada.reduce((t, c) => t + (c.v ?? 0), 0);
  const sai = M.saiuCasa;
  const meu = cada.find(c => c.uid === eu)?.v ?? null;

  return (
    <Tela titulo="Quanto cada um põe" voltar={['Finanças', '/financas']} aba="financas">
      <View style={s.blocos}>
        <CartaoVidro>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Entra na casa em {nomeMes(k)}</Text>
          <Text style={[s.numero, { color: cores.texto }]}>{brl(entra)}</Text>
          <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>
            {entra ? `Contas e gastos da casa no mês: ${brl(sai)} · ${entra - sai >= 0 ? `sobra ${brl(entra - sai)}` : `faltam ${brl(sai - entra)}`}` : 'Diga quanto você põe por mês e peça aos outros o mesmo.'}
          </Text>
        </CartaoVidro>

        <SecaoSeda titulo="Cada um">
          <CartaoVidro>
            {cada.map((c, i) => (
              <View key={c.uid}>
                {i ? <DivisorSeda /> : null}
                <LinhaSeda
                  marca={<Avatar nome={c.nome} tamanho={28} foto={c.foto} emoji={c.emoji} uid={c.uid} />}
                  titulo={c.uid === eu ? 'Você' : c.nome}
                  detalhe={c.v == null ? 'ainda não disse' : 'por mês'}
                  valor={c.v == null ? '—' : brl(c.v)}
                  tomValor="texto-suave"
                  aoTocar={c.uid === eu ? () => setMudar(true) : undefined}
                />
              </View>
            ))}
          </CartaoVidro>
        </SecaoSeda>

        <CartaoVidro>
          <LinhaSeda icone={Pencil} titulo="Mudar quanto eu ponho" aoTocar={() => setMudar(true)} />
        </CartaoVidro>
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>Cada um muda só o seu valor. A casa vê o que cada um põe, nunca o salário.</Text>
      </View>

      <JanelaPoe
        aberta={mudar}
        valor={meu}
        aoFechar={() => setMudar(false)}
        aoSalvar={v => {
          setMudar(false);
          aviso(v == null || v <= 0 ? 'Tirei o quanto você põe' : `Você põe ${brl(v)} por mês na casa`, { desfazer: salvarAporte(v) });
        }}
      />
    </Tela>
  );
}

function JanelaPoe({ aberta, valor, aoFechar, aoSalvar }: { aberta: boolean; valor: number | null; aoFechar: () => void; aoSalvar: (v: number | null) => void }) {
  const [txt, setTxt] = useState(escrito(valor));
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    if (aberta) (setTxt(escrito(valor)), setErro(null));
  }, [aberta, valor]);
  const salvar = () => {
    if (!txt.trim()) return aoSalvar(null);
    const n = lerValor(txt);
    if (n == null || Number.isNaN(n) || n < 0) return setErro('Escreva só o número, como 1.500,00.');
    aoSalvar(n);
  };
  return (
    <JanelaSeda aberta={aberta} titulo="Quanto você põe na casa" aoFechar={aoFechar}>
      <Campo rotulo="Por mês (R$)" value={txt} onChangeText={x => (setTxt(x), setErro(null))} mascara="decimal" placeholder="0,00" erro={erro} />
      <BotaoSeda titulo="Salvar" onPress={salvar} />
    </JanelaSeda>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[4] },
  rotulo: ROTULO_DO_CARTAO,
  numero: { fontSize: tam(38), lineHeight: tam(46), letterSpacing: -tam(1), fontFamily: FONTE.leve, fontVariant: ['tabular-nums'], marginTop: ESPACO_SEDA[2] },
  detalhe: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[1] },
  nota: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular, marginHorizontal: ESPACO_SEDA[1] },
});
