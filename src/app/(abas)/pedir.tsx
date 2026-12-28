/* Peça ao Homya (Gus, 04/12/2026, prints v15 em homya-casa-visual/v15-pedido): o pedido por frase, na Homya Seda. Abre pelo campo da IA
   do alto das abas. A pessoa escreve; a IA do Homya (Haiku, rota /chat do homya-mcp, os mesmos blocos do conector) responde e traz cada
   mudança num cartão com Aplicar e Agora não; o que foi aplicado ganha Desfazer. Nada muda sem o toque em Aplicar. A conversa fica só
   neste aparelho (chatH2.ts). Só no Plus (Gus 06/12/2026, v200): no Grátis, o convite do Plus; o servidor confere a cota de novo. */
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type TextStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { continuaAConversa, soltarCampoDePassagem, tomarFalaDoChat, tomarFocoDoChat } from '@/dados/focoDoChat';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowUp, Bug, Check, ChevronLeft, History, Mic, Square, SquarePen, Trash2 } from 'lucide-react-native';
import { JanelaFale } from '@/components/eu/Ajuda';

import { BotaoSeda, CartaoDestaque, CartaoVidro, ContornoNeon, type DadosDoDestaque, FundoLuz, JanelaSeda, MOV, Pilula, useAviso, useMenosMovimento } from '@/components/ui';
import { recolherMenu } from '@/components/ui/rolagem';
import { Mya, type MomentoMya } from '@/components/ui/mya';
import { BarraSeda } from '@/components/ui/SedaLista';
import { useFala } from '@/dados/fala';
import { Escolhas, Marca, useEscolhas } from '@/components/seda/EscolhasDaIA';
import { itensComMarca, marcarItem, minutosDe, tempo, totalDoPacote, type Escolha } from '@/dados/regras/escolhasDoCartao';
import { rodapeAoRolar, type RodapeDoChat } from '@/dados/regras/rodapeDoChat';
import { esperaDoCartao } from '@/dados/regras/esperaDoChat';
import { ESCRITA_MS, passoDaEscrita } from '@/dados/regras/escritaDaMya';
import { sugestoesDoChat, tipoDaSugestao } from '@/dados/regras/sugestoesIA';
import {
  MAX_LETRAS,
  aplicarLoteNoServidor,
  aplicarNoServidor,
  apagarConversaLocal,
  lerConversas,
  recentesParaEnviar,
  novaConversaId,
  quandoDaConversa,
  type ConversaSalva,
  CAMPOS_DO_CARTAO,
  casaDaProposta,
  editarProposta,
  editavel,
  ehPacote,
  resumoEditado,
  valoresDoCartao,
  guardarConversaLocal,
  lerConversaLocal,
  mensagemDaPessoa,
  partesDoPacote,
  gruposDoPacote,
  ROTULO_DO_GRUPO,
  valorDeAntes,
  type GrupoDoPacote,
  perguntar,
  semIds,
  buscarUso,
  textoDoUso,
  type UsoIA,
  type MensagemChat,
  type PropostaNaConversa,
} from '@/dados/chatH2';
import { guardarUso, useUsoGuardado } from '@/dados/usoIA';
import { abrirLink } from '@/lib/abrirLink';
import { brl, mesChave } from '@/lib/datas';
import { medirIA } from '@/dados/uso';
import { useDados } from '@/dados/dados';
import { aceitarConsentimentoIA, lerConsentimentoIA } from '@/dados/consentimentoIA';
import { ConsentimentoIA } from '@/components/seda/ConsentimentoIA';
import { useHabitos } from '@/dados/habitos';
import { useIALiberada } from '@/dados/homya2';
import { JanelaPlanos } from '@/components/eu/Planos';
import { BotaoMaisPedidos } from '@/components/eu/BotaoMaisPedidos';
import { mostraMaisPedidos } from '@/dados/regras/loja';
import { limite, planoDe, presenteLivre, textoDoConvite, usado } from '@/dados/regras/planos';
import { deUmaVez, foraDoLimite, semRepetir } from '@/dados/regras/anotar';
import { responderBasica, textoDoAnotado, textoDoForaDoLimite, type ModeloDoPlus } from '@/dados/regras/myaBasica';
import { usePerfil } from '@/dados/perfil';
import { hojeStr } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { margemDaColuna, useComputador } from '@/tema/largura';
import { LETRA_DO_CAMPO, tam } from '@/tema/escala';

const SEM_VOLTA = new Set(['concluir_tarefa']);

const hojeLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
type Editar = (args: Record<string, unknown>, resumo: string) => void;

/* Editar uma mudança antes de aplicar (Gus 04/12, prints aprovados): os campos abrem dentro do próprio cartão, o erro fica embaixo do
   campo e "Pronto" volta para a linha já com a frase nova. Nada vai para o servidor aqui: só muda o que o Aplicar vai mandar. */
function EdicaoDoCartao({ p, aoPronto, aoCancelar }: { p: PropostaNaConversa; aoPronto: Editar; aoCancelar: () => void }) {
  const { cores } = useSeda();
  const campos = CAMPOS_DO_CARTAO[p.bloco] ?? [];
  const [valores, setValores] = useState(() => valoresDoCartao(p));
  const [erros, setErros] = useState<Record<string, string>>({});
  const pronto = () => {
    const r = editarProposta(p, valores, hojeLocal());
    if ('erros' in r) return setErros(r.erros);
    aoPronto(r.args, resumoEditado(p.bloco, r.args, p.resumo));
  };
  const campo = (c: (typeof campos)[number], primeiro: boolean) => (
    <View key={c.chave} style={s.vazio}>
      <Text style={[s.rotuloCampo, { color: cores['texto-suave'] }]}>{c.rotulo}</Text>
      <TextInput
        value={valores[c.chave] ?? ''}
        onChangeText={t => setValores(v => ({ ...v, [c.chave]: t }))}
        accessibilityLabel={c.rotulo}
        autoFocus={primeiro}
        keyboardType={c.tipo === 'texto' ? 'default' : c.tipo === 'valor' ? 'decimal-pad' : 'numbers-and-punctuation'}
        placeholder={c.tipo === 'dia' ? 'dd/mm' : c.tipo === 'hora' ? 'hh:mm' : undefined}
        placeholderTextColor={cores['texto-suave']}
        maxLength={c.tipo === 'texto' ? (c.max ?? 80) + 10 : 12}
        style={[s.campoCartao, { color: cores.texto, backgroundColor: cores.superficie, borderColor: erros[c.chave] ? cores.erro : cores.borda }]}
      />
      {erros[c.chave] ? (
        <Text style={[s.notaLinha, { color: cores.erro }]} accessibilityLiveRegion="polite">{erros[c.chave]}</Text>
      ) : null}
    </View>
  );
  /* dia e hora lado a lado; o resto um embaixo do outro */
  const par = campos.findIndex(c => c.tipo === 'dia');
  const juntos = par >= 0 && campos[par + 1]?.tipo === 'hora';
  return (
    <View style={[s.edicao, { backgroundColor: cores['superficie-2'] }]}>
      {campos.map((c, i) =>
        juntos && i === par + 1 ? null : juntos && i === par ? (
          <View key={c.chave} style={s.lado}>
            {campo(c, false)}
            {campo(campos[par + 1], false)}
          </View>
        ) : (
          campo(c, i === 0)
        ),
      )}
      <View style={s.duas}>
        <BotaoSeda titulo="Cancelar" contorno onPress={aoCancelar} />
        <BotaoSeda titulo="Pronto" onPress={pronto} rotulo="Pronto, guardar a mudança no cartão" />
      </View>
    </View>
  );
}

/* o exemplo do Grátis: uma conversa de verdade do jeito que a IA responde, sem nomes de pessoas, apagada, sem toque e fora do
   leitor de tela (quem lê ouve só o convite) */
const EXEMPLO: { pedido: string; resposta: string; destaque: DadosDoDestaque; itens: string[]; botao: string }[] = [
  {
    pedido: 'Monta uma rotina de limpeza para a casa, dividindo entre os moradores',
    resposta: 'Montei 4 tarefas da casa, revezando entre vocês, com o mais pesado no sábado de manhã. É só tocar em Aplicar.',
    destaque: { rotulo: 'PRONTO PARA APLICAR', valor: '4 tarefas', pilula: 'revezando', tom: 'ok', detalhe: 'Banheiro, lixo, aspirar e roupa de cama.' },
    itens: ['Lavar o banheiro, todo sábado às 10h', 'Tirar o lixo, todo dia às 21h, revezando', 'Aspirar a casa, a cada 3 dias', 'Trocar a roupa de cama, a cada 14 dias'],
    botao: 'Aplicar',
  },
  {
    pedido: 'Monta o cardápio da semana e põe na lista o que falta',
    resposta: 'Montei 5 jantares simples, sem repetir, e separei o que falta comprar. Vai tudo para a lista da casa.',
    destaque: { rotulo: 'PRONTO PARA APLICAR', valor: '5 jantares', pilula: '6 na lista', tom: 'ok', detalhe: 'De segunda a sexta, sem repetir.' },
    itens: ['Pôr na lista: frango, arroz, brócolis, ovos, tomate e queijo', 'Criar a tarefa "Descongelar o frango", quarta às 8h'],
    botao: 'Aplicar',
  },
];
/* a resposta da Mya: ela grande (56 px) na coluna da esquerda e a resposta alinhada a ela, como numa conversa
   (Gus 10/12/2026, print 23 "A. Ao lado") */
function RespostaDaMya({ momento, animada, children }: { momento?: MomentoMya; animada?: boolean; children: ReactNode }) {
  return (
    <View style={s.resposta}>
      <View style={s.respostaMya} accessibilityLabel="Mya" accessible>
        <Mya tamanho={tam(66)} momento={momento} parada={!animada} />
      </View>
      <View style={s.respostaCorpo}>{children}</View>
    </View>
  );
}

/* o texto da Mya crescendo aos poucos (regras/escritaDaMya.ts); começa de "de" (o que já apareceu enquanto chegava) e avisa a cada passo */
function TextoCrescente({ texto, de = 0, estilo, aoMostrar, aoAcabar }: { texto: string; de?: number; estilo: StyleProp<TextStyle>; aoMostrar?: (n: number) => void; aoAcabar?: () => void }) {
  const menos = useMenosMovimento();
  const [n, setN] = useState(() => (menos ? texto.length : Math.min(de, texto.length)));
  const acabou = useRef(aoAcabar);
  acabou.current = aoAcabar;
  useEffect(() => {
    if (menos || n >= texto.length) {
      if (n >= texto.length) acabou.current?.();
      return;
    }
    const t = setTimeout(() => setN(x => x + passoDaEscrita(texto.length - x)), ESCRITA_MS);
    return () => clearTimeout(t);
  }, [n, texto.length, menos]);
  useEffect(() => aoMostrar?.(n), [n, aoMostrar]);
  return <Text style={estilo}>{menos ? texto : texto.slice(0, n)}</Text>;
}

