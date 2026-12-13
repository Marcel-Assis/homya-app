/* Dar vontade de voltar ao app todo dia, no Hoje (Gus aprovou os prints em 12/12/2026, project-files/voltar-todo-dia):
   - LinhaDaCasa: uma linha só abaixo do cartão Seu dia com o que a casa fez desde a última vez que você viu ("Ana pagou a Luz e
     Léo comprou leite"). O toque abre a lista; ao fechar, ela some até ter novidade (DEC-M-127). Com "O que a casa faz" em
     "Só o que tem a ver comigo" (o padrão), só o que é seu;
   - FolhaFecharODia: à noite, o que sobrou de hoje com o check e "Amanhã"; "Fechar o dia" passa as tarefas que ficaram para
     amanhã e o cartão fecha com as barras completas (DEC-M-128). As regras sem tela moram em src/dados/regras/voltar.ts. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { FolhaSeda } from '@/components/ui/JanelaSeda';
import { BotaoPilula, DivisorSeda } from '@/components/ui/SedaLista';
import { useDados } from '@/dados/dados';
import { MyaNoFecharODia } from '@/components/eu/EnergiaDaMya';
import { chamarFuncao } from '@/dados/fila';
import type { ItemHoje, Tarefa } from '@/dados/regras/hoje';
import { segmentos } from '@/dados/regras/hojeSeda';
import { linhaDasNovidades, novidadesDaCasa } from '@/dados/regras/voltar';
import { gravar, ler } from '@/lib/guardado';
import { hojeStr, hora } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const CHAVE_VISTA = (eu: string) => `homya-casa-vista-${eu}`;
const iniciais = (n: string) => n.trim().charAt(0).toUpperCase() || '?';

/* a linha "Desde ontem na casa" (some sem novidade, sem casa ou com "Nada") */
export function LinhaDaCasa() {
  const { dados, eu } = useDados();
  const { cores } = useSeda();
  const [desde, setDesde] = useState<string | null>(null);
  const [aberta, setAberta] = useState(false);
  useEffect(() => {
    if (!eu) return;
    let vivo = true;
    ler<string | null>(CHAVE_VISTA(eu), null).then(v => vivo && setDesde(v ?? new Date(Date.now() - 24 * 3600e3).toISOString()));
    return () => {
      vivo = false;
    };
  }, [eu]);
  const novidades = useMemo(
    () =>
      eu && desde && dados.membros.length > 1
        ? novidadesDaCasa({
            eu, membros: dados.membros, desde, modo: dados.perfil.casaFaz ?? 'meu', contas: dados.contas, pagamentos: dados.pagamentosHarmonia,
            tarefas: dados.tarefas, conclusoes: dados.conclusoes, idas: dados.idas, itensIdas: dados.itensIdas,
          })
        : [],
    [eu, desde, dados.membros, dados.perfil.casaFaz, dados.contas, dados.pagamentosHarmonia, dados.tarefas, dados.conclusoes, dados.idas, dados.itensIdas],
  );
  const linha = desde ? linhaDasNovidades(novidades, desde, hojeStr()) : null;
  if (!linha || !eu) return null;
  const fechar = () => {
    setAberta(false);
    const agora = new Date().toISOString();
    setDesde(agora);
    void gravar(CHAVE_VISTA(eu), agora);
  };
  const rosto = (uid: string, k: number) => {
    const n = dados.membros.findIndex(m => m.user_id === uid);
    const fundo = cores[n % 2 ? 'morador-2' : 'morador-1'], letra = cores[n % 2 ? 'morador-2-texto' : 'morador-1-texto'];
    const nome = dados.membros[n]?.display_name ?? '';
    return (
      <View key={uid} style={[s.rosto, { backgroundColor: fundo, borderColor: cores.superficie }, k > 0 && s.rostoJunto]}>
        <Text style={[s.rostoLetra, { color: letra }]}>{iniciais(nome)}</Text>
      </View>
    );
  };
  return (
    <>
      <CartaoVidro>
        <Pressable accessibilityRole="button" accessibilityLabel={`${linha.titulo}. ${linha.detalhe}. Ver o que a casa fez`} onPress={() => setAberta(true)} style={s.linha}>
          <View style={s.rostos}>{linha.rostos.map(rosto)}</View>
          <View style={s.textos}>
            <Text style={[s.titulo, { color: cores.texto }]} numberOfLines={2}>
              {linha.titulo}
            </Text>
            <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{linha.detalhe}</Text>
          </View>
          <ChevronRight color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
        </Pressable>
      </CartaoVidro>
      <FolhaSeda aberta={aberta} titulo={linha.detalhe.split(' · ')[0]} aoFechar={fechar}>
        {novidades.map((n, i) => (
          <View key={n.id}>
            {i ? <DivisorSeda /> : null}
            <View style={s.novidade}>
              {rosto(n.uid, 0)}
              <Text style={[s.titulo, s.textos, { color: cores.texto }]}>{n.texto}</Text>
              <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{quandoFoi(n.quando)}</Text>
            </View>
          </View>
        ))}
        <View style={s.botao}>
          <BotaoSeda titulo="Pronto" onPress={fechar} />
        </View>
      </FolhaSeda>
    </>
  );
}

