/* Seu perfil › Avisos na Seda (Gus, 10/12/2026, redesenho etapa 2, print 18-aparencia-avisos). As regras são as mesmas de antes
   (get_prefs/set_prefs: as categorias, o limite por dia, o silêncio da noite, o resumo da manhã e avisar a casa quando você conclui;
   valem para a conta toda, e a chave deste aparelho vale só para ele, dados/avisos.ts); mudou só o jeito de mostrar:
   - bloqueado ou sem avisos neste aparelho vira uma faixa curta no alto (o toque explica como liberar ou abre os ajustes do celular);
   - a página abre com a prévia de um aviso, para a pessoa entender o que está ligando;
   - cada chave ganha uma linha curta que diz o que avisa (no lugar do parágrafo longo);
   - Quantos avisos e Silêncio em pílulas, numa linha só. */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Bell, CalendarDays, Check, Clock, CreditCard, House, Moon, ShoppingBasket, Smartphone, Target, Users, type LucideIcon } from 'lucide-react-native';

import { CartaoVidro } from '@/components/ui/Seda';
import { Mya } from '@/components/ui/mya';
import { ChaveSeda, DivisorSeda, FichasSeda, LinhaSeda, SecaoSeda } from '@/components/ui/SedaLista';
import { useAvisos } from '@/dados/avisos';
import { useDados } from '@/dados/dados';
import { CATEGORIAS_AVISO, HORAS_DA_MANHA, HORAS_DA_NOITE, SILENCIOS, usePrefsAvisos, type CasaFaz } from '@/dados/equipe';
import { QUANTOS_AVISOS } from '@/dados/regras/perfilSeda';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

/* a linha curta de cada categoria (o que ela avisa, em poucas palavras) e o ícone */
const DA_CATEGORIA: Record<string, [LucideIcon, string]> = {
  tarefas: [Check, 'A sua vez e o que venceu'],
  contas: [CreditCard, 'Vencendo e quem pagou'],
  compras: [ShoppingBasket, 'Itens novos e compra feita'],
  metas: [Target, 'Resumo de segunda e desafio cumprido'],
  lembretes: [Clock, 'Prazos, documentos e sequência em risco'],
  /* onde a IA aparece, a Mya (DEC-M-069), parada como nas listas */
  mya: [(({ size }: { size?: number }) => <Mya tamanho={Number(size) || tam(20)} parada />) as unknown as LucideIcon, 'Uma ideia por dia, quando dá para resolver'],
};
/* a ordem da tela: tarefas e contas primeiro (o foco na casa) */
const ORDEM = ['tarefas', 'contas', 'compras', 'metas', 'lembretes', 'mya'];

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

/* a prévia de um aviso, como ele chega no celular */
function Previa() {
  const { cores } = useSeda();
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Exemplo de aviso do Homya: Léo pagou a luz, 182 reais e 40 centavos, faltam 2 contas do mês.">
      <View style={[s.previa, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>
        <View style={s.previaTopo}>
          <View style={[s.icone, { backgroundColor: cores.acao }]}>
            <Text style={[s.iconeLetra, { color: cores['acao-texto'] }]}>h</Text>
          </View>
          <Text style={[s.app, { color: cores.texto }]}>Homya</Text>
          <Text style={[s.agora, { color: cores['texto-suave'] }]}>agora</Text>
        </View>
        <Text style={[s.previaTitulo, { color: cores.texto }]}>Léo pagou a luz</Text>
        <Text style={[s.previaTexto, { color: cores['texto-suave'] }]}>R$ 182,40 · faltam 2 contas do mês</Text>
      </View>
      <Nota>Assim chega um aviso no seu celular.</Nota>
    </View>
  );
}

/* "7h30", "21h" */
const horaDe = (m: number) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
const CASA_FAZ: [CasaFaz, string, string][] = [
  ['meu', 'Só o que tem a ver comigo', 'Sua conta, seu item da lista, sua tarefa'],
  ['tudo', 'Tudo o que a casa faz', 'Cada conta paga, compra feita e tarefa feita'],
  ['nada', 'Nada', 'Você vê no app quando abrir'],
];
/* o círculo de escolha única (rádio), com 44 px de toque */
function Escolha({ marcada, rotulo, aoTocar }: { marcada: boolean; rotulo: string; aoTocar: () => void }) {
  const { cores } = useSeda();
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: marcada }} accessibilityLabel={rotulo} onPress={aoTocar} hitSlop={10} style={s.escolhaToque}>
      <View style={[s.escolha, { borderColor: marcada ? cores.texto : cores['texto-suave'], borderWidth: marcada ? tam(7) : 2 }]} />
    </Pressable>
  );
}