/* a conversa da Mya básica do Grátis (DEC-M-080): fica só nesta tela, sem ir à IA; o que foi anotado tem Desfazer */
type MsgBasica =
  | { id: string; papel: 'pessoa'; texto: string }
  | { id: string; papel: 'mya'; texto: string; desfazer?: () => void; desfeito?: boolean }
  | { id: string; papel: 'plus'; modelo: ModeloDoPlus };

/* o pedido que pede pensamento, no Grátis: como a Mya faria no Plus (modelo fixo pelo assunto) e o convite */
function CartaoDoModelo({ modelo, botao, aoConvite }: { modelo: ModeloDoPlus; botao: string | null; aoConvite: () => void }) {
  const { cores } = useSeda();
  return (
    <CartaoVidro>
      <View style={{ gap: ESPACO_SEDA[3] }}>
        <Text style={[s.p, { color: cores.texto }]}>Essa eu monto no Plus. Ficaria assim:</Text>
        {modelo.linhas.map(([t, d]) => (
          <View key={t} style={s.itemExemplo}>
            <View style={[s.faixaModelo, { backgroundColor: cores.marca }]} />
            <View style={{ flex: 1 }}>
              <Text style={[s.itemExemploTexto, { color: cores.texto }]}>{t}</Text>
              <Text style={[s.nota, { color: cores['texto-suave'] }]}>{d}</Text>
            </View>
          </View>
        ))}
        {botao ? <BotaoSeda titulo={botao} onPress={aoConvite} /> : <Text style={[s.p, { color: cores['texto-suave'] }]}>Assine pelo app do Homya no celular.</Text>}
      </View>
    </CartaoVidro>
  );
}

function ExemploDaConversa() {
  const { cores } = useSeda();
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ opacity: 0.55, gap: ESPACO_SEDA[5] }}>
      {EXEMPLO.map(e => (
        <View key={e.pedido} style={{ gap: ESPACO_SEDA[5] }}>
          <View style={[s.bolha, { backgroundColor: cores['superficie-2'] }]}>
            <Text style={[s.p, { color: cores.texto }]}>{e.pedido}</Text>
          </View>
          <RespostaDaMya>
            <Text style={[s.p, { color: cores.texto }]}>{e.resposta}</Text>
            <CartaoDestaque d={e.destaque} estilo={s.destaque} />
            <CartaoVidro>
              <View style={{ gap: ESPACO_SEDA[3] }}>
                {e.itens.map(i => (
                  <View key={i} style={s.itemExemplo}>
                    <Check color={cores.marca} size={tam(18)} strokeWidth={2.4} />
                    <Text style={[s.itemExemploTexto, { color: cores.texto }]}>{i}</Text>
                  </View>
                ))}
                <View style={[s.botaoExemplo, { backgroundColor: cores.acao }]}>
                  <Text style={{ color: cores['acao-texto'], fontSize: tam(15), fontFamily: FONTE.media }}>{e.botao}</Text>
                </View>
              </View>
            </CartaoVidro>
          </RespostaDaMya>
        </View>
      ))}
    </View>
  );
}

