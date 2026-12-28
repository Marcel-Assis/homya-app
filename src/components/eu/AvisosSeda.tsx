/* Ajustes › Avisos na Seda (Gus, 10/12/2026, redesenho etapa 2, print 18-aparencia-avisos). As regras são as mesmas de antes
   (get_prefs/set_prefs: as categorias, o limite por dia, o silêncio da noite, o resumo da manhã e avisar a casa quando você conclui;
   valem para a conta toda, e a chave deste aparelho vale só para ele, dados/avisos.ts); mudou só o jeito de mostrar:
   - bloqueado ou sem avisos neste aparelho vira uma faixa curta no alto (o toque explica como liberar ou abre os ajustes do celular);
   - a página abre com a prévia de um aviso, para a pessoa entender o que está ligando;
   - cada chave ganha uma linha curta que diz o que avisa (no lugar do parágrafo longo);
   - Quantos avisos e Silêncio em pílulas, numa linha só.
   Desde 27/12/2026 (DEC-M-249): a faixa deste aparelho e três chaves (contas, tarefas, compras). */
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Bell, CalendarDays, Check, CreditCard, ShoppingBasket, Smartphone, type LucideIcon } from 'lucide-react-native';

import { CartaoVidro } from '@/components/ui/Seda';
import { ChaveSeda, DivisorSeda, LinhaSeda, SecaoSeda } from '@/components/ui/SedaLista';
import { useAvisos } from '@/dados/avisos';
import { CATEGORIAS_AVISO, usePrefsAvisos } from '@/dados/equipe';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

/* a linha curta de cada categoria (o que ela avisa, em poucas palavras) e o ícone */
const DA_CATEGORIA: Record<string, [LucideIcon, string]> = {
  contas: [CreditCard, 'Vencendo e quando alguém pagou'],
  tarefas: [Check, 'A sua vez e o que venceu'],
  compras: [ShoppingBasket, 'A lista e o que está acabando'],
  semana: [CalendarDays, 'Domingo às 19h, como foi a semana da casa'],
};
/* enxugado (Gus 27/12/2026, DEC-M-249): as três chaves da casa e o Resumo da semana (DEC-M-247, decidido junto). Quantos avisos por
   dia, o silêncio, o resumo da manhã, o fechar o dia, o que a casa faz e avisar quando eu concluir saíram da tela: o Homya cuida
   sozinho do silêncio da noite e do limite do dia */
const ORDEM = ['contas', 'tarefas', 'compras', 'semana'];

function Nota({ children }: { children: string }) {
  const { cores } = useSeda();
  return <Text style={[s.nota, { color: cores['texto-suave'] }]}>{children}</Text>;
}

/* a faixa do alto quando os avisos não chegam neste aparelho; o toque mostra como liberar (web) ou abre os ajustes do celular */
function Faixa() {
  const { cores } = useSeda();
  const { estado, mudar, naWeb, abrirAjustesDoCelular } = useAvisos();
  const [aberta, setAberta] = useState(false);
  if (estado === 'carregando') return null;
  /* pode ligar neste aparelho: a chave, como antes (vale só para este aparelho) */
  if (estado === 'ligado' || estado === 'desligado')
    return (
      <CartaoVidro>
        <LinhaSeda
          icone={Smartphone}
          titulo="Avisos neste aparelho"
          detalhe="O que chega vale para todos os seus aparelhos. Desligar vale só para este."
          fim={<ChaveSeda ligado={estado === 'ligado'} aoMudar={mudar} rotulo="Avisos neste aparelho" />}
        />
      </CartaoVidro>
    );
  const [titulo, como] =
    estado === 'instalar'
      ? ['Os avisos chegam com o Homya na Tela de Início', 'No Safari, toque em Compartilhar › Adicionar à Tela de Início e abra o Homya por lá.']
      : estado === 'indisponivel'
        ? [
            naWeb ? 'Este navegador não recebe avisos' : 'Este aparelho não recebe avisos',
            naWeb ? 'No celular, abra o homya.app no Chrome (Android) ou pela Tela de Início (iPhone).' : 'Simulador ou app sem o serviço de avisos.',
          ]
        : naWeb
          ? ['Os avisos estão bloqueados neste navegador', 'Libere nos ajustes do site (o cadeado ao lado do endereço) ou nos ajustes do celular.']
          : ['Os avisos estão desligados no celular', 'Toque para abrir os ajustes do celular e ligar.'];
  const toque = estado === 'bloqueado' && !naWeb ? abrirAjustesDoCelular : () => setAberta(a => !a);
  return (
    <View style={[s.faixa, { borderColor: cores.alerta, backgroundColor: cores['alerta-fundo'] }]}>
      <LinhaSeda icone={Bell} titulo={titulo} detalhe={aberta ? como : 'Toque para ver como liberar'} aoTocar={toque} rotulo={`${titulo}. ${aberta ? como : 'Toque para ver como liberar'}`} />
    </View>
  );
}



export function AvisosSeda() {
  const { p, ligada, categoria } = usePrefsAvisos();
  const cats = ORDEM.map(k => CATEGORIAS_AVISO.find(c => c[0] === k)).filter((c): c is [string, string, string] => !!c);
  return (
    <View style={s.pagina}>
      <Faixa />
      {p ? (
        <SecaoSeda titulo="O que avisar">
          <CartaoVidro>
            {cats.map(([k, nome], i) => {
              const [I, curto] = DA_CATEGORIA[k] ?? [Bell, ''];
              return (
                <View key={k}>
                  {i ? <DivisorSeda /> : null}
                  <LinhaSeda icone={I} titulo={nome} detalhe={curto} fim={<ChaveSeda ligado={ligada(k)} aoMudar={v => categoria(k, v)} rotulo={nome} />} />
                </View>
              );
            })}
          </CartaoVidro>
          <Nota>O Homya não avisa de madrugada e não manda aviso demais num dia só.</Nota>
        </SecaoSeda>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  pagina: { gap: ESPACO_SEDA[6] },
  fichas: { paddingBottom: ESPACO_SEDA[3] },
  escolhaToque: { minWidth: ESPACO_SEDA.toque, minHeight: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  escolha: { width: tam(22), height: tam(22), borderRadius: tam(11) },
  nota: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(20), marginTop: ESPACO_SEDA[2], paddingHorizontal: 2 },
  faixa: { borderWidth: 1, borderRadius: RAIO_SEDA.cartao, paddingHorizontal: ESPACO_SEDA[4] },
  previa: { borderWidth: 1, borderRadius: RAIO_SEDA.cartao, padding: ESPACO_SEDA[4] },
  previaTopo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], marginBottom: ESPACO_SEDA[2] },
  icone: { width: 22, height: 22, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  iconeLetra: { fontFamily: FONTE.forte, fontSize: tam(12) },
  app: { fontFamily: FONTE.media, fontSize: tam(14) },
  agora: { fontFamily: FONTE.regular, fontSize: tam(13), marginLeft: 'auto' },
  previaTitulo: { fontFamily: FONTE.media, fontSize: tam(15) },
  previaTexto: { fontFamily: FONTE.regular, fontSize: tam(14), marginTop: 2 },
});
