/* O que a planilha fazia, dentro de Finanças (Gus, 06/12/2026, "Finanças à altura do nome"):
   - Levar para a planilha: o mês do Extrato num arquivo que abre no Excel e no Google Planilhas (regras/exportar.ts);
   - Colar o extrato do banco: as linhas copiadas do app do banco viram gastos de uma vez, conferidos antes (regras/extrato.ts).
   As duas abrem pelo "Mais de Finanças", no fim da aba. */
import { useCallback, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';

import { Campo, LinhaChave, useAviso } from '@/components/ui';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { BotaoSeda } from '@/components/ui/Seda';
import { DivisorSeda } from '@/components/ui/SedaLista';
import { nomeDoTipo } from '@/components/dinheiro/tipos';
import { compartilharArquivo } from '@/dados/compartilharArquivo';
import { useDados } from '@/dados/dados';
import { useDinheiro } from '@/dados/dinheiro';
import { BOLSO_CASA, BOLSO_PESSOAL, bolsoParaGravar, extratoDoMes, mesDinheiro, type DadosDinheiro, type Vista } from '@/dados/regras/dinheiro';
import { csvDoMes } from '@/dados/regras/planilha';
import { lerExtrato } from '@/dados/regras/extrato';
import { brl, hojeStr, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* baixa (web) ou compartilha (celular) o CSV do mês, na vista aberta: d são os dados já recortados pelo bolso da aba
   (useFiltroDeBolso), para a planilha ter só o que a tela mostra (Codex no #385) */
export function useLevarParaPlanilha(d: DadosDinheiro, mes: string, vista: Vista) {
  const { eu } = useDados();
  const aviso = useAviso();
  return useCallback(async () => {
    const texto = csvDoMes(extratoDoMes(d, mesDinheiro(d, mes, eu ?? '', hojeStr(), false, vista), eu ?? ''), nomeDoTipo);
    const nome = `homya-financas-${mes.slice(0, 7)}.csv`;
    if (Platform.OS === 'web') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
      a.download = nome;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1000);
      return aviso(`Planilha de ${nomeMes(mes)} baixada. Abra no Excel ou no Google Planilhas.`);
    }
    await compartilharArquivo(nome, texto, 'text/csv', 'public.comma-separated-values-text').catch(() => aviso('Não deu para abrir o Compartilhar. Tente de novo.'));
  }, [d, eu, mes, vista, aviso]);
}

/* bolso: o da aba aberta (Empresa…), vista: Pessoal, Casa ou Tudo. O extrato do banco é da pessoa: nasce "Só eu", a não ser que a aba
   aberta seja a Casa; a pessoa troca antes de anotar (Codex no #385: gasto pessoal não pode ir para a casa ver sem escolha) */
export function JanelaColarExtrato({ aberta, aoFechar, bolso, vista }: { aberta: boolean; aoFechar: () => void; bolso: string | null; vista: Vista }) {
  return (
    <JanelaSeda aberta={aberta} titulo="Colar o extrato do banco" aoFechar={aoFechar}>
      {aberta ? <ColarExtrato aoFechar={aoFechar} bolsoInicial={bolso ?? (vista === 'casa' ? BOLSO_CASA : BOLSO_PESSOAL)} /> : null}
    </JanelaSeda>
  );
}

function ColarExtrato({ aoFechar, bolsoInicial }: { aoFechar: () => void; bolsoInicial: string }) {
  const { cores } = useSeda();
  const aviso = useAviso();
  const { anotarGasto } = useDinheiro();
  const [texto, setTexto] = useState('');
  const [fora, setFora] = useState<Set<number>>(new Set());
  const [bolso, setBolso] = useState(bolsoInicial);
  const daCasa = bolso === BOLSO_CASA;
  const linhas = useMemo(() => lerExtrato(texto, hojeStr()), [texto]);
  const escolhidas = linhas.map((l, i) => ({ l, i })).filter(({ l, i }) => !l.entrada && !fora.has(i));
  const total = escolhidas.reduce((s, x) => s + x.l.valor, 0);
  const trocar = (i: number) =>
    setFora(f => {
      const n = new Set(f);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  const anotar = () => {
    const desfazer = escolhidas.map(({ l }) => anotarGasto({ title: l.titulo, amount: l.valor, category: l.tipo, day: l.dia, ...bolsoParaGravar(bolso) }));
    aoFechar();
    aviso(`${escolhidas.length} ${escolhidas.length === 1 ? 'gasto anotado' : 'gastos anotados'}: ${brl(total)}`, { desfazer: () => desfazer.forEach(f => f()) });
  };
  return (
    <View style={s.tudo}>
      <Text style={[s.texto, { color: cores['texto-suave'] }]}>
        No app do banco, copie as linhas do extrato e cole aqui. O Homya acha a data, o nome e o valor. Você confere antes de anotar.
      </Text>
      <View>
        <LinhaChave titulo="A casa vê estes gastos" ligado={daCasa} aoMudar={v => setBolso(v ? BOLSO_CASA : bolsoInicial === BOLSO_CASA ? BOLSO_PESSOAL : bolsoInicial)} />
        <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>
          {daCasa ? 'Entram na Casa: quem mora com você vê.' : bolso === BOLSO_PESSOAL ? 'Só você vê.' : `Entram em ${bolso}: só você vê.`}
        </Text>
      </View>
      <Campo rotulo="Extrato do banco" value={texto} onChangeText={setTexto} multiline placeholder={'05/12 PIX ENVIADO Ana -150,00\n06/12 Supermercado 123,45'} />
      {linhas.length ? (
        <View>
          {linhas.map((l, i) => {
            const marcado = !l.entrada && !fora.has(i);
            return (
              <View key={`${i}${l.titulo}`}>
                {i ? <DivisorSeda /> : null}
                <Pressable
                  disabled={l.entrada}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: marcado, disabled: l.entrada }}
                  accessibilityLabel={`${l.titulo}, ${brl(l.valor)}${l.entrada ? ', entrada, fica de fora' : ''}`}
                  onPress={() => trocar(i)}
                  style={s.linha}>
                  <View style={s.flex}>
                    <Text style={[s.nome, { color: l.entrada ? cores['texto-suave'] : cores.texto }]}>{l.titulo}</Text>
                    <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>
                      {[`${l.dia.slice(8, 10)}/${l.dia.slice(5, 7)}`, l.entrada ? 'entrada, fica de fora' : nomeDoTipo(l.tipo)].join(' · ')}
                    </Text>
                  </View>
                  <Text style={[s.valor, { color: l.entrada ? cores['texto-suave'] : cores.texto }]}>{brl(l.valor)}</Text>
                  <View style={[s.check, { borderColor: cores['texto-suave'] }, marcado && { backgroundColor: cores.acao, borderColor: cores.acao }]}>
                    {marcado ? <Check color={cores['acao-texto']} size={tam(16)} strokeWidth={2.5} /> : null}
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>
      ) : texto.trim() ? (
        <Text style={[s.texto, { color: cores['texto-suave'] }]}>Não achamos valores nessas linhas. Cada linha precisa ter um valor, como 123,45.</Text>
      ) : null}
      <BotaoSeda
        titulo={escolhidas.length ? `Anotar ${escolhidas.length} ${escolhidas.length === 1 ? 'gasto' : 'gastos'} · ${brl(total)}` : 'Anotar gastos'}
        disabled={!escolhidas.length}
        onPress={anotar}
      />
    </View>
  );
}

const s = StyleSheet.create({
  tudo: { gap: ESPACO_SEDA[4], paddingBottom: ESPACO_SEDA[5] },
  texto: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  linha: { minHeight: ESPACO_SEDA.toque, flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[2] },
  flex: { flex: 1, gap: tam(2) },
  nome: { fontSize: tam(16), fontFamily: FONTE.media },
  detalhe: { fontSize: tam(13), fontFamily: FONTE.regular },
  valor: { fontSize: tam(15), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  check: { width: tam(26), height: tam(26), borderRadius: tam(13), borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