/* a frase curta da linha quando as pílulas já dizem o resto (quando, quem faz, quem paga): o nome e o que as pílulas não mostram */
const dmCurto = (d: unknown) => (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : '');
function linhaCurta(p: PropostaNaConversa): { titulo: string; detalhe: string | null } {
  const a = p.args;
  const t = typeof a.titulo === 'string' && a.titulo.trim() ? a.titulo.trim() : null;
  if (!t) return { titulo: p.resumo, detalhe: null };
  const quando = [a.dia && a.dia !== hojeLocal() ? `a partir de ${dmCurto(a.dia)}` : '', typeof a.hora === 'string' ? `às ${a.hora}` : ''].filter(Boolean).join(' ');
  if (p.bloco === 'criar_tarefa') return { titulo: t, detalhe: [quando, Array.isArray(a.passos) && a.passos.length ? `${a.passos.length} passos` : ''].filter(Boolean).join(' · ') || null };
  if (p.bloco === 'criar_conta')
    return { titulo: t, detalhe: [typeof a.valor === 'number' ? `R$ ${a.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '', `vence dia ${a.dia_vencimento}`].filter(Boolean).join(' · ') };
  if (p.bloco === 'criar_compromisso') return { titulo: t, detalhe: [dmCurto(a.dia), typeof a.hora === 'string' ? `às ${a.hora}` : ''].filter(Boolean).join(' ') || null };
  return { titulo: p.resumo, detalhe: null };
}

/* Um cartão, uma mudança. Com escolhas (Gus 10/12/2026, print 8-ia-proposta): as pílulas mudam o pedido com um toque; a lista de
   compras ganha a marca em cada item. Tocar na frase abre os campos (nome, dia, hora, valor), como antes. */
function CartaoProposta({ p, desfazendo, aoAplicar, aoDispensar, aoDesfazer, aoEditar }: { p: PropostaNaConversa; desfazendo: boolean; aoAplicar: () => void; aoDispensar: () => void; aoDesfazer: () => void; aoEditar: Editar }) {
  const { cores } = useSeda();
  const [editando, setEditando] = useState(false);
  const aberta = p.estado === 'aberta' || p.estado === 'aplicando' || p.estado === 'falhou';
  const muda = p.estado === 'aberta' && !editando;
  const escolhas = useEscolhas(muda ? p.bloco : null, [p.args]);
  const escolher = (e: Escolha, v: string) => {
    const args = e.aplicar(p.args, v);
    aoEditar(args, resumoEditado(p.bloco, args, p.resumo));
  };
  const lista = p.bloco === 'adicionar_compras' && aberta ? itensComMarca(p.args) : null;
  const marcar = (nome: string) => {
    const args = marcarItem(p.args, nome);
    aoEditar(args, resumoEditado(p.bloco, args, p.resumo));
  };
  const vazia = !!lista && !lista.some(i => i.dentro);
  const min = p.bloco === 'criar_tarefa' ? minutosDe(p.args) : null;
  const pilula =
    p.estado === 'aplicada' ? { tom: 'ok' as const, t: 'aplicada' } : p.estado === 'falhou' ? { tom: 'erro' as const, t: 'não deu' } : p.estado === 'desfeita' ? { tom: 'alerta' as const, t: 'desfeita' } : p.estado === 'incerta' ? { tom: 'alerta' as const, t: 'conferir' } : null;
  return (
    <CartaoVidro estilo={s.proposta}>
      {editando ? (
        <EdicaoDoCartao p={p} aoCancelar={() => setEditando(false)} aoPronto={(a, r) => { aoEditar(a, r); setEditando(false); }} />
      ) : (
        <View style={s.propostaTopo}>
          <Pressable
            disabled={!editavel(p)}
            onPress={() => setEditando(true)}
            accessibilityRole={editavel(p) ? 'button' : undefined}
            accessibilityHint={editavel(p) ? 'Toque para mudar antes de aplicar' : undefined}
            style={s.vazio}>
            <Text style={[s.propostaTitulo, { color: cores.texto }]}>{p.resumo}</Text>
            {min ? <Text style={[s.notaLinha, { color: cores['texto-suave'] }]}>{`~${tempo(min)} por vez`}</Text> : null}
          </Pressable>
          {pilula ? <Pilula tom={pilula.tom}>{pilula.t}</Pilula> : null}
        </View>
      )}
      {lista ? (
        <View style={s.itens}>
          {lista.map(i => (
            <View key={i.nome} style={s.item}>
              <Text style={[s.itemNome, { color: i.dentro ? cores.texto : cores['texto-suave'] }, i.dentro ? null : s.riscada]} numberOfLines={1}>
                {i.nome}
              </Text>
              {i.quantidade ? <Text style={[s.minutos, { color: cores['texto-suave'] }]}>{i.quantidade}</Text> : null}
              <Marca dentro={i.dentro} rotulo={`${i.nome}: ${i.dentro ? 'vai para a lista' : 'fica de fora'}`} aoTocar={p.estado === 'aberta' ? () => marcar(i.nome) : undefined} />
            </View>
          ))}
        </View>
      ) : null}
      {muda ? <Escolhas escolhas={escolhas} propostas={[p.args]} aoEscolher={escolher} /> : null}
      {p.nota && p.estado !== 'aberta' ? <Text style={[s.nota, { color: p.estado === 'falhou' ? cores.erro : cores['texto-suave'] }]}>{semIds(p.nota)}</Text> : null}
      {aberta && !editando ? (
        <>
          {SEM_VOLTA.has(p.bloco) ? <Text style={[s.nota, { color: cores['texto-suave'] }]}>Isto não tem desfazer por aqui.</Text> : null}
          <View style={s.duas}>
            <BotaoSeda titulo="Agora não" contorno disabled={p.estado === 'aplicando'} onPress={aoDispensar} />
            <BotaoSeda titulo="Aplicar" enviando={p.estado === 'aplicando'} disabled={vazia} onPress={aoAplicar} rotulo={`Aplicar: ${p.resumo}`} />
          </View>
        </>
      ) : p.estado === 'aplicada' && p.desfazer ? (
        <View style={s.duas}>
          <BotaoSeda titulo="Desfazer" contorno enviando={desfazendo} disabled={desfazendo} onPress={aoDesfazer} rotulo={`Desfazer: ${p.resumo}`} />
          <View style={s.vazio} />
        </View>
      ) : p.estado === 'dispensada' ? (
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>Deixado de lado.</Text>
      ) : null}
    </CartaoVidro>
  );
}

/* Proposta em pacote (Gus 04/12, bloco 2 do plano da IA): a rotina ou o plano inteiro num cartão só, um Aplicar e um Desfazer para
   tudo. Desde 10/12/2026 (Gus, print 8-ia-proposta), quando todas são do mesmo tipo, as pílulas valem para todas ("Quando" em cima,
   "Quem faz" embaixo), cada linha tem a marca à direita para tirar ou voltar, os minutos de cada tarefa e o tempo total. */
const COR_DO_GRUPO: Record<GrupoDoPacote, 'ok' | 'alerta' | 'erro'> = { criar: 'ok', mudar: 'alerta', tirar: 'erro' };
function CartaoPacote({ ps, desfazendo, aoAplicar, aoDispensar, aoDesfazer, aoTirar, aoVoltar, aoEditar }: {
  ps: PropostaNaConversa[]; desfazendo: boolean; aoAplicar: () => void; aoDispensar: () => void; aoDesfazer: () => void;
  aoTirar: (pid: string) => void; aoVoltar: (pid: string) => void; aoEditar: (pid: string, args: Record<string, unknown>, resumo: string) => void;
}) {
  const { cores } = useSeda();
  const { dados } = useDados();
  const [editando, setEditando] = useState<string | null>(null);
  const { aplicar, desfazer, feitas, total } = partesDoPacote(ps);
  const aplicando = ps.some(p => p.estado === 'aplicando');
  const falhas = ps.filter(p => p.estado === 'falhou').length;
  const pilula = ps.some(p => p.estado === 'incerta')
    ? { tom: 'alerta' as const, t: 'conferir' }
    : feitas === total
      ? { tom: 'ok' as const, t: 'aplicado' }
      : feitas && falhas
        ? { tom: 'alerta' as const, t: `${feitas} de ${total}` }
        : falhas
          ? { tom: 'erro' as const, t: 'não deu' }
          : ps.every(p => p.estado === 'desfeita')
            ? { tom: 'alerta' as const, t: 'desfeito' }
            : null;
  const dispensado = ps.every(p => p.estado === 'dispensada');
  /* tirar uma linha deixa a marca vazia e o nome riscado; antes de aplicar qualquer coisa, o cartão conta só as que ficam */
  const tiradas = ps.filter(p => p.estado === 'dispensada').length;
  const mexendo = aplicando || desfazendo;
  const semVolta = ps.some(p => SEM_VOLTA.has(p.bloco) && (p.estado === 'aberta' || p.estado === 'falhou'));
  /* as pílulas: só com todas do mesmo tipo, valendo para as que ainda estão abertas */
  const tipos = new Set(ps.map(p => p.bloco));
  const tipo = tipos.size === 1 ? ps[0].bloco : null;
  const abertas = ps.filter(p => p.estado === 'aberta');
  const argsAbertas = abertas.map(p => p.args);
  const escolhas = useEscolhas(tipo && abertas.length && !mexendo && !editando ? tipo : null, argsAbertas);
  const escolher = (e: Escolha, v: string) =>
    abertas.forEach(p => {
      const args = e.aplicar(p.args, v);
      aoEditar(p.id, args, resumoEditado(p.bloco, args, p.resumo));
    });
  const curta = escolhas.length > 0;
  const tarefas = tipo === 'criar_tarefa';
  const soma = tarefas ? totalDoPacote(ps.filter(p => p.estado !== 'dispensada' && p.estado !== 'desfeita').map(p => p.args)) : null;
  const n = total - tiradas;
  const grupos = curta ? null : gruposDoPacote(ps);
  const linha = (p: PropostaNaConversa) => {
          if (editando === p.id)
            return <EdicaoDoCartao key={p.id} p={p} aoCancelar={() => setEditando(null)} aoPronto={(a, r) => { aoEditar(p.id, a, r); setEditando(null); }} />;
          const L = curta ? linhaCurta(p) : { titulo: p.resumo, detalhe: null };
          const antes = valorDeAntes(p, dados.contas);
          const min = p.bloco === 'criar_tarefa' ? minutosDe(p.args) : null;
          const fora = p.estado === 'dispensada' || p.estado === 'desfeita';
          return (
            <View key={p.id} style={s.linhaPacote}>
              <Pressable
                style={s.vazio}
                disabled={!editavel(p) || mexendo}
                onPress={() => setEditando(p.id)}
                accessibilityRole={editavel(p) ? 'button' : undefined}
                accessibilityHint={editavel(p) ? 'Toque para mudar antes de aplicar' : undefined}>
                <Text style={[s.linhaTexto, { color: fora ? cores['texto-suave'] : cores.texto }, p.estado === 'dispensada' && !dispensado ? s.riscada : null]}>{L.titulo}</Text>
                {antes != null && typeof p.args.valor === 'number' ? (
                  <Text style={[s.notaLinha, { color: cores['texto-suave'] }]}>
                    <Text style={s.riscada}>{brl(antes)}</Text>
                    {` ${brl(p.args.valor)}`}
                  </Text>
                ) : null}
                {L.detalhe ? <Text style={[s.notaLinha, { color: cores['texto-suave'] }]}>{L.detalhe}</Text> : null}
                {(p.estado === 'falhou' || p.estado === 'incerta') && p.nota ? (
                  <Text style={[s.notaLinha, { color: p.estado === 'falhou' ? cores.erro : cores['texto-suave'] }]}>{semIds(p.nota)}</Text>
                ) : null}
              </Pressable>
              {min ? <Text style={[s.minutos, { color: cores['texto-suave'] }]}>{`${min} min`}</Text> : null}
              {p.estado === 'aplicada' ? (
                <Marca dentro feita rotulo={`${L.titulo}: aplicada`} />
              ) : p.estado === 'aberta' ? (
                <Marca dentro rotulo={`${L.titulo}: entra no Aplicar. Toque para tirar`} aoTocar={mexendo ? undefined : () => aoTirar(p.id)} />
              ) : p.estado === 'dispensada' && !dispensado ? (
                <Marca dentro={false} rotulo={`${L.titulo}: fica de fora. Toque para voltar`} aoTocar={mexendo ? undefined : () => aoVoltar(p.id)} />
              ) : null}
            </View>
          );
  };
  return (
    <CartaoVidro estilo={s.proposta}>
      <View style={s.propostaTopo}>
        <Text style={[s.quemTexto, { color: cores['texto-suave'] }]}>{tarefas ? `${n} TAREFA${n === 1 ? '' : 'S'} NOVA${n === 1 ? '' : 'S'}` : `${n} MUDANÇA${n === 1 ? '' : 'S'} JUNTAS`}</Text>
        {pilula ? <Pilula tom={pilula.tom}>{pilula.t}</Pilula> : null}
      </View>
      <Escolhas escolhas={escolhas.slice(0, 1)} propostas={argsAbertas} aoEscolher={escolher} />
      {tarefas && curta ? <Text style={[s.rotuloGrupo, { color: cores['texto-suave'] }]}>Tarefas</Text> : null}
      {grupos ? (
        /* com tipos diferentes, em grupos (print 6-mya-reformula): Criar, Mudar e Tirar, cada um com a contagem */
        grupos.map(([g, lista]) => (
          <View key={g}>
            <Text style={[s.rotuloGrupo, { color: cores[COR_DO_GRUPO[g]] }]} accessibilityRole="header">{`${ROTULO_DO_GRUPO[g]} · ${lista.filter(p => p.estado !== 'dispensada').length}`}</Text>
            <View style={s.linhas}>{lista.map(linha)}</View>
          </View>
        ))
      ) : (
      <View style={curta ? s.linhasJuntas : s.linhas}>
        {ps.map(linha)}
      </View>
      )}
      <Escolhas escolhas={escolhas.slice(1)} propostas={argsAbertas} aoEscolher={escolher} />
      {soma && !dispensado ? (
        <>
          <View style={[s.divisor, { backgroundColor: cores.linha }]} />
          <View style={s.total}>
            <Text style={[s.totalTexto, { color: cores.texto }]}>{soma.texto}</Text>
            {soma.cada ? <Text style={[s.minutos, { color: cores['texto-suave'] }]}>{soma.cada}</Text> : null}
          </View>
        </>
      ) : null}
      {semVolta ? <Text style={[s.nota, { color: cores['texto-suave'] }]}>Concluir tarefa não tem desfazer por aqui.</Text> : null}
      {dispensado ? (
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>Deixado de lado.</Text>
      ) : editando ? null /* enquanto uma linha está aberta, o Aplicar some (como no cartão único): o que se digita só vale depois do Pronto */ : aplicar.length || aplicando ? (
        desfazer.length ? (
          <View style={s.duas}>
            <BotaoSeda titulo="Desfazer tudo" contorno enviando={desfazendo} disabled={desfazendo || aplicando} onPress={aoDesfazer} rotulo={`Desfazer as ${desfazer.length} mudanças aplicadas`} />
            <BotaoSeda titulo="Aplicar o resto" enviando={aplicando} disabled={desfazendo} onPress={aoAplicar} rotulo={`Aplicar ${aplicar.length} mudanças`} />
          </View>
        ) : (
          /* um Aplicar só, largo (print 8-ia-proposta); "Agora não" fica como link embaixo */
          <View style={s.aplicarSo}>
            <BotaoSeda titulo={feitas ? 'Aplicar o resto' : aplicar.length > 1 ? `Aplicar as ${aplicar.length}` : 'Aplicar'} enviando={aplicando} disabled={desfazendo} onPress={aoAplicar} rotulo={`Aplicar ${aplicar.length} mudanças`} />
            <Pressable accessibilityRole="button" onPress={aoDispensar} disabled={aplicando} style={s.agoraNao}>
              <Text style={[s.agoraNaoTexto, { color: cores['texto-suave'] }]}>Agora não</Text>
            </Pressable>
          </View>
        )
      ) : desfazer.length ? (
        <View style={s.duas}>
          <BotaoSeda titulo="Desfazer tudo" contorno enviando={desfazendo} disabled={desfazendo} onPress={aoDesfazer} rotulo={`Desfazer as ${desfazer.length} mudanças aplicadas`} />
          <View style={s.vazio} />
        </View>
      ) : null}
    </CartaoVidro>
  );
}

export default function Pedir() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { cores, modo, cor } = useSeda();
  const aviso = useAviso();
  const liberado = useIALiberada();
  const [planos, setPlanos] = useState(false);
  const { dados, eu, casaId, recarregar, carregando, anotar } = useDados();
  const { ligados, plano } = usePerfil();
  const [basica, setBasica] = useState<MsgBasica[]>([]);
  const { criar } = useHabitos();
  const [ms, setMs] = useState<MensagemChat[]>([]);
  const [texto, setTexto] = useState('');
  const [pensando, setPensando] = useState(false);
  /* o texto que vai aparecendo enquanto a IA escreve (Gus 04/12); os cartões chegam no fim */
  const [parcial, setParcial] = useState('');
  /* a resposta que ainda está sendo escrita na tela, e quanto dela já apareceu enquanto chegava */
  const [escrevendo, setEscrevendo] = useState<string | null>(null);
  const mostrado = useRef(0);
  const mostrar = useCallback((n: number) => {
    mostrado.current = n;
  }, []);
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  /* o desfazer do hábito é uma função da fila: fica só na memória desta tela */
  const desfazerHabito = useRef(new Map<string, () => void>());
  /* o desfazer em andamento: um toque só por proposta (dois toques restaurariam o item duas vezes) */
  const [desfazendo, setDesfazendo] = useState<Set<string>>(new Set());
  const travaDesfazer = useRef(new Set<string>());

  const [lida, setLida] = useState(false);
  /* o plano mudou (assinou pelo convite do chat, o presente começou ou acabou): o uso é lido de novo */
  const plusAgora = !!eu && planoDe(eu, dados.perfil.planos) === 'plus';
  const [uso, setUsoLocal] = useState<UsoIA | null>(null);
  /* o uso que o servidor mandou também fica no aparelho, para o contador do campo das abas (usoIA.ts) */
  const setUso = useCallback((u: UsoIA | null) => {
    setUsoLocal(u);
    if (u) guardarUso(u);
  }, []);
  /* o pacote +50 comprado pelo cartão Sua Mya (Seu perfil) atualiza o uso guardado; o chat fica montado nas abas e acompanha:
     limite maior no mesmo mês = mais pedidos liberados */
  const guardado = useUsoGuardado();
  useEffect(() => {
    if (guardado && uso && guardado.mes === mesChave() && guardado.limite > uso.limite) {
      setUsoLocal({ ...uso, usados: guardado.usados, limite: guardado.limite });
    }
  }, [guardado, uso]);
  const [focado, setFocado] = useState(false); // foco como no ChatGPT: sem o contorno do navegador, a borda do campo inteiro clareia
  const [alturaCampo, setAlturaCampo] = useState(0); // o campo cresce com o texto (até ALTURA_MAXIMA_DO_CAMPO) e começa numa linha, centrado
  /* a resposta cuja proposta acabou de ser aplicada: a Mya dela dá o pulinho do Pronto */
  const [prontoEm, setProntoEm] = useState<string | null>(null);
  /* falar com a Mya: o texto entra no campo enquanto a pessoa fala (src/dados/fala.ts) */
  const fala = useFala(texto, setTexto, msg => aviso(msg));
  // Grátis sem pedidos (os 3 de boas-vindas acabaram, v202): o convite do Plus fica no lugar da conversa e do campo
  // (só com a conversa vazia: a resposta que gastou o último pedido, com os Aplicar e o Desfazer, continua à vista; o servidor recusa o próximo)
  // no Grátis (sem o presente) a Mya é a básica (DEC-M-080): nada vai à IA, então nem o consentimento nem o uso do mês são pedidos
  const gratis = ligados && plano === 'free';
  const semIA = gratis || !liberado || (!!uso && !uso.plus && uso.usados >= uso.limite && ms.length === 0);
  const linhaUso = uso && uso.limite > 0 ? textoDoUso(uso) : null;

  /* o rodapé compacto (Gus 05/12): ao descer a conversa, o rodapé afina e fica só o campo (as sugestões e o uso do mês subiram, print 6-ia);
     ao subir, perto do alto ou ao tocar no campo, tudo volta (regra em regras/rodapeDoChat.ts) */
  const menos = useMenosMovimento();
  const [recolhido, setRecolhido] = useState(false);
  const rodape = useRef<RodapeDoChat>({ recolhido: false, ultimo: 0 });
  /* a rolagem que o próprio app faz (ir ao fim quando a resposta cresce) e a troca de tamanho do rodapé não contam como a pessoa rolar */
  const ignorarAte = useRef(0);
  const segurar = () => {
    ignorarAte.current = Date.now() + MOV.normal + 250;
  };
  const focadoAgora = useRef(false);
  const trocarRodape = (v: boolean) => {
    if (rodape.current.recolhido === v) return;
    rodape.current = { ...rodape.current, recolhido: v };
    segurar();
    setRecolhido(v);
  };
  const aoRolarConversa = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    const fim = contentSize.height - layoutMeasurement.height;
    if (Date.now() < ignorarAte.current) {
      rodape.current = { ...rodape.current, ultimo: Math.max(0, Math.min(contentOffset.y, Math.max(0, fim))) };
      return;
    }
    /* escrevendo, o rodapé fica fino (Gus 08/12/2026: "a grossura quando estou com ele ativo escrevendo"): rolar não abre */
    const lido = rodapeAoRolar(rodape.current, contentOffset.y, fim);
    const novo = focadoAgora.current ? { ...lido, recolhido: true } : lido;
    const trocou = novo.recolhido !== rodape.current.recolhido;
    rodape.current = novo;
    if (trocou) {
      segurar();
      setRecolhido(novo.recolhido);
    }
  };
  useEffect(() => recolherMenu(recolhido), [recolhido]);
  /* saiu do chat: o menu volta para as outras abas, e o chat reabre aberto */
  useFocusEffect(
    useCallback(
      () => () => {
        rodape.current = { recolhido: false, ultimo: 0 };
        setRecolhido(false);
        recolherMenu(false);
      },
      [],
    ),
  );
  const fecho = useSharedValue(0);
  useEffect(() => {
    fecho.value = menos ? (recolhido ? 1 : 0) : withTiming(recolhido ? 1 : 0, { duration: MOV.normal, easing: MOV.saida });
  }, [recolhido, menos, fecho]);
  /* sem o menu de baixo no chat (Gus 10/12/2026, mais espaço): o rodapé aberto só deixa a folga das sugestões */
  const baixoAberto = insets.bottom + ESPACO_SEDA[3];
  const baixoCompacto = insets.bottom + ESPACO_SEDA[2];
  const rodapeAnim = useAnimatedStyle(() => ({ paddingBottom: baixoAberto + (baixoCompacto - baixoAberto) * fecho.value }));
  /* várias conversas, só neste aparelho (Gus 04/12): abre a mais recente; "Nova" começa outra; a lista troca */
  const [conversas, setConversas] = useState<ConversaSalva[]>([]);
  const [listaAberta, setListaAberta] = useState(false);
  const [relatar, setRelatar] = useState(false);
  const conversaId = useRef<string>(novaConversaId());
  const novaConversaRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    if (!eu) return;
    lerConversas(eu).then(async lista => {
      setConversas(lista);
      /* a última conversa só abre se foi há menos de 1 hora; senão, o chat começa numa nova (Gus 10/12/2026) */
      if (lista[0] && continuaAConversa(lista[0].em)) {
        conversaId.current = lista[0].id;
        setMs(await lerConversaLocal(eu, lista[0].id));
      }
      setLida(true);
    });
  }, [eu]);
  /* o consentimento da IA (regra 5.1.2 da Apple): nada vai ao servidor da IA antes do ok, nem o uso do mês nem o pedido vindo do Hoje */
  const [aceito, setAceito] = useState<boolean | null>(null);
  /* a aba fica montada: relê ao ganhar foco (a chave do perfil pode ter retirado o ok) e só mostra a janela com a tela em foco */
  const [emFoco, setEmFoco] = useState(false);
  /* a conversa à vista, lida na hora (o foco e o pedido vindo das abas rodam antes de a tela desenhar de novo) */
  const msAgora = useRef<MensagemChat[]>([]);
  msAgora.current = ms;
  const pensandoAgora = useRef(false);
  pensandoAgora.current = pensando;
  useFocusEffect(
    useCallback(() => {
      setEmFoco(true);
      /* a aba fica montada: voltar ao chat depois de 1 hora começa uma conversa nova (Gus 10/12/2026) */
      const ultima = msAgora.current[msAgora.current.length - 1];
      if (ultima && !pensandoAgora.current && !continuaAConversa(ultima.em)) novaConversaRef.current();
      if (tomarFocoDoChat()) setQuerFoco(true);
      if (tomarFalaDoChat()) setQuerFala(true);
      if (eu) lerConsentimentoIA(eu).then(setAceito);
      return () => setEmFoco(false);
    }, [eu]),
  );
  /* veio do campo da Mya de uma aba: o cursor já vai para o campo do chat, sem segundo toque (Gus 10/12/2026, focoDoChat.ts).
     Sem o ok da IA ou sem pedidos, não há campo para escrever: o pedido cai e o teclado desce */
  const [querFoco, setQuerFoco] = useState(false);
  const campoDoChat = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    if (!querFoco || aceito === null) return;
    const podeEscrever = liberado && (semIA || (aceito && !linhaUso?.acabou));
    if (!podeEscrever) {
      setQuerFoco(false);
      soltarCampoDePassagem();
      return;
    }
    if (!campoDoChat.current) return;
    /* no aparelho, espera a tela terminar de entrar; na web, troca já, enquanto o teclado ainda está aberto.
       O pedido só é consumido dentro do timer: limpar antes faria o efeito rodar de novo e cancelar o foco (Codex #438) */
    const t = setTimeout(
      () => {
        campoDoChat.current?.focus();
        soltarCampoDePassagem();
        setQuerFoco(false);
      },
      Platform.OS === 'web' ? 0 : 350,
    );
    return () => clearTimeout(t);
  }, [querFoco, aceito, liberado, semIA, linhaUso?.acabou]);
  /* veio do microfone do campo da Mya de uma aba (DEC-M-171): o chat abre já ouvindo. Sem a fala no aparelho, sem o ok da IA ou sem
     pedidos, cai no cursor no campo (como o toque no campo) ou só abre */
  const [querFala, setQuerFala] = useState(false);
  const comecarFala = useRef(fala.comecar);
  comecarFala.current = fala.comecar;
  useEffect(() => {
    if (!querFala || aceito === null) return;
    setQuerFala(false);
    const podeFalar = liberado && !semIA && aceito && !linhaUso?.acabou;
    if (podeFalar && fala.disponivel) void comecarFala.current();
    else setQuerFoco(true);
  }, [querFala, aceito, liberado, semIA, linhaUso?.acabou, fala.disponivel]);
  const aceitar = async () => {
    if (eu) await aceitarConsentimentoIA(eu);
    setAceito(true);
  };
  /* o uso do mês aparece ao abrir, antes do primeiro pedido */
  useEffect(() => {
    if (liberado && aceito) buscarUso().then(u => u && setUso(u));
  }, [liberado, aceito, setUso, plusAgora]);
  const mudar = (f: (x: MensagemChat[]) => MensagemChat[]) =>
    setMs(atual => {
      const nova = f(atual);
      if (eu) guardarConversaLocal(eu, conversaId.current, nova).then(l => l && setConversas(l));
      return nova;
    });

  /* de=eu: a pessoa abriu pelo Pessoal, e o que a IA propõe criar nasce só dela (Gus, 06/12/2026) */
  const { pedido, vez, de, conversa, nova } = useLocalSearchParams<{ pedido?: string; vez?: string; de?: string; conversa?: string; nova?: string }>();
  /* o botão de parar (Gus 12/12/2026, DEC-M-123): enquanto a Mya responde, o enviar vira o quadrado de parar */
  const pararRef = useRef<AbortController | null>(null);
  const pararResposta = () => pararRef.current?.abort();
  useEffect(() => () => pararRef.current?.abort(), []);
  const responder = async (conversa: MensagemChat[]) => {
    if (!aceito) return;
    setPensando(true);
    setParcial('');
    setEscrevendo(null);
    mostrado.current = 0;
    // as últimas conversas guardadas no aparelho vão junto, para a IA não começar do zero (Gus 10/12/2026)
    const recentes = eu ? await recentesParaEnviar(eu, conversaId.current).catch(() => []) : [];
    const controle = new AbortController();
    pararRef.current = controle;
    const resposta = await perguntar(conversa, casaId ?? null, setParcial, setUso, de === 'eu' ? 'eu' : undefined, recentes, controle.signal);
    pararRef.current = null;
    setPensando(false);
    /* parou: o pedido não conta, mas o servidor só devolve o pedido quando a volta com a IA que já ia termina (até uns 45 s);
       o uso do mês é lido de novo agora e depois disso, para o campo não ficar travado no último pedido (Codex #472) */
    if (resposta.parada) [0, 15000, 50000].forEach(ms_ => setTimeout(() => buscarUso().then(u => u && setUso(u)), ms_));
    setParcial('');
    if (resposta.propostas?.length) medirIA('mostrou', resposta.propostas);
    if (resposta.texto && !resposta.falha) setEscrevendo(resposta.id);
    mudar(x => [...x, resposta]);
  };
  const enviar = async (t = texto) => {
    const limpo = t.trim();
    /* enquanto ouve, nada vai: a fala ainda está chegando (Codex #427) */
    if (!aceito || !limpo || pensando || fala.ouvindo || limpo.length > MAX_LETRAS || linhaUso?.acabou) return;
    const conversa = [...msAgora.current.filter(m => !m.falha), mensagemDaPessoa(limpo)];
    mudar(() => conversa);
    setTexto('');
    await responder(conversa);
  };
  /* a Mya básica do Grátis (DEC-M-080): o simples é anotado aqui, sem IA e sem gastar nada; o resto mostra o Plus.
     O limite do Grátis vale como no Anotar: o que passa fica de fora, e o que se repete além do limite entra de uma vez */
  const enviarBasica = (t = texto) => {
    const limpo = t.trim();
    if (!limpo || fala.ouvindo || limpo.length > MAX_LETRAS || !eu) return;
    const lista = dados.compras.filter(c => !c.checked).map(c => c.title);
    const r = responderBasica(limpo, { lista, frequentes: [], contas: dados.contas.map(c => c.title) });
    const pessoa: MsgBasica = { id: `b${Date.now()}p`, papel: 'pessoa', texto: limpo };
    setTexto('');
    if (r.tipo === 'plus') return setBasica(x => [...x, pessoa, { id: `b${Date.now()}m`, papel: 'plus', modelo: r.modelo }]);
    const folga = (k: string) => limite(k, ligados, plano) - usado(k, eu, dados, hojeStr());
    const fora = foraDoLimite(r.partes, folga);
    const uma = deUmaVez(r.partes, folga);
    const entram = r.partes.map((p, i) => (uma.has(i) ? semRepetir(p) : p)).filter((_, i) => !fora.has(i));
    const feito = entram.length ? anotar(entram, { privado: de === 'eu' }) : null;
    const textoMya = [entram.length ? textoDoAnotado(entram) : '', fora.size ? textoDoForaDoLimite(fora.size) : ''].filter(Boolean).join(' ');
    setBasica(x => [...x, pessoa, { id: `b${Date.now()}m`, papel: 'mya', texto: textoMya, desfazer: feito?.n ? feito.desfazer : undefined }]);
  };
  const desfazerBasica = (id: string) => {
    const m = basica.find(x => x.id === id);
    if (!m || m.papel !== 'mya' || !m.desfazer || m.desfeito) return;
    m.desfazer();
    setBasica(x => x.map(y => (y.id === id ? { ...y, desfeito: true } : y)));
  };
  /* a sugestão tocada no Hoje chega como ?pedido= e vai sozinha, uma vez, depois que a conversa guardada foi lida */
  /* vez: cada toque no Hoje é uma navegação nova (a tela fica montada entre as visitas), então o mesmo pedido pode ir de novo */
  const enviado = useRef<string | null>(null);
  useEffect(() => {
    const chave = `${pedido ?? ''}|${vez ?? ''}`;
    // no Grátis o pedido vai à Mya básica (sem IA, sem consentimento); senão, à IA depois do ok
    if (!lida || (!semIA && !aceito) || typeof pedido !== 'string' || !pedido.trim() || enviado.current === chave) return;
    enviado.current = chave;
    router.setParams({ pedido: undefined, vez: undefined });
    if (semIA) enviarBasica(pedido);
    else void enviar(pedido);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dispara só quando a conversa foi lida ou chega um toque novo; enviar muda a cada render
  }, [lida, aceito, pedido, vez, semIA]);
  /* a resposta que falhou sai da conversa e o mesmo pedido vai de novo */
  const tentarDeNovo = async () => {
    if (pensando) return;
    const conversa = ms.filter(m => !m.falha);
    mudar(() => conversa);
    await responder(conversa);
  };
  /* os botões de baixo: os próximos pedidos que a última resposta trouxe; sem eles, as sugestões fixas que ainda não foram pedidas */
  const ultima = [...ms].reverse().find(m => m.papel === 'homya' && !m.falha);
  const pedidos = new Set(ms.filter(m => m.papel === 'pessoa').map(m => m.texto.toLowerCase()));
  /* sem próximos pedidos na resposta: o que está acontecendo na casa (conta vencendo, lista cheia...) e os de costume pela hora */
  const doDia = useMemo(() => (eu && !carregando ? sugestoesDoChat(dados, eu, hojeLocal(), dados.casa.sozinho, new Date().getHours()) : []), [dados, eu, carregando]);
  /* conversando, só os próximos pedidos que a última resposta trouxe, ligados à conversa (Gus 10/12/2026: "referentes ao contexto da
     conversa e mudar conforme as respostas"); os do dia (genéricos) só com a conversa vazia */
  const botoes = (ms.length ? (ultima?.acoes ?? []) : doDia).filter(t => !pedidos.has(t.toLowerCase()));

  const mudarProposta = (mid: string, pid: string, f: (p: PropostaNaConversa) => PropostaNaConversa) =>
    mudar(x => x.map(m => (m.id !== mid ? m : { ...m, propostas: m.propostas?.map(p => (p.id === pid ? f(p) : p)) })));

  /* o hábito usa a regra do próprio app (useHabitos): é criado aqui, pela fila */
  const aplicarHabito = (m: MensagemChat, p: PropostaNaConversa) => {
    const a = p.args as { titulo: string; vezes: number; periodo: 'day' | 'week'; hora: string | null };
    const r = criar({ kind: 'habit', title: a.titulo, target: a.vezes, period: a.periodo, private: true }, { nome: a.titulo, hora: a.hora ?? null });
    if (!r.g) return mudarProposta(m.id, p.id, x => ({ ...x, estado: 'falhou', nota: 'Não deu para criar o hábito. Feche e abra o app e peça de novo.' }));
    desfazerHabito.current.set(p.id, r.desfazer);
    medirIA('aplicou', [p]);
    mudarProposta(m.id, p.id, x => ({ ...x, estado: 'aplicada', nota: 'Hábito criado.', desfazer: { bloco: 'criar_habito', args: {} } }));
    setProntoEm(m.id);
  };

  const aplicar = async (m: MensagemChat, p: PropostaNaConversa) => {
    if (p.estado === 'aplicando') return;
    const origem = casaDaProposta(m, casaId ?? null);
    if (origem.outra) return aviso('Este pedido foi feito em outra casa. Troque para ela para aplicar.');
    if (p.bloco === 'criar_habito') return aplicarHabito(m, p);
    mudarProposta(m.id, p.id, x => ({ ...x, estado: 'aplicando' }));
    const r = await aplicarNoServidor(p.bloco, p.args, origem.casa);
    mudarProposta(m.id, p.id, x => (r.ok ? { ...x, estado: 'aplicada', nota: r.texto, desfazer: r.desfazer } : { ...x, estado: 'falhou', nota: r.texto }));
    if (r.ok) (medirIA('aplicou', [p]), setProntoEm(m.id), recarregar());
  };

  const desfazer = async (m: MensagemChat, p: PropostaNaConversa) => {
    if (p.bloco === 'criar_habito') {
      const f = desfazerHabito.current.get(p.id);
      if (!f) return aviso('Para desfazer este hábito, apague-o em Hábitos.');
      f();
      medirIA('desfez', [p]);
      return mudarProposta(m.id, p.id, x => ({ ...x, estado: 'desfeita', desfazer: null }));
    }
    if (!p.desfazer || travaDesfazer.current.has(p.id)) return;
    const origem = casaDaProposta(m, casaId ?? null);
    if (origem.outra) return aviso('Este pedido foi feito em outra casa. Troque para ela para desfazer.');
    travaDesfazer.current.add(p.id);
    setDesfazendo(new Set(travaDesfazer.current));
    const r = await aplicarNoServidor(p.desfazer.bloco, p.desfazer.args, origem.casa);
    travaDesfazer.current.delete(p.id);
    setDesfazendo(new Set(travaDesfazer.current));
    if (!r.ok) return aviso(r.texto || 'Não deu para desfazer. Confira a internet e tente de novo.');
    medirIA('desfez', [p]);
    mudarProposta(m.id, p.id, x => ({ ...x, estado: 'desfeita', desfazer: null }));
    recarregar();
  };

  /* o pacote: muda várias propostas da mesma resposta de uma vez */
  const mudarVarias = (mid: string, f: (p: PropostaNaConversa) => PropostaNaConversa) =>
    mudar(x => x.map(m => (m.id !== mid ? m : { ...m, propostas: m.propostas?.map(f) })));
  const travaPacote = useRef(new Set<string>());

  const aplicarPacote = async (m: MensagemChat) => {
    const { aplicar: fila } = partesDoPacote(m.propostas ?? []);
    if (!fila.length || travaPacote.current.has(m.id)) return;
    const origem = casaDaProposta(m, casaId ?? null);
    if (origem.outra) return aviso('Este pedido foi feito em outra casa. Troque para ela para aplicar.');
    travaPacote.current.add(m.id);
    fila.filter(p => p.bloco === 'criar_habito').forEach(p => aplicarHabito(m, p));
    const servidor = fila.filter(p => p.bloco !== 'criar_habito');
    if (servidor.length) {
      const ids = new Set(servidor.map(p => p.id));
      mudarVarias(m.id, p => (ids.has(p.id) ? { ...p, estado: 'aplicando' } : p));
      const rs = await aplicarLoteNoServidor(servidor.map(p => ({ bloco: p.bloco, args: p.args })), origem.casa);
      const porId = new Map(servidor.map((p, i) => [p.id, rs[i]]));
      mudarVarias(m.id, p => {
        const r = porId.get(p.id);
        if (!r) return p;
        return r.ok ? { ...p, estado: 'aplicada', nota: r.texto, desfazer: r.desfazer } : { ...p, estado: 'falhou', nota: r.texto };
      });
      medirIA('aplicou', servidor.filter((_, i) => rs[i]?.ok));
      if (rs.some(r => r.ok)) (setProntoEm(m.id), recarregar());
    }
    travaPacote.current.delete(m.id);
  };

  const desfazerPacote = async (m: MensagemChat) => {
    const { desfazer: lista } = partesDoPacote(m.propostas ?? []);
    if (!lista.length || travaDesfazer.current.has(m.id)) return;
    const origem = casaDaProposta(m, casaId ?? null);
    if (origem.outra) return aviso('Este pedido foi feito em outra casa. Troque para ela para desfazer.');
    const desfeitas = new Set<string>();
    let habitoSemVolta = false;
    for (const p of lista.filter(x => x.bloco === 'criar_habito')) {
      const f = desfazerHabito.current.get(p.id);
      if (f) { f(); desfeitas.add(p.id); } else habitoSemVolta = true;
    }
    const servidor = lista.filter(p => p.bloco !== 'criar_habito');
    if (servidor.length) {
      travaDesfazer.current.add(m.id);
      setDesfazendo(new Set(travaDesfazer.current));
      const rs = await aplicarLoteNoServidor(servidor.map(p => p.desfazer!), origem.casa);
      travaDesfazer.current.delete(m.id);
      setDesfazendo(new Set(travaDesfazer.current));
      servidor.forEach((p, i) => (rs[i]?.ok ? desfeitas.add(p.id) : null));
      if (rs.some(r => !r.ok)) aviso('Parte não deu para desfazer agora. Tente de novo.');
      if (rs.some(r => r.ok)) recarregar();
    }
    if (habitoSemVolta) aviso('Para desfazer o hábito, apague-o em Hábitos.');
    medirIA('desfez', lista.filter(p => desfeitas.has(p.id)));
    mudarVarias(m.id, p => (desfeitas.has(p.id) ? { ...p, estado: 'desfeita', desfazer: null } : p));
  };

  const novaConversa = () => {
    conversaId.current = novaConversaId();
    msAgora.current = [];
    setMs([]);
    setTexto('');
    desfazerHabito.current.clear();
    setListaAberta(false);
    trocarRodape(false);
  };
  novaConversaRef.current = novaConversa;
  const abrirConversa = async (id: string) => {
    if (!eu) return;
    conversaId.current = id;
    desfazerHabito.current.clear();
    setMs(await lerConversaLocal(eu, id));
    setListaAberta(false);
    trocarRodape(false);
  };
  /* a aba Mya (Gus 28/12/2026, DEC-M-250) abre uma conversa da lista (?conversa=) ou começa uma nova (?nova=), depois que a guardada foi lida */
  useEffect(() => {
    if (!lida) return;
    if (typeof conversa === 'string' && conversa) {
      router.setParams({ conversa: undefined });
      void abrirConversa(conversa);
    } else if (typeof nova === 'string' && nova) {
      router.setParams({ nova: undefined });
      novaConversa();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dispara só quando chega um pedido novo da aba Mya
  }, [lida, conversa, nova]);
  const apagarConversa = async (id: string) => {
    if (!eu) return;
    setConversas(await apagarConversaLocal(eu, id));
    if (id === conversaId.current) {
      conversaId.current = novaConversaId();
      setMs([]);
      desfazerHabito.current.clear();
    }
  };

  const voltar = () => (router.canGoBack() ? router.back() : router.navigate('/'));
  const longo = texto.length > MAX_LETRAS;
  const pode = !!texto.trim() && !pensando && !longo && !linhaUso?.acabou && !fala.ouvindo;
  const momentoDoEnviar: MomentoMya = pensando ? 'pensando' : fala.ouvindo ? 'ouvindo' : 'esperando';
  const varias = texto.includes('\n') || texto.length > 28;
  /* no computador, a conversa e o campo ficam na coluna do meio (src/tema/largura.ts) */
  const computador = useComputador();
  const { width: largura } = useWindowDimensions();
  const lado = computador ? margemDaColuna(largura, ESPACO_SEDA[4]) : ESPACO_SEDA[4];

  return (
    <KeyboardAvoidingView style={[s.tela, { backgroundColor: cores.fundo }]} behavior="padding">
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <FundoLuz modo={modo} cor={cor} />
      </View>
      {/* o alto fica parado (retorno de teste 06/12: a conversa abre no fim e o menu das conversas sumia lá em cima) */}
      <View style={{ paddingTop: insets.top + ESPACO_SEDA[2], paddingHorizontal: lado }}>
        {/* o alto do redesenho aprovado (Gus 10/12/2026, print 6-ia): voltar, o nome no meio com o uso do mês embaixo, e as conversas */}
        <View style={s.topo}>
          <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={voltar} style={s.icone}>
            <ChevronLeft color={cores.texto} size={tam(24)} strokeWidth={2.2} />
          </Pressable>
          <View style={s.meio}>
            {/* a Mya e o nome dela (print 10) e, embaixo, o uso do mês em % (print 13): discreto; em aviso a partir de 80%; quando acaba, o envio para */}
            <View style={s.nomeComMya}>
              <Mya tamanho={tam(34)} parada />
              <Text style={[s.nome, { color: cores.texto }]} accessibilityRole="header">
                Mya
              </Text>
            </View>
            {linhaUso && liberado && !semIA ? (
              <View style={s.usoTopo} accessibilityLiveRegion="polite">
                <Text numberOfLines={1} style={[s.uso, { color: linhaUso.tom === 'suave' ? cores['texto-suave'] : cores.alerta }]}>
                  {linhaUso.texto}
                </Text>
                {!linhaUso.acabou ? (
                  <View style={s.usoBarra}>
                    <BarraSeda parte={linhaUso.pct / 100} tom={linhaUso.tom === 'suave' ? 'ok' : 'alerta'} rotulo={linhaUso.texto} />
                  </View>
                ) : null}
              </View>
            ) : null}
            {/* +50 pedidos (Gus 10/12/2026): no Plus pago, a partir de 80%; o servidor soma pelo webhook e o uso é lido de novo */}
            {liberado && !semIA && mostraMaisPedidos(uso, '') ? (
              <View style={s.maisPedidos}>
                <BotaoMaisPedidos aoComprar={() => [4000, 12000].forEach(ms_ => setTimeout(() => buscarUso().then(u => u && setUso(u)), ms_))} />
              </View>
            ) : null}
          </View>
          <View style={s.botoesTopo}>
            {liberado && conversas.length ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Conversas salvas" accessibilityState={{ disabled: pensando }} disabled={pensando} onPress={() => setListaAberta(true)} style={s.icone}>
                <History color={cores.texto} size={tam(20)} strokeWidth={2.2} />
              </Pressable>
            ) : null}
            {liberado && ms.length ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Nova conversa" accessibilityState={{ disabled: pensando }} disabled={pensando} onPress={novaConversa} style={s.icone}>
                <SquarePen color={cores.texto} size={tam(20)} strokeWidth={2.2} />
              </Pressable>
            ) : null}
            {/* relatar um problema da Mya à vista (Gus 21/12/2026, print 4-problema-nota) */}
            <Pressable accessibilityRole="button" accessibilityLabel="Relatar um problema" onPress={() => setRelatar(true)} style={s.icone}>
              <Bug color={cores.texto} size={tam(20)} strokeWidth={2.2} />
            </Pressable>
          </View>
        </View>
      </View>
      <ScrollView
        ref={rolagem}
        style={s.tela}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onScroll={aoRolarConversa}
        onLayout={segurar}
        onContentSizeChange={() => {
          if (!ms.length) return;
          segurar();
          rolagem.current?.scrollToEnd({ animated: true });
        }}
        contentContainerStyle={{ paddingTop: ESPACO_SEDA[2], paddingHorizontal: lado, paddingBottom: ESPACO_SEDA[6], gap: ESPACO_SEDA[5] }}>
        {/* o título só com a conversa vazia: conversando, o espaço é da conversa (Gus 10/12/2026) */}
        {(semIA ? !basica.length : !ms.length) ? (
          <View>
            <Mya tamanho={tam(100)} momento={fala.ouvindo ? 'ouvindo' : 'esperando'} estilo={s.myaGrande} />
            <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
              Oi, eu sou a Mya. O que a casa precisa?
            </Text>
          </View>
        ) : null}

        {semIA ? (
          /* a IA é do Plus (Gus 06/12/2026): no Grátis, um exemplo de conversa apagado (o que a pessoa está perdendo, Gus 20:02Z)
             e o convite embaixo; na web não há compra, então só o texto */
          <>
            <CartaoVidro>
              <Text style={[s.p, { color: cores['texto-suave'] }]}>
                No Grátis, eu anoto o simples: compras, contas, tarefas e lembretes. Montar, planejar e cuidar da casa por vocês é do Plus.
              </Text>
            </CartaoVidro>
            {basica.map(m =>
              m.papel === 'pessoa' ? (
                <View key={m.id} style={[s.bolha, { backgroundColor: cores['superficie-2'] }]}>
                  <Text style={[s.p, { color: cores.texto }]}>{m.texto}</Text>
                </View>
              ) : m.papel === 'mya' ? (
                <RespostaDaMya key={m.id}>
                  <Text style={[s.p, { color: cores.texto }]}>{m.texto}</Text>
                  {m.desfazer ? (
                    m.desfeito ? (
                      <Text style={[s.nota, { color: cores['texto-suave'] }]}>Desfeito.</Text>
                    ) : (
                      <Pressable accessibilityRole="button" accessibilityLabel="Desfazer o que a Mya anotou" onPress={() => desfazerBasica(m.id)} style={s.desfazerBasica} hitSlop={8}>
                        <Check color={cores.marca} size={tam(16)} strokeWidth={2.4} />
                        <Text style={[s.nota, { color: cores['texto-suave'] }]}>Feito · Desfazer</Text>
                      </Pressable>
                    )
                  ) : null}
                </RespostaDaMya>
              ) : (
                <RespostaDaMya key={m.id}>
                  <CartaoDoModelo modelo={m.modelo} botao={Platform.OS === 'web' ? null : textoDoConvite(presenteLivre(dados.perfil.planos))} aoConvite={() => setPlanos(true)} />
                </RespostaDaMya>
              ),
            )}
            {basica.length ? null : (
            <>
            <ExemploDaConversa />
          <CartaoVidro>
            <View style={{ gap: ESPACO_SEDA[3] }}>
              <Text style={[s.quemTexto, { color: cores.marca }]}>NO HOMYA PLUS</Text>
              <Text style={[s.p, { color: cores.texto }]}>
                {`É isso que a Mya faria pela sua casa agora: a rotina de limpeza montada e dividida, o cardápio da semana e a lista de compras prontos, cada um numa frase só. A Mya é do Plus.`}
              </Text>
              {Platform.OS === 'web' ? (
                <Text style={[s.p, { color: cores['texto-suave'] }]}>Assine pelo app do Homya no celular.</Text>
              ) : (
                <BotaoSeda titulo={textoDoConvite(presenteLivre(dados.perfil.planos))} onPress={() => setPlanos(true)} />
              )}
            </View>
          </CartaoVidro>
            </>
            )}
          </>
        ) : !ms.length ? (
          <>
            <Text style={[s.p, { color: cores['texto-suave'] }]}>
              Escreva ou fale como falaria com alguém da casa. Eu preparo e nada muda sem você tocar em Aplicar.
            </Text>
            {/* as sugestões dentro da conversa vazia, uma por cartão, com o que a resposta traz embaixo (print 6-ia) */}
            {liberado ? (
              <View style={{ gap: ESPACO_SEDA[2] }}>
                {botoes.map(t => {
                  const tipo = tipoDaSugestao(t);
                  return (
                    <Pressable key={t} accessibilityRole="button" accessibilityLabel={tipo ? `${t}. ${tipo}` : t} onPress={() => enviar(t)} style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
                      <CartaoVidro>
                        {/* sem a Mya em cada sugestão (varredura de UX, Gus 11/12/2026: ela aparecia 7 vezes na tela) */}
                        <View style={s.sugestao}>
                          <View style={{ flex: 1 }}>
                            <Text style={[s.sugestaoTexto, { color: cores.texto }]}>{t}</Text>
                            {tipo ? <Text style={[s.sugestaoTipo, { color: cores['texto-suave'] }]}>{tipo}</Text> : null}
                          </View>
                        </View>
                      </CartaoVidro>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </>
        ) : (
          ms.map(m =>
            m.papel === 'pessoa' ? (
              <View key={m.id} style={[s.bolha, { backgroundColor: cores['superficie-2'] }]}>
                <Text style={[s.p, { color: cores.texto }]}>{m.texto}</Text>
              </View>
            ) : (
              /* ao aplicar, a Mya da resposta dá o pulinho do Pronto */
              <RespostaDaMya
                key={m.id}
                momento={m.id === escrevendo ? 'respondendo' : m.id === prontoEm ? 'pronto' : 'esperando'}
                animada={m.id === prontoEm || m.id === escrevendo}>
                {m.texto && m.id === escrevendo ? (
                  <TextoCrescente texto={semIds(m.texto)} de={mostrado.current} estilo={[s.p, { color: cores.texto }]} aoAcabar={() => setEscrevendo(null)} />
                ) : m.texto ? (
                  <Text style={[s.p, { color: m.falha ? cores['texto-suave'] : cores.texto }]}>{semIds(m.texto)}</Text>
                ) : null}
                {m.parada && !m.falha ? <Text style={[s.nota, { color: cores['texto-suave'] }]}>Você parou a resposta aqui.</Text> : null}
                {/* os cartões entram depois que o texto terminou de aparecer */}
                {m.id === escrevendo ? null : (
                  <>
                {/* o cartão de destaque, como o da tela de boas-vindas (Gus 08/12/2026) */}
                {m.destaque ? <CartaoDestaque d={m.destaque} estilo={s.destaque} /> : null}
                {/* as fontes da pesquisa na web: links que abrem fora do app */}
                {m.fontes?.length ? (
                  <View style={s.fontes}>
                    <Text style={[s.quemTexto, { color: cores['texto-suave'] }]}>FONTES</Text>
                    {m.fontes.map(f => (
                      <Pressable key={f.url} accessibilityRole="link" accessibilityLabel={`Abrir a fonte: ${f.titulo}`} onPress={() => void abrirLink(f.url)} style={s.fonte}>
                        <Text numberOfLines={1} style={[s.fonteTexto, { color: cores.texto }]}>{f.titulo}</Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
                {m.falha && m.id === ms[ms.length - 1]?.id ? (
                  <View style={s.duas}>
                    <BotaoSeda titulo="Tentar de novo" contorno enviando={pensando} onPress={tentarDeNovo} />
                    <View style={s.vazio} />
                  </View>
                ) : null}
                {ehPacote(m) ? (
                  <CartaoPacote
                    ps={m.propostas ?? []}
                    desfazendo={desfazendo.has(m.id)}
                    aoAplicar={() => aplicarPacote(m)}
                    aoDesfazer={() => desfazerPacote(m)}
                    aoDispensar={() => {
                      medirIA('dispensou', (m.propostas ?? []).filter(p => p.estado === 'aberta' || p.estado === 'falhou'));
                      mudarVarias(m.id, p => (p.estado === 'aberta' || p.estado === 'falhou' ? { ...p, estado: 'dispensada' } : p));
                    }}
                    aoTirar={pid => {
                      medirIA('dispensou', (m.propostas ?? []).filter(p => p.id === pid && p.estado === 'aberta'));
                      mudarProposta(m.id, pid, x => (x.estado === 'aberta' ? { ...x, estado: 'dispensada' } : x));
                    }}
                    aoVoltar={pid => mudarProposta(m.id, pid, x => (x.estado === 'dispensada' ? { ...x, estado: 'aberta' } : x))}
                    aoEditar={(pid, args, resumo) => {
                      medirIA('editou', (m.propostas ?? []).filter(p => p.id === pid && p.estado === 'aberta'));
                      mudarProposta(m.id, pid, x => (x.estado === 'aberta' ? { ...x, args, resumo } : x));
                    }}
                  />
                ) : m.propostas?.map(p => (
                  <CartaoProposta
                    key={p.id}
                    p={p}
                    desfazendo={desfazendo.has(p.id)}
                    aoAplicar={() => aplicar(m, p)}
                    aoDesfazer={() => desfazer(m, p)}
                    aoDispensar={() => (medirIA('dispensou', [p]), mudarProposta(m.id, p.id, x => ({ ...x, estado: 'dispensada' })))}
                    aoEditar={(args, resumo) => (medirIA('editou', [p]), mudarProposta(m.id, p.id, x => (x.estado === 'aberta' ? { ...x, args, resumo } : x)))}
                  />
                ))}
                  </>
                )}
              </RespostaDaMya>
            ),
          )
        )}
        {/* os próximos pedidos, embaixo da última resposta (Gus 10/12/2026: em cima do campo, cobriam a mensagem enviada) */}
        {liberado && !semIA && !pensando && !escrevendo && ms.length && ms[ms.length - 1].papel === 'homya' && botoes.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: ESPACO_SEDA[2] }}>
            {botoes.map(t => (
              <Pressable key={t} accessibilityRole="button" onPress={() => enviar(t)} style={[s.chip, { borderColor: cores.borda }]}>
                <Text style={[s.chipTexto, { color: cores.texto }]}>{t}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
        {pensando && parcial ? (
          <RespostaDaMya momento="respondendo" animada>
            <TextoCrescente texto={parcial} estilo={[s.p, { color: cores.texto }]} aoMostrar={mostrar} />
            {/* o texto chega antes do cartão: sem isto parecia que tinha travado (Gus 08/12/2026) */}
            <View style={s.esperando} accessibilityLiveRegion="polite">
              <Mya tamanho={tam(32)} momento="pensando" />
              <Text style={[s.esperandoTexto, { color: cores['texto-suave'] }]}>{esperaDoCartao(parcial)}</Text>
            </View>
          </RespostaDaMya>
        ) : pensando ? (
          <RespostaDaMya momento="pensando" animada>
            <Text accessibilityLiveRegion="polite" style={[s.quemNome, s.pensandoTexto, { color: cores['texto-suave'] }]}>
              Pensando…
            </Text>
          </RespostaDaMya>
        ) : null}
      </ScrollView>

      {liberado ? (
        <Animated.View style={[{ paddingHorizontal: lado }, rodapeAnim]}>
          <ContornoNeon raio={RAIO_SEDA.campo} forte={focado} vivo>
            <CartaoVidro estilo={[{ borderRadius: RAIO_SEDA.campo }, focado ? { borderColor: cores['texto-suave'], borderTopColor: cores['texto-suave'] } : null]}>
              {/* o toque no campo já em foco (descer com a roda do mouse não tira o foco) também reabre o rodapé */}
              <View style={[s.campo, varias && s.campoVarias]}>
                <TextInput
                  ref={campoDoChat}
                  value={texto}
                  onChangeText={setTexto}
                  placeholder={linhaUso?.acabou ? (uso?.teste ? 'Você usou tudo do teste' : 'Você usou tudo deste mês') : 'Peça à Mya…'}
                  editable={!linhaUso?.acabou}
                  placeholderTextColor={cores['texto-suave']}
                  accessibilityLabel="Pedido para a Mya"
                  multiline={!linhaUso?.acabou}
                  numberOfLines={1}
                  onContentSizeChange={e => setAlturaCampo(e.nativeEvent.contentSize.height)}
                  /* escrevendo, só o campo fica (o teclado já cobre o menu, e a folga dele deixava o rodapé grosso);
                     ao sair do campo, tudo volta */
                  onFocus={() => {
                    setFocado(true);
                    focadoAgora.current = true;
                    trocarRodape(true);
                  }}
                  onBlur={() => {
                    setFocado(false);
                    focadoAgora.current = false;
                    trocarRodape(false);
                  }}
                  maxLength={MAX_LETRAS + 50}
                  onSubmitEditing={() => (semIA ? enviarBasica() : enviar())}
                  /* mais de uma linha: o campo cresce com 12 px de folga em cima e embaixo e as linhas a 1,4 (Gus 10/12/2026) */
                  style={[s.entrada, SEM_CONTORNO, { color: cores.texto }, varias ? s.entradaVarias : null, varias && alturaCampo && !linhaUso?.acabou ? { height: Math.min(ALTURA_MAXIMA_DO_CAMPO, alturaCampo) } : null]}
                />
                {/* o microfone: a fala vira texto no próprio aparelho, sem gastar o uso (print 15); falando, vira o quadrado de parar */}
                {fala.disponivel && !linhaUso?.acabou ? (
                  fala.ouvindo ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="Parar de ouvir" onPress={fala.parar} style={s.icone}>
                      <View style={[s.parar, { backgroundColor: cores.acao }]}>
                        <Square color={cores['acao-texto']} fill={cores['acao-texto']} size={tam(12)} strokeWidth={2} />
                      </View>
                    </Pressable>
                  ) : (
                    <Pressable accessibilityRole="button" accessibilityLabel="Falar o pedido" accessibilityState={{ disabled: pensando }} disabled={pensando} onPress={() => void fala.comecar()} style={s.icone}>
                      <Mic color={cores['texto-suave']} size={tam(20)} strokeWidth={2.2} />
                    </Pressable>
                  )
                ) : null}
                {/* a Mya é o botão de enviar (print 14): vazia, respira; com texto, acorda no vidro claro com a setinha.
                    Enquanto ela responde, vira o quadrado de parar, o mesmo do microfone (Gus 12/12/2026, DEC-M-123) */}
                {pensando && !semIA ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Parar a resposta" onPress={pararResposta} style={s.enviar} hitSlop={4}>
                    <View style={[s.pararGrande, { backgroundColor: cores.acao }]}>
                      <Square color={cores['acao-texto']} fill={cores['acao-texto']} size={tam(14)} strokeWidth={2} />
                    </View>
                  </Pressable>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Enviar"
                    accessibilityState={{ disabled: !pode }}
                    disabled={!pode}
                    onPress={() => (semIA ? enviarBasica() : enviar())}
                    style={s.enviar}>
                    <Mya tamanho={tam(40)} momento={momentoDoEnviar} clara={pode} />
                    {pode ? (
                      <View style={[s.seta, { backgroundColor: cores.acao, borderColor: cores.fundo }]}>
                        <ArrowUp color={cores['acao-texto']} size={tam(11)} strokeWidth={3} />
                      </View>
                    ) : null}
                  </Pressable>
                )}
              </View>
            </CartaoVidro>
          </ContornoNeon>
          {fala.ouvindo ? (
            <Text style={[s.nota, { color: cores['texto-suave'] }]} accessibilityLiveRegion="polite">
              Ouvindo… toque no quadrado para parar.
            </Text>
          ) : null}
          {longo ? <Text style={[s.nota, { color: cores.erro }]}>Pedido longo: até {MAX_LETRAS} letras.</Text> : null}
        </Animated.View>
      ) : null}

      <JanelaPlanos aberta={planos} motivo="A Mya é do Plus." aoFechar={() => setPlanos(false)} />
      <ConsentimentoIA aberta={liberado && emFoco && aceito === false && !gratis} aoAceitar={() => void aceitar()} aoRecusar={() => {
          setEmFoco(false);
          voltar();
        }} />
      <JanelaFale aberta={relatar} aoFechar={() => setRelatar(false)} problema onde="conversa com a Mya" />
      <JanelaSeda aberta={listaAberta} titulo="Conversas" aoFechar={() => setListaAberta(false)}>
        <BotaoSeda titulo="Nova conversa" onPress={novaConversa} />
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>Ficam só neste aparelho; as 30 mais recentes.</Text>
        <View>
          {conversas.map((c, i) => {
            const aberta = c.id === conversaId.current;
            return (
              <View key={c.id} style={[s.conversa, i ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: cores.linha } : null]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${c.titulo}, ${quandoDaConversa(c.em)}${aberta ? ', aberta' : ''}`}
                  onPress={() => abrirConversa(c.id)}
                  style={s.conversaAbrir}>
                  <Text numberOfLines={1} style={[s.conversaTitulo, { color: cores.texto, fontFamily: aberta ? FONTE.media : FONTE.regular }]}>{c.titulo}</Text>
                  <Text style={[s.conversaQuando, { color: cores['texto-suave'] }]}>{aberta ? 'aberta agora' : quandoDaConversa(c.em)}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Excluir a conversa ${c.titulo}`} onPress={() => apagarConversa(c.id)} style={s.icone}>
                  <Trash2 color={cores['texto-suave']} size={tam(18)} strokeWidth={2.2} />
                </Pressable>
              </View>
            );
          })}
        </View>
      </JanelaSeda>
    </KeyboardAvoidingView>
  );
}

/* o campo com mais de uma linha (Gus 10/12/2026): 12 px de folga em cima e embaixo, e cresce até 5 linhas */
const FOLGA_DO_CAMPO = 12;
const ALTURA_MAXIMA_DO_CAMPO = Math.round(LETRA_DO_CAMPO * 1.4) * 5 + FOLGA_DO_CAMPO * 2;

/* na web, o navegador desenha um contorno próprio no campo em foco; aqui quem mostra o foco é a borda do campo inteiro */
const SEM_CONTORNO = (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as TextStyle | null;

const s = StyleSheet.create({
  tela: { flex: 1 },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56, marginTop: ESPACO_SEDA[4] },
  voltar: { flexDirection: 'row', alignItems: 'center', minHeight: ESPACO_SEDA.toque, marginLeft: -tam(6) },
  voltarTexto: { fontSize: tam(17), fontFamily: FONTE.media },
  botoesTopo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  icone: { width: ESPACO_SEDA.toque, height: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  conversa: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  conversaAbrir: { flex: 1, minHeight: ESPACO_SEDA.toque + ESPACO_SEDA[3], justifyContent: 'center', gap: tam(2) },
  conversaTitulo: { fontSize: tam(16), lineHeight: tam(22) },
  conversaQuando: { fontSize: tam(13), fontFamily: FONTE.regular },
  contexto: { fontSize: tam(12), letterSpacing: tam(1.8), fontFamily: FONTE.regular },
  titulo: { marginTop: ESPACO_SEDA[1], fontSize: tam(30), lineHeight: tam(36), letterSpacing: -tam(1), fontFamily: FONTE.leve },
  p: { fontSize: tam(17), lineHeight: tam(24), fontFamily: FONTE.regular },
  bolha: { alignSelf: 'flex-end', maxWidth: '85%', borderRadius: RAIO_SEDA.campo, paddingHorizontal: ESPACO_SEDA[4], paddingVertical: ESPACO_SEDA[3] },
  resposta: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACO_SEDA[2] },
  respostaMya: { width: tam(56), marginTop: -tam(10) },
  respostaCorpo: { flex: 1, minWidth: 0, gap: ESPACO_SEDA[3] },
  pensandoTexto: { marginTop: tam(18) },
  quem: { flexDirection: 'row', alignItems: 'center', gap: tam(6) },
  quemTexto: { fontSize: tam(12), letterSpacing: tam(1.8), fontFamily: FONTE.regular },
  quemNome: { fontSize: tam(14), fontFamily: FONTE.media },
  myaGrande: { marginBottom: ESPACO_SEDA[3], marginLeft: -tam(10) },
  nomeComMya: { flexDirection: 'row', alignItems: 'center', gap: tam(4) },
  usoTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: ESPACO_SEDA[2] },
  usoBarra: { width: tam(72) },
  maisPedidos: { alignItems: 'center', marginTop: ESPACO_SEDA[2] },
  parar: { width: tam(30), height: tam(30), borderRadius: tam(15), alignItems: 'center', justifyContent: 'center' },
  pararGrande: { width: tam(36), height: tam(36), borderRadius: tam(18), alignItems: 'center', justifyContent: 'center' },
  seta: { position: 'absolute', right: tam(1), bottom: tam(1), width: tam(17), height: tam(17), borderRadius: tam(9), borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  proposta: { marginTop: 0 },
  itemExemplo: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACO_SEDA[2] },
  faixaModelo: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  desfazerBasica: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[1], minHeight: 44, alignSelf: 'flex-start' },
  itemExemploTexto: { flex: 1, fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  botaoExemplo: { alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: RAIO_SEDA.campo, marginTop: ESPACO_SEDA[1] },
  propostaTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[2] },
  propostaTitulo: { flex: 1, fontSize: tam(16), fontFamily: FONTE.media },
  nota: { marginTop: ESPACO_SEDA[2], fontSize: tam(14), fontFamily: FONTE.regular },
  esperando: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], minHeight: ESPACO_SEDA.toque },
  esperandoTexto: { fontSize: tam(14), fontFamily: FONTE.media },
  destaque: { marginTop: tam(2) },
  uso: { fontSize: tam(12), lineHeight: tam(16), fontFamily: FONTE.regular, textAlign: 'center' },
  meio: { flex: 1, alignItems: 'center' },
  nome: { fontSize: tam(17), fontFamily: FONTE.media },
  sugestao: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACO_SEDA[3] },
  sugestaoTexto: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular },
  sugestaoTipo: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, marginTop: tam(2) },
  fontes: { gap: tam(2) },
  fonte: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center' },
  fonteTexto: { fontSize: tam(15), fontFamily: FONTE.media, textDecorationLine: 'underline' },
  linhas: { marginTop: ESPACO_SEDA[3], gap: ESPACO_SEDA[3] },
  linha: { flexDirection: 'row', alignItems: 'flex-start', gap: ESPACO_SEDA[2] },
  linhaTexto: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.media },
  notaLinha: { marginTop: tam(2), fontSize: tam(14), fontFamily: FONTE.regular },
  duas: { flexDirection: 'row', gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[4] },
  vazio: { flex: 1 },
  riscada: { textDecorationLine: 'line-through' },
  /* o cartão com escolhas (print 8-ia-proposta): linhas mais juntas, minutos e a marca à direita, o total e um Aplicar largo */
  linhasJuntas: { marginTop: ESPACO_SEDA[1] },
  linhaPacote: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], minHeight: ESPACO_SEDA.toque + tam(4) },
  rotuloGrupo: { marginTop: ESPACO_SEDA[3], fontSize: tam(14), fontFamily: FONTE.regular },
  minutos: { fontSize: tam(15), fontFamily: FONTE.regular },
  divisor: { height: StyleSheet.hairlineWidth, marginTop: ESPACO_SEDA[4] },
  total: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[3] },
  totalTexto: { flex: 1, fontSize: tam(17), fontFamily: FONTE.media },
  aplicarSo: { marginTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[1] },
  agoraNao: { minHeight: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  agoraNaoTexto: { fontSize: tam(15), fontFamily: FONTE.media },
  itens: { marginTop: ESPACO_SEDA[2] },
  item: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], minHeight: ESPACO_SEDA.toque },
  itemNome: { flex: 1, fontSize: tam(16), fontFamily: FONTE.regular },
  edicao: { borderRadius: RAIO_SEDA.campo, padding: ESPACO_SEDA[3], gap: ESPACO_SEDA[2] },
  lado: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  rotuloCampo: { fontSize: tam(13), fontFamily: FONTE.media, marginBottom: tam(4), marginLeft: tam(2) },
  campoCartao: { minHeight: ESPACO_SEDA.toque + tam(4), borderRadius: tam(12), borderWidth: 1, paddingHorizontal: ESPACO_SEDA[3], fontSize: LETRA_DO_CAMPO, fontFamily: FONTE.regular },
  chip: { minHeight: ESPACO_SEDA.toque, flexDirection: 'row', alignItems: 'center', gap: tam(6), justifyContent: 'center', borderRadius: RAIO_SEDA.pilula, borderWidth: 1, paddingHorizontal: ESPACO_SEDA[4] },
  chipTexto: { fontSize: tam(14), fontFamily: FONTE.media },
  /* o campo fino (Gus 08/12: "o bloco do campo é bem grande"): o vidro tem 18 de folga; aqui sobra 4 em cima e embaixo, 52 no total */
  campo: { flexDirection: 'row', alignItems: 'center', gap: tam(4), marginVertical: -tam(14), marginLeft: tam(2), marginRight: -tam(12) },
  /* com várias linhas, a Mya e o microfone ficam embaixo, perto do polegar */
  campoVarias: { alignItems: 'flex-end' },
  /* includeFontPadding: no Android a fonte ganha uma folga em cima e embaixo que engrossava o campo */
  entrada: { flex: 1, fontSize: LETRA_DO_CAMPO, fontFamily: FONTE.regular, maxHeight: ALTURA_MAXIMA_DO_CAMPO, paddingVertical: tam(8), textAlignVertical: 'center', includeFontPadding: false },
  entradaVarias: { paddingVertical: FOLGA_DO_CAMPO, lineHeight: Math.round(LETRA_DO_CAMPO * 1.4), textAlignVertical: 'top' },
  enviar: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
