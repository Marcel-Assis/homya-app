/* Parcelas no cartão (Finanças completa, lote 1b, tela n1 aprovada pelo Gus em 12/12/2026 10:15Z). No alto, quanto já tem dono nos
   próximos meses, quantas compras e quando acabam; as barras mês a mês (os meses mais pesados em vermelho); o aviso do mês mais
   apertado; e a lista de compras parceladas, da que acaba por último. Cada compra abre a janela dela: muda o nome e o valor das
   parcelas que faltam, ou apaga as que faltam (devolveu, quitou antes), sempre com o Desfazer (regra do Gus: tudo pode ser
   mudado depois). As contas moram em regras/parcelas.ts. */
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BotaoSeda, Campo, CartaoVidro, DivisorSeda, JanelaSeda, LinhaPorta, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { useParcelas } from '@/dados/financas';
import { lerValor } from '@/dados/regras/compras';
import { avisoDasParcelas, gruposDeParcelas, mesDaFatura, parcelasPorMes, type Grupo } from '@/dados/regras/parcelas';
import { brl, mesChave, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const curto = (k: string) => nomeMes(k).slice(0, 3);
const escrito = (v: number) => v.toFixed(2).replace('.', ',');
const brlCurto = (v: number) => (Number.isInteger(v) ? brl(v).replace(/,00$/, '') : brl(v));

export default function PaginaParcelas() {
  const { dados, eu } = useDados();
  const { cores } = useSeda();
  const aviso = useAviso();
  const { mudarGrupo, apagarRestantes } = useParcelas();
  const k = mesChave();
  const mesDe = useMemo(() => mesDaFatura(dados.contas), [dados.contas]);
  const grupos = useMemo(() => gruposDeParcelas(dados.gastos, eu ?? '', k, mesDe), [dados.gastos, eu, k, mesDe]);
  const meses = useMemo(() => parcelasPorMes(dados.gastos, eu ?? '', k, 8, mesDe), [dados.gastos, eu, k, mesDe]);
  const futuro = meses.reduce((t, m) => t + m.v, 0);
  const max = Math.max(0, ...meses.map(m => m.v));
  const alerta = avisoDasParcelas(meses, brlCurto);
  const fim = grupos.length ? grupos[0].ate : null;
  const [aberto, setAberto] = useState<Grupo | null>(null);

  return (
    <Tela titulo="Parcelas no cartão" voltar={['Dívidas', '/financas/dividas']} aba="financas">
      <View style={s.blocos}>
        {!grupos.length ? (
          <CartaoVidro>
            <Text style={[s.titulo, { color: cores.texto }]}>Nenhuma compra parcelada</Text>
            <Text style={[s.texto, { color: cores['texto-suave'] }]}>
              Ao anotar um gasto, toque em Cartão e escolha em quantas vezes. Cada parcela entra no mês dela, e aqui você vê quanto dos próximos meses já tem dono.
            </Text>
          </CartaoVidro>
        ) : (
          <>
            <CartaoVidro>
              <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Já tem dono nos próximos meses</Text>
              <Text style={[s.grande, { color: cores.texto }]}>{brlCurto(futuro)}</Text>
              <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>
                {`${grupos.length} ${grupos.length === 1 ? 'compra parcelada' : 'compras parceladas'}${fim ? ` · ${grupos.length === 1 ? 'acaba' : 'acabam'} em ${nomeMes(`${fim.slice(0, 8)}01`)}` : ''}`}
              </Text>
              <View style={s.barras} accessibilityLabel={meses.map(m => `${nomeMes(m.k)}: ${brl(m.v)}`).join(', ')}>
                {meses.map(m => (
                  <View key={m.k} style={s.coluna}>
                    {m.v ? (
                      <Text style={[s.pequeno, { color: cores.texto }]} numberOfLines={1}>
                        {Math.round(m.v)}
                      </Text>
                    ) : null}
                    <View style={[s.barra, { height: m.v && max ? Math.max(tam(6), (m.v / max) * tam(110)) : tam(4), backgroundColor: !m.v ? cores.linha : m.v === max ? cores.erro : cores.alerta }]} />
                    <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{curto(m.k)}</Text>
                  </View>
                ))}
              </View>
            </CartaoVidro>
            {alerta ? (
              <CartaoVidro>
                <Text style={[s.texto, s.semTopo, { color: cores.texto }]}>{alerta}</Text>
              </CartaoVidro>
            ) : null}
            <CartaoVidro>
              {grupos.map((g, i) => (
                <View key={g.g}>
                  {i ? <DivisorSeda /> : null}
                  <LinhaPorta
                    faixa={g.ate.slice(0, 7) === grupos[0].ate.slice(0, 7) && grupos.length > 1 ? 'erro' : 'alerta'}
                    titulo={g.titulo}
                    detalhe={`${g.n}x de ${brlCurto(g.valor)} · ${g.faltam === 1 ? 'falta 1' : `faltam ${g.faltam}`}`}
                    valor={brlCurto(g.resta)}
                    abaixo={`até ${curto(`${g.ate.slice(0, 8)}01`)}`}
                    aoTocar={() => setAberto(g)}
                  />
                </View>
              ))}
            </CartaoVidro>
            <Text style={[s.nota, { color: cores['texto-suave'] }]}>Cada parcela também abre sozinha em Finanças, no mês dela, para mudar o valor ou o dia.</Text>
          </>
        )}
      </View>
      <JanelaSeda aberta={!!aberto} titulo={aberto?.titulo ?? ''} aoFechar={() => setAberto(null)}>
        {aberto ? (
          <FormGrupo
            key={aberto.g}
            g={aberto}
            aoSalvar={(titulo, valor) => {
              setAberto(null);
              aviso(`${titulo} salva`, { desfazer: mudarGrupo(aberto.g, k, { titulo, valor }) });
            }}
            aoApagar={() => {
              setAberto(null);
              aviso(`Parcelas que faltavam de ${aberto.titulo} apagadas`, { desfazer: apagarRestantes(aberto.g, k) });
            }}
          />
        ) : null}
      </JanelaSeda>
    </Tela>
  );
}

function FormGrupo({ g, aoSalvar, aoApagar }: { g: Grupo; aoSalvar: (titulo: string, valor: number | null) => void; aoApagar: () => void }) {
  const [titulo, setTitulo] = useState(g.titulo);
  const [valor, setValor] = useState(escrito(g.valor));
  const [e, setE] = useState<Partial<Record<'titulo' | 'valor', string>>>({});
  const salvar = () => {
    const t = titulo.replace(/\s+/g, ' ').trim();
    const v = lerValor(valor);
    const x: typeof e = {};
    if (!t) x.titulo = 'Escreva o nome, como TV.';
    if (v == null || Number.isNaN(v) || v <= 0) x.valor = 'Escreva o valor da parcela, como 150,00.';
    setE(x);
    if (Object.keys(x).length) return;
    aoSalvar(t.slice(0, 32), v === g.valor ? null : (v as number));
  };
  return (
    <View>
      <Campo rotulo="Nome" value={titulo} onChangeText={x => (setTitulo(x), setE({}))} maxLength={32} erro={e.titulo} />
      <Campo
        rotulo="Valor de cada parcela que falta (R$)"
        value={valor}
        onChangeText={x => (setValor(x), setE({}))}
        mascara="decimal"
        erro={e.valor}
        dica={`Muda as ${g.faltam} que faltam, deste mês em diante. As que já passaram ficam como estão.`}
      />
      <View style={s.botoes}>
        <BotaoSeda titulo="Salvar" onPress={salvar} />
        <BotaoSeda titulo="Excluir as parcelas que faltam" contorno onPress={aoApagar} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[4] },
  rotulo: { fontSize: tam(15), fontFamily: FONTE.regular },
  grande: { fontSize: tam(44), letterSpacing: -tam(1), fontFamily: FONTE.media, fontVariant: ['tabular-nums'], marginVertical: ESPACO_SEDA[1] },
  titulo: { fontSize: tam(18), fontFamily: FONTE.media },
  texto: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
  semTopo: { marginTop: 0 },
  nota: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular },
  pequeno: { fontSize: tam(13), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  barras: { flexDirection: 'row', alignItems: 'flex-end', gap: tam(6), marginTop: ESPACO_SEDA[4], minHeight: tam(150) },
  coluna: { flex: 1, alignItems: 'center', gap: tam(4) },
  barra: { alignSelf: 'stretch', borderRadius: RAIO_SEDA.botao / 2 },
  botoes: { gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[3] },
});