export function AvisosSeda() {
  const { dados } = useDados();
  const { p, ligada, categoria, limites, manha, manhaAs, noite, casaFaz, concluir } = usePrefsAvisos();
  const cats = ORDEM.map(k => CATEGORIAS_AVISO.find(c => c[0] === k)).filter((c): c is [string, string, string] => !!c);
  return (
    <View style={s.pagina}>
      <Faixa />
      <Previa />
      {p ? (
        <>
          <SecaoSeda titulo="Quantos avisos">
            <FichasSeda rotulo="Quantos avisos por dia" opcoes={QUANTOS_AVISOS} valor={String(p.cap)} aoMudar={v => limites(Number(v), p.de, p.ate)} />
            <Nota>{`${QUANTOS_AVISOS.find(([n]) => Number(n) === p.cap)?.[1] ?? 'Hoje'}: até ${p.cap} por dia. O que é direto para você e os lembretes que você ligou (água, pomodoro) não contam.`}</Nota>
          </SecaoSeda>

          {/* o seu dia: o resumo da manhã e o fechar o dia, ligados por padrão, cada um na hora escolhida (DEC-M-125, DEC-M-128) */}
          <SecaoSeda titulo="Seu dia">
            <CartaoVidro>
              <LinhaSeda
                icone={CalendarDays}
                titulo="Resumo da manhã"
                detalhe="Um aviso com o seu dia: tarefas, contas, mercado e compromissos"
                fim={<ChaveSeda ligado={p.manha} aoMudar={manha} rotulo="Resumo da manhã" />}
              />
              {p.manha ? (
                <View style={s.fichas}>
                  <FichasSeda
                    rotulo="Hora do resumo da manhã"
                    opcoes={HORAS_DA_MANHA.map(m => [String(m), horaDe(m)] as [string, string])}
                    valor={String(p.manhaAs ?? p.ate * 60 + 30)}
                    aoMudar={v => manhaAs(Number(v))}
                  />
                </View>
              ) : null}
              <DivisorSeda />
              <LinhaSeda
                icone={Moon}
                titulo="Fechar o dia"
                detalhe="À noite, só quando sobrou algo de hoje"
                fim={<ChaveSeda ligado={p.noite} aoMudar={v => noite(v)} rotulo="Fechar o dia" />}
              />
              {p.noite ? (
                <View style={s.fichas}>
                  <FichasSeda
                    rotulo="Hora do fechar o dia"
                    opcoes={HORAS_DA_NOITE.map(m => [String(m), horaDe(m)] as [string, string])}
                    valor={String(p.noiteAs)}
                    aoMudar={v => noite(true, Number(v))}
                  />
                </View>
              ) : null}
            </CartaoVidro>
          </SecaoSeda>

          {/* a casa se mexendo (DEC-M-127): só o que tem a ver com você (padrão), tudo ou nada */}
          {dados.membros.length > 1 ? (
            <SecaoSeda titulo="O que a casa faz">
              <CartaoVidro>
                {CASA_FAZ.map(([k, titulo, detalhe], i) => (
                  <View key={k}>
                    {i ? <DivisorSeda /> : null}
                    <LinhaSeda
                      icone={k === 'meu' ? House : k === 'tudo' ? Users : Bell}
                      titulo={titulo}
                      detalhe={detalhe}
                      aoTocar={() => casaFaz(k)}
                      rotulo={`${titulo}${p.casaFaz === k ? ', escolhido' : ''}`}
                      fim={<Escolha marcada={p.casaFaz === k} rotulo={titulo} aoTocar={() => casaFaz(k)} />}
                    />
                  </View>
                ))}
              </CartaoVidro>
            </SecaoSeda>
          ) : null}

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
              {dados.membros.length > 1 ? (
                <>
                  <DivisorSeda />
                  <LinhaSeda
                    icone={Users}
                    titulo="Quando eu concluir uma tarefa"
                    detalhe={p.notifyDone ? 'Quem mora com você fica sabendo' : 'Fica só no sino do app, sem aviso no celular dos outros'}
                    fim={<ChaveSeda ligado={p.notifyDone} aoMudar={concluir} rotulo="Avisar quando eu concluir uma tarefa" />}
                  />
                </>
              ) : null}
            </CartaoVidro>
            {cats.every(([k]) => !ligada(k)) ? <Nota>Com tudo desligado, chega só o que é direto para você: tarefa que passaram para você, horário marcado e mural da casa.</Nota> : null}
          </SecaoSeda>

          <SecaoSeda titulo="Silêncio">
            <FichasSeda
              rotulo="Silêncio"
              opcoes={SILENCIOS.map(([a, b]) => [`${a}-${b}`, `${a}h às ${b}h`] as [string, string])}
              valor={`${p.de}-${p.ate}`}
              aoMudar={v => {
                const [a, b] = v.split('-').map(Number);
                limites(p.cap, a, b);
              }}
            />
            <Nota>No silêncio não chega nada, só o que você pediu para lembrar na hora.</Nota>
          </SecaoSeda>
        </>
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