/* "15h30" hoje, "ontem" ou "12/12" */
const quandoFoi = (iso: string) => {
  const d = new Date(iso), dia = hojeStr(d), hoje = hojeStr();
  if (dia === hoje) return hora(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
  const ontem = new Date();
  ontem.setDate(ontem.getDate() - 1);
  return dia === hojeStr(ontem) ? 'ontem' : `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
};

/* ---------- Fechar o dia ---------- */
export function FolhaFecharODia({
  aberta, itens, feitas, aoFechar, aoMarcar, aoAdiar,
}: {
  aberta: boolean;
  /* o que sobrou de hoje (sobrouDoDia) */
  itens: ItemHoje[];
  /* quantas já foram feitas hoje (as barras) */
  feitas: number;
  aoFechar: () => void;
  aoMarcar: (i: ItemHoje) => void;
  /* passa a tarefa para amanhã e devolve o desfazer */
  aoAdiar: (t: Tarefa) => () => void;
}) {
  const { cores } = useSeda();
  const { mudar } = useDados();
  /* o que foi para amanhã nesta noite: fica guardado ao sair da folha para pagar uma conta e voltar (só zera no dia seguinte) */
  const [mov, setMov] = useState<{ dia: string; ids: string[] }>({ dia: hojeStr(), ids: [] });
  const movidas = mov.dia === hojeStr() ? mov.ids : [];
  const setMovidas = (f: (m: string[]) => string[]) => setMov({ dia: hojeStr(), ids: f(movidas) });
  const total = feitas + itens.length;
  const fechar = () => {
    /* o que ficou sem marcar e é tarefa vai para amanhã, também as de dentro de um bloco que ainda estão abertas;
       a conta, a etapa e a refeição ficam como estão */
    const resto = itens.flatMap(i => (i.tipo === 'tarefa' ? [i.t] : i.tipo === 'bloco' ? i.dentro : []));
    resto.forEach(t => aoAdiar(t));
    const dia = hojeStr(), n = movidas.length + resto.length;
    mudar(d => ({ ...d, perfil: { ...d.perfil, fechados: [...(d.perfil.fechados ?? []).filter(f => f[0] !== dia), [dia, feitas, n]] } }));
    chamarFuncao('close_day', { p_day: dia, p_done: feitas, p_moved: n }, null);
    aoFechar();
  };
  const tarefasNoResto = itens.some(i => i.tipo === 'tarefa' || (i.tipo === 'bloco' && i.dentro.length > 0));
  return (
    <FolhaSeda aberta={aberta} titulo="Fechar o dia" aoFechar={aoFechar}>
      <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>
        {/* o mesmo jeito de contar do cartão Seu dia ("1 de 4 feitas") */}
        {itens.length ? `${feitas} de ${total} ${total === 1 ? 'feita' : 'feitas'}. ${itens.length === 1 ? 'Falta 1.' : `Faltam ${itens.length}.`}` : 'Tudo feito por hoje.'}
      </Text>
      {total ? (
        <View style={s.barra} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: feitas }}>
          {/* a mesma barra do cartão Seu dia (até 8 segmentos) */}
          {segmentos(feitas, total).map((cheio, k) => (
            <View key={k} style={[s.segmento, { backgroundColor: cheio ? cores.ok : cores.barra }]} />
          ))}
        </View>
      ) : null}
      {/* a Mya de agora (a energia da Mya, DEC-M-172): sem bronca, cheia ou não */}
      <MyaNoFecharODia />
      {itens.map((i, k) => (
        <View key={i.id}>
          {k ? <DivisorSeda /> : null}
          <View style={s.item}>
            <View style={s.textos}>
              <Text style={[s.titulo, { color: cores.texto }]}>{i.titulo}</Text>
              {/* o que venceu na cor de erro, como no cartão e nas listas (pente fino de UX, Gus 13/12/2026) */}
              {i.detalhe[0] ? <Text style={[s.detalhe, { color: /^(venceu|atrasad)/i.test(i.detalhe[0]) ? cores.erro : cores['texto-suave'] }]}>{i.detalhe[0]}</Text> : null}
            </View>
            {i.tipo === 'tarefa' ? (
              /* o mesmo botão "Amanhã" do cartão Seu dia */
              <BotaoPilula
                titulo="Amanhã"
                rotulo={`Passar ${i.titulo} para amanhã`}
                aoTocar={() => {
                  aoAdiar(i.t);
                  setMovidas(m => [...m, i.id]);
                }}
              />
            ) : null}
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: false }} accessibilityLabel={`Feito: ${i.titulo}`} onPress={() => aoMarcar(i)} hitSlop={10} style={s.checkToque}>
              <View style={[s.check, { borderColor: cores['texto-suave'] }]} />
            </Pressable>
          </View>
        </View>
      ))}
      {movidas.length ? (
        <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{movidas.length === 1 ? '1 foi para amanhã.' : `${movidas.length} foram para amanhã.`}</Text>
      ) : null}
      <View style={s.botao}>
        <BotaoSeda titulo="Fechar o dia" onPress={fechar} />
        {tarefasNoResto ? <Text style={[s.nota, { color: cores['texto-suave'] }]}>O que ficar sem marcar vai para amanhã.</Text> : null}
      </View>
    </FolhaSeda>
  );
}

const s = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque },
  rostos: { flexDirection: 'row' },
  rosto: { width: tam(24), height: tam(24), borderRadius: tam(12), alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  rostoJunto: { marginLeft: -tam(8) },
  rostoLetra: { fontFamily: FONTE.forte, fontSize: tam(11) },
  textos: { flex: 1 },
  titulo: { fontFamily: FONTE.regular, fontSize: tam(15), lineHeight: tam(20) },
  detalhe: { fontFamily: FONTE.regular, fontSize: tam(13), marginTop: 2 },
  novidade: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque, paddingVertical: ESPACO_SEDA[2] },
  botao: { marginTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[2] },
  nota: { fontFamily: FONTE.regular, fontSize: tam(13), textAlign: 'center' },
  barra: { flexDirection: 'row', gap: tam(3), marginVertical: ESPACO_SEDA[3] },
  segmento: { flex: 1, height: tam(6), borderRadius: tam(3) },
  item: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], minHeight: ESPACO_SEDA.toque, paddingVertical: ESPACO_SEDA[2] },
  checkToque: { minWidth: ESPACO_SEDA.toque, minHeight: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  check: { width: tam(26), height: tam(26), borderRadius: tam(13), borderWidth: 2 },
});
