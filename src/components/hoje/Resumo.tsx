/* O resumo da semana (domingo e segunda) e do mês (dia 1 ao 3), no desenho aprovado pelo Gus (C-06, 11/12/2026) e montado por regra
   fixa, sem IA (P2 da avaliação crítica, 12/12/2026): o cartão no Hoje e as telas, uma por vez, como um "story". Cada tela tem
   "Compartilhar esta tela" (a imagem no celular; o texto no site), menos a última, a ideia da Mya, que só a pessoa vê.
   A Mya é a da própria pessoa (a aparência fica no aparelho). Regras em src/dados/regras/resumo.ts. É análise: do Plus (DEC-M-064);
   no Grátis, o cartão leva à prévia do Plus com os números da casa. */
import { useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Modal, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Circle, Share2, X } from 'lucide-react-native';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';

import { BotaoSeda, CartaoVidro } from '@/components/ui';
import { FundoLuz } from '@/components/ui/FundoLuz';
import { Mya } from '@/components/ui/mya';
import { useTravas, useTextoDoConvite } from '@/components/eu/Plus';
import { useDados } from '@/dados/dados';
import { useTarefas } from '@/dados/tarefas';
import { useJogo, useRanking } from '@/dados/pontos';
import { nomeDaLiga } from '@/dados/regras/casa';
import {
  chaveDoResumo, falaDaMya, ligaNoResumo, montarResumo, periodoDoResumo, resumoDeHoje, textoParaCompartilhar,
  type LigaDoResumo, type Periodo, type Resumo, type TipoResumo,
} from '@/dados/regras/resumo';
import { gravar, ler } from '@/lib/guardado';
import { brl, hojeStr } from '@/lib/datas';
import { useSeda, useTema } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const CHAVE_VISTOS = 'homya-resumos-vistos';

/* o resumo de hoje (ou o pedido, para a prévia), já montado; null quando não é dia de resumo ou não há nada para contar */
export function useResumo(tipoPedido?: TipoResumo): { resumo: Resumo; liga: LigaDoResumo; nome: string; sozinho: boolean } | null {
  const { dados, eu } = useDados();
  const { liga: ligaOn } = useJogo();
  const { D } = useRanking(ligaOn);
  const hoje = hojeStr();
  const tipo = tipoPedido ?? resumoDeHoje(hoje);
  return useMemo(() => {
    if (!tipo) return null;
    const p = periodoDoResumo(hoje, tipo);
    const resumo = montarResumo(dados, p, hoje);
    if (resumo.vazio) return null;
    const liga = ligaOn && D ? ligaNoResumo({ nome: nomeDaLiga(D.league), rows: D.rows, publica: D.public }) : null;
    const nome = dados.membros.find(m => m.user_id === eu)?.display_name || 'você';
    return { resumo, liga, nome, sozinho: dados.membros.length < 2 };
  }, [tipo, hoje, dados, eu, ligaOn, D]);
}

/* o resumo de um período qualquer, para a página do Resumo (DEC-M-190); null quando a casa não tem nada no período */
export function useResumoDo(p: Periodo): { resumo: Resumo; liga: LigaDoResumo; nome: string; sozinho: boolean } | null {
  const { dados, eu } = useDados();
  const { liga: ligaOn } = useJogo();
  const { D } = useRanking(ligaOn);
  const hoje = hojeStr();
  return useMemo(() => {
    const resumo = montarResumo(dados, p, hoje);
    if (resumo.vazio) return null;
    const liga = ligaOn && D ? ligaNoResumo({ nome: nomeDaLiga(D.league), rows: D.rows, publica: D.public }) : null;
    const nome = dados.membros.find(m => m.user_id === eu)?.display_name || 'você';
    return { resumo, liga, nome, sozinho: dados.membros.length < 2 };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- o período muda pelo início e pelo tipo, não pelo objeto
  }, [p.tipo, p.de, hoje, dados, eu, ligaOn, D]);
}

/* o cartão no Hoje: "O resumo da semana está pronto"; some depois de visto ou dispensado (por período, pessoa e casa, no aparelho) */
export function CartaoDoResumo() {
  const r = useResumo();
  const { cores } = useSeda();
  const { gratis } = useTravas();
  const router = useRouter();
  const convite = useTextoDoConvite();
  const { eu, casaId } = useDados();
  const [vistos, setVistos] = useState<string[] | null>(null);
  const [aberto, setAberto] = useState(false);
  useEffect(() => {
    void ler<string[]>(CHAVE_VISTOS, []).then(v => setVistos(Array.isArray(v) ? v : []));
  }, []);
  if (!r || !vistos) return null;
  // por pessoa e casa: quem mora em duas casas (ou troca de conta no aparelho) vê o resumo de cada uma
  const k = `${eu ?? ''}-${casaId ?? ''}-${chaveDoResumo(r.resumo.periodo)}`;
  if (vistos.includes(k) && !aberto) return null;
  const marcarVisto = () => {
    const novo = [...vistos.filter(x => x !== k), k].slice(-30);
    setVistos(novo);
    void gravar(CHAVE_VISTOS, novo);
  };
  const qual = r.resumo.periodo.tipo === 'semana' ? 'da semana' : `de ${r.resumo.rotulo}`;
  return (
    <>
      <CartaoVidro>
        <View style={s.cartao}>
          <Mya tamanho={tam(40)} />
          <View style={{ flex: 1 }}>
            <Text style={[s.cartaoTitulo, { color: cores.texto }]}>O resumo {qual} está pronto</Text>
            <Text style={[s.cartaoSub, { color: cores['texto-suave'] }]}>
              {gratis ? previaDoGratis(r.resumo) : 'Quem fez o quê, as contas e o mercado, para ver e compartilhar.'}
            </Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Dispensar o resumo" hitSlop={8} onPress={marcarVisto} style={s.fechar}>
            <X color={cores['texto-suave']} size={tam(20)} strokeWidth={2} />
          </Pressable>
        </View>
        <View style={{ marginTop: ESPACO_SEDA[3] }}>
          <BotaoSeda
            titulo={gratis ? convite : 'Ver o resumo'}
            onPress={() => (gratis ? router.push('/eu/plus') : (setAberto(true), marcarVisto()))}
          />
        </View>
      </CartaoVidro>
      <TelasDoResumo dados={aberto ? r : null} aoFechar={() => setAberto(false)} />
    </>
  );
}

/* no Grátis, o cartão mostra o que a pessoa está perdendo, com os números da casa (Gus 06/12/2026: todo convite do Plus mostra a perda) */
export function previaDoGratis(r: Resumo) {
  const partes = [r.quem.total ? `${r.quem.total} ${r.quem.total === 1 ? 'tarefa' : 'tarefas'}` : null, r.contas.total ? `${r.contas.total} ${r.contas.total === 1 ? 'conta' : 'contas'}` : null, r.mercado.idas ? `${r.mercado.idas} ${r.mercado.idas === 1 ? 'ida ao mercado' : 'idas ao mercado'}` : null].filter(Boolean);
  return `${partes.length ? `Vocês tiveram ${partes.join(', ')}. ` : ''}Quem fez o quê e as contas, no Homya Plus.`;
}

type Tela = { id: 'em-dia' | 'quem' | 'contas' | 'liga' | 'ideia'; conteudo: ReactNode };

/* as telas, uma por vez: tocar à direita avança, à esquerda volta; o X fecha */
export function TelasDoResumo({ dados: r, aoFechar }: { dados: ReturnType<typeof useResumo>; aoFechar: () => void }) {
  const { cores } = useSeda();
  const { modo } = useTema();
  const ins = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const quadro = useRef<ComponentRef<typeof View>>(null);
  const { tarefas, moverAtrasadas } = useTarefas();
  const desfazer = useRef<(() => void) | null>(null);
  const router = useRouter();
  const [aplicada, setAplicada] = useState(false);
  if (!r) return null;
  const { resumo, liga, nome, sozinho } = r;
  const T = (t: string, estilo: object) => <Text style={[estilo, { color: cores.texto }]}>{t}</Text>;
  const suave = (t: string) => <Text style={[s.nota, { color: cores['texto-suave'] }]}>{t}</Text>;
  const cabeca = (t: string) => (
    <View style={s.cabeca}>
      <Mya tamanho={tam(32)} />
      <Text style={[s.cabecaTexto, { color: cores.texto }]}>{t}</Text>
    </View>
  );
  const quem = resumo.quem;
  const maxN = Math.max(1, ...quem.pessoas.map(p => p.n));
  const em = resumo.emDia;
  const dif = em.feitas - em.antes;
  const quando = resumo.periodo.tipo === 'semana' ? 'na semana passada' : 'no mês passado';
  const ladrilho = (rotulo: string, valor: string, sub?: string | null) => (
    <View style={[s.ladrilho, { backgroundColor: cores.vidro, borderColor: cores.borda }]}>
      <Text style={[s.nota, { color: cores['texto-suave'] }]}>{rotulo}</Text>
      <Text style={[s.ladrilhoValor, { color: cores.texto }]} numberOfLines={1}>{valor}</Text>
      {sub ? <Text style={[s.nota, { color: cores['texto-suave'] }]} numberOfLines={2}>{sub}</Text> : null}
    </View>
  );
  const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
  const telas: Tela[] = [
    {
      id: 'em-dia',
      conteudo: (
        <>
          <View style={s.cabeca}>
            <Mya tamanho={tam(56)} />
            <Text style={[s.fala, { color: cores.texto }]}>{falaDaMya(nome, resumo.periodo, sozinho)}</Text>
          </View>
          {resumo.emDia.pct != null ? (
            <>
              {T(`${resumo.emDia.pct}%`, s.numero)}
              {T(`${resumo.periodo.tipo === 'semana' ? 'da semana' : 'do mês'} em dia.${resumo.emDia.destaque ? `\n${resumo.emDia.destaque}` : ''}`, s.frase)}
            </>
          ) : (
            T('Uma casa em ordem.', s.frase)
          )}
          <View style={s.grade}>
            {ladrilho('Tarefas feitas', String(em.feitas), em.antes ? (dif > 0 ? `${dif} a mais que ${quando}` : dif < 0 ? `${-dif} a menos que ${quando}` : `o mesmo que ${quando}`) : null)}
            {ladrilho('No prazo', String(em.noPrazo), em.atrasadas ? `${plural(em.atrasadas, 'ficou', 'ficaram')} para trás` : 'nada ficou para trás')}
            {resumo.contas.total ? ladrilho('Contas pagas', `${resumo.contas.pagas} de ${resumo.contas.total}`, null) : null}
            {resumo.mercado.idas ? ladrilho('Mercado', plural(resumo.mercado.idas, 'ida', 'idas'), resumo.mercado.itens ? plural(resumo.mercado.itens, 'item', 'itens') : null) : null}
            {em.diaForte ? ladrilho('Dia mais cheio', em.diaForte, null) : null}
          </View>
        </>
      ),
    },
    {
      id: 'quem',
      conteudo: (
        <>
          {cabeca(sozinho ? 'O que você fez' : 'Quem fez o quê')}
          {T(quem.frase, s.titulo)}
          {quem.total && !sozinho ? (
            <CartaoVidro>
              {quem.pessoas.map(p => (
                <View key={p.id} style={s.pessoa}>
                  <View style={s.pessoaLinha}>
                    <Text style={[s.pessoaNome, { color: cores.texto }]} numberOfLines={1}>{p.nome}</Text>
                    <Text style={[s.pessoaNome, { color: cores.texto }]}>{p.n}</Text>
                  </View>
                  <View style={[s.trilho, { backgroundColor: cores.barra }]}>
                    <View style={[s.preenche, { width: `${(p.n / maxN) * 100}%`, backgroundColor: cores['cat-limpeza'] }]} />
                  </View>
                  <Text style={[s.nota, { color: cores['texto-suave'], marginTop: tam(4) }]} numberOfLines={1}>
                    {[`${p.noPrazo} no prazo`, p.pagou ? plural(p.pagou, 'conta paga', 'contas pagas') : null, p.top ? `mais: ${p.top}` : null].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              ))}
            </CartaoVidro>
          ) : null}
          {em.feitas ? (
            <CartaoVidro>
              {suave(resumo.periodo.tipo === 'semana' ? 'Tarefas por dia' : 'Tarefas por semana')}
              <View style={s.barrasDia} accessibilityLabel={em.barras.map(b => `${b.rotulo}: ${b.n}`).join(', ')}>
                {em.barras.map((b, k) => (
                  <View key={k} style={s.colBarra}>
                    <Text style={[s.nota, { color: cores['texto-suave'] }]}>{b.n || ''}</Text>
                    <View style={[s.barraDia, { height: tam(6) + (tam(64) * b.n) / Math.max(1, ...em.barras.map(x => x.n)), backgroundColor: b.n ? cores['cat-limpeza'] : cores.barra }]} />
                    <Text style={[s.nota, { color: cores['texto-suave'] }]}>{b.rotulo}</Text>
                  </View>
                ))}
              </View>
            </CartaoVidro>
          ) : null}
          {quem.top3.length ? (
            <CartaoVidro>
              {suave('As mais feitas')}
              {quem.top3.map((x, k) => (
                <View key={x.titulo} style={s.lista}>
                  <Text style={[s.linha, { color: cores.texto, flex: 1 }]} numberOfLines={1}>{`${k + 1}. ${x.titulo}`}</Text>
                  <Text style={[s.linha, { color: cores['texto-suave'] }]}>{`${x.n}×`}</Text>
                </View>
              ))}
            </CartaoVidro>
          ) : null}
        </>
      ),
    },
    {
      id: 'contas',
      conteudo: (
        <>
          {cabeca('Contas e mercado')}
          {resumo.contas.total ? (
            <>
              {T(`${resumo.contas.noPrazo} de ${resumo.contas.total}`, s.numero)}
              {T(resumo.contas.frase, s.frase)}
            </>
          ) : (
            T(resumo.contas.frase, s.titulo)
          )}
          {resumo.contas.lista.length ? (
            <CartaoVidro>
              {resumo.contas.lista.slice(0, 6).map(c => (
                <View key={`${c.titulo}-${c.dia}`} style={s.lista}>
                  {c.noPrazo ? <Check color={cores.ok} size={tam(18)} strokeWidth={2} /> : <Circle color={c.paga ? cores.alerta : cores['texto-suave']} size={tam(16)} strokeWidth={2} />}
                  <Text style={[s.linha, { color: cores.texto, flex: 1 }]} numberOfLines={1}>{c.titulo}</Text>
                  <Text style={[s.nota, { color: cores['texto-suave'] }]}>{c.paga ? `${c.quem ?? ''}${c.quem ? ' · ' : ''}dia ${c.dia}` : `vence dia ${c.dia}`}</Text>
                </View>
              ))}
              {resumo.contas.lista.length > 6 ? suave(`e mais ${resumo.contas.lista.length - 6}`) : null}
            </CartaoVidro>
          ) : null}
          {resumo.mercado.frase ? (
            <CartaoVidro>
              {suave('Mercado')}
              {T(resumo.mercado.frase, s.linha)}
              {resumo.mercado.lojas.length ? suave(`Em ${resumo.mercado.lojas.join(', ')}`) : null}
              {resumo.mercado.maisComprados.length ? suave(`Mais comprados: ${resumo.mercado.maisComprados.join(', ').toLowerCase()}`) : null}
            </CartaoVidro>
          ) : null}
          {suave('Sem valores em reais no que sai do app.')}
        </>
      ),
    },
    ...(liga
      ? [
          {
            id: 'liga' as const,
            conteudo: (
              <>
                {cabeca('A Liga')}
                {T(liga.pos ? `${liga.nome} · ${liga.pos}º do grupo` : `Liga ${liga.nome}`, s.titulo)}
                <View style={s.grade}>
                  {liga.pts != null ? ladrilho('Pontos no mês', String(liga.pts), null) : null}
                  {ladrilho('Casas no grupo', String(liga.casas), null)}
                </View>
                {liga.vizinhas.length ? (
                  <CartaoVidro>
                    {liga.vizinhas.map(v => (
                      <View key={v.pos} style={s.lista}>
                        <Text style={[s.linha, { color: v.eu ? cores.texto : cores['texto-suave'], width: tam(36) }]}>{`${v.pos}º`}</Text>
                        <Text style={[s.linha, { color: v.eu ? cores.texto : cores['texto-suave'], flex: 1, fontFamily: v.eu ? FONTE.media : FONTE.regular }]} numberOfLines={1}>{v.eu ? 'Vocês' : v.nome}</Text>
                        <Text style={[s.linha, { color: cores['texto-suave'] }]}>{`${v.pts} pts`}</Text>
                      </View>
                    ))}
                  </CartaoVidro>
                ) : null}
                {suave(liga.frase)}
              </>
            ),
          },
        ]
      : []),
    ...(resumo.ideia || resumo.reais.contas || resumo.reais.mercado
      ? [
          {
            id: 'ideia' as const,
            conteudo: (
              <>
                <Text style={[s.rotuloIdeia, { color: cores['texto-suave'] }]}>{resumo.periodo.tipo === 'semana' ? 'PARA A PRÓXIMA SEMANA' : 'PARA ESTE MÊS'}</Text>
                <View style={{ alignItems: 'center', marginVertical: ESPACO_SEDA[6] }}>
                  <Mya tamanho={tam(88)} momento={aplicada ? 'pronto' : undefined} />
                </View>
                {resumo.ideia ? T(`“${resumo.ideia.texto}”`, s.ideia) : T(resumo.periodo.tipo === 'semana' ? 'Uma semana sem nada para mudar.' : 'Um mês sem nada para mudar.', s.ideia)}
                {resumo.reais.contas || resumo.reais.mercado ? (
                  <View style={{ marginTop: ESPACO_SEDA[6] }}>
                    <Text style={[s.rotuloIdeia, { color: cores['texto-suave'], marginBottom: ESPACO_SEDA[2] }]}>SÓ PARA VOCÊ</Text>
                    <View style={s.grade}>
                      {resumo.reais.contas ? ladrilho('Contas pagas', brl(resumo.reais.contas), null) : null}
                      {resumo.reais.mercado
                        ? ladrilho('Mercado', brl(resumo.reais.mercado), resumo.reais.mercadoAntes ? `${brl(resumo.reais.mercadoAntes)} ${quando}` : null)
                        : null}
                    </View>
                  </View>
                ) : null}
              </>
            ),
          },
        ]
      : []),
  ];
  const atual = telas[Math.min(i, telas.length - 1)];
  const ehIdeia = atual.id === 'ideia';
  const fechar = () => (setI(0), setAplicada(false), aoFechar());
  const compartilhar = async () => {
    const texto = textoParaCompartilhar(resumo, atual.id as 'em-dia' | 'quem' | 'contas' | 'liga', liga);
    try {
      if (Platform.OS !== 'web' && quadro.current && (await Sharing.isAvailableAsync())) {
        const uri = await captureRef(quadro, { format: 'png', quality: 1 });
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Compartilhar o resumo', UTI: 'public.png' });
        return;
      }
    } catch {
      /* sem a imagem (build antigo, sem permissão): vai o texto */
    }
    await Share.share({ message: texto }).catch(() => {});
  };
  const aplicar = () => {
    const a = resumo.ideia?.acao;
    if (!a) return;
    if (a.tipo === 'mudarDia') {
      const t = tarefas.find(x => x.id === a.tarefa);
      if (!t) return;
      desfazer.current = moverAtrasadas([t], a.para); // só a data muda; as próximas vêm dela
      setAplicada(true);
    } else if (a.tipo === 'conta') {
      fechar();
      router.push({ pathname: '/conta/[id]', params: { id: a.conta, de: 'hoje' } });
    } else {
      fechar();
      router.navigate('/tarefas');
    }
  };
  const textoDoBotao = (() => {
    const a = resumo.ideia?.acao;
    if (!a) return null;
    if (a.tipo === 'mudarDia') return aplicada ? 'Feito: passou para o dia seguinte' : 'Aplicar a ideia';
    return a.tipo === 'conta' ? 'Escolher quem paga' : 'Abrir a tarefa';
  })();
  return (
    <Modal visible animationType="fade" presentationStyle="fullScreen" onRequestClose={fechar} statusBarTranslucent>
      <View style={[s.tudo, { backgroundColor: cores.fundo, paddingTop: ins.top + ESPACO_SEDA[2], paddingBottom: ins.bottom + ESPACO_SEDA[4] }]}>
        <View ref={quadro} collapsable={false} style={[s.quadro, { backgroundColor: cores.fundo }]}>
          <FundoLuz modo={modo} />
          <View style={s.barras} accessibilityLabel={`Tela ${i + 1} de ${telas.length}`}>
            {telas.map((t, k) => (
              <View key={t.id} style={[s.barrinha, { backgroundColor: k <= i ? cores.texto : cores.barra }]} />
            ))}
          </View>
          <View style={s.topo}>
            <Text style={[s.marca, { color: cores.texto }]}>homya.</Text>
            <Text style={[s.periodo, { color: cores['texto-suave'] }]}>{resumo.rotulo.toUpperCase()}</Text>
          </View>
          <View style={s.corpo}>{atual.conteudo}</View>
          {ehIdeia ? null : (
            <View style={s.rodape}>
              <Text style={[s.rodapeTexto, { color: cores['texto-suave'] }]}>A casa em ordem. A cabeça mais leve.</Text>
              <Text style={[s.rodapeTexto, { color: cores['texto-suave'] }]}>homya.app</Text>
            </View>
          )}
          {/* tocar à esquerda volta, à direita avança (por cima do conteúdo, embaixo dos botões) */}
          <Pressable accessibilityRole="button" accessibilityLabel="Tela anterior" style={[s.toque, { left: 0 }]} onPress={() => setI(x => Math.max(0, x - 1))} />
          <Pressable accessibilityRole="button" accessibilityLabel="Próxima tela" style={[s.toque, { right: 0 }]} onPress={() => (i >= telas.length - 1 ? fechar() : setI(x => x + 1))} />
        </View>
        <View style={s.acoes}>
          {ehIdeia ? (
            <>
              {textoDoBotao ? <BotaoSeda titulo={textoDoBotao} onPress={aplicar} disabled={aplicada} contorno /> : null}
              {aplicada ? (
                <Pressable accessibilityRole="button" onPress={() => (desfazer.current?.(), (desfazer.current = null), setAplicada(false))} style={s.desfazer}>
                  <Text style={[s.nota, { color: cores.texto, textDecorationLine: 'underline' }]}>Desfazer</Text>
                </Pressable>
              ) : null}
              <Text style={[s.nota, { color: cores['texto-suave'], textAlign: 'center' }]}>Só você vê esta tela. Ela não é compartilhada.</Text>
            </>
          ) : (
            <Pressable accessibilityRole="button" onPress={compartilhar} style={[s.compartilhar, { backgroundColor: cores.acao }]}>
              <Share2 color={cores['acao-texto']} size={tam(18)} strokeWidth={2} />
              <Text style={[s.compartilharTexto, { color: cores['acao-texto'] }]}>Compartilhar esta tela</Text>
            </Pressable>
          )}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar o resumo" hitSlop={8} onPress={fechar} style={[s.x, { top: ins.top + ESPACO_SEDA[7] }]}>
          <X color={cores.texto} size={tam(22)} strokeWidth={2} />
        </Pressable>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  cartao: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  cartaoTitulo: { fontSize: tam(17), fontFamily: FONTE.media },
  cartaoSub: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular, marginTop: tam(2) },
  fechar: { minWidth: ESPACO_SEDA.toque, minHeight: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  tudo: { flex: 1, paddingHorizontal: ESPACO_SEDA[4] },
  quadro: { flex: 1, borderRadius: tam(24), overflow: 'hidden', padding: ESPACO_SEDA[6] },
  barras: { flexDirection: 'row', gap: tam(6) },
  barrinha: { flex: 1, height: tam(3), borderRadius: tam(2) },
  topo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: ESPACO_SEDA[5], paddingRight: ESPACO_SEDA.toque },
  marca: { fontSize: tam(20), fontFamily: FONTE.media },
  periodo: { fontSize: tam(13), letterSpacing: 2, fontFamily: FONTE.regular },
  corpo: { flex: 1, marginTop: ESPACO_SEDA[6], gap: ESPACO_SEDA[3] },
  cabeca: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], marginBottom: ESPACO_SEDA[2] },
  cabecaTexto: { fontSize: tam(16), fontFamily: FONTE.regular },
  fala: { flex: 1, fontSize: tam(17), lineHeight: tam(24), fontFamily: FONTE.regular },
  numero: { fontSize: tam(56), lineHeight: tam(62), fontFamily: FONTE.media, letterSpacing: -1 },
  frase: { fontSize: tam(22), lineHeight: tam(30), fontFamily: FONTE.regular },
  titulo: { fontSize: tam(26), lineHeight: tam(34), fontFamily: FONTE.regular },
  linha: { fontSize: tam(18), lineHeight: tam(26), fontFamily: FONTE.regular, marginTop: tam(2) },
  nota: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular },
  pessoa: { paddingVertical: ESPACO_SEDA[1] },
  pessoaLinha: { flexDirection: 'row', justifyContent: 'space-between', gap: ESPACO_SEDA[3] },
  pessoaNome: { fontSize: tam(16), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  trilho: { height: tam(8), borderRadius: tam(4), marginTop: ESPACO_SEDA[1], overflow: 'hidden' },
  preenche: { height: '100%', borderRadius: tam(4) },
  rotuloIdeia: { fontSize: tam(13), letterSpacing: 2, fontFamily: FONTE.regular },
  ideia: { fontSize: tam(24), lineHeight: tam(32), fontFamily: FONTE.regular, textAlign: 'center' },
  rodape: { flexDirection: 'row', justifyContent: 'space-between', gap: ESPACO_SEDA[3] },
  rodapeTexto: { fontSize: tam(13), fontFamily: FONTE.regular },
  toque: { position: 'absolute', top: tam(90), bottom: tam(60), width: '35%' },
  acoes: { marginTop: ESPACO_SEDA[4], gap: ESPACO_SEDA[3], minHeight: tam(52), justifyContent: 'center' },
  compartilhar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: ESPACO_SEDA[2], minHeight: tam(52), borderRadius: tam(26) },
  compartilharTexto: { fontSize: tam(17), fontFamily: FONTE.media },
  barrasDia: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: ESPACO_SEDA[2], gap: tam(6) },
  colBarra: { flex: 1, alignItems: 'center', gap: tam(4) },
  barraDia: { width: '70%', borderRadius: tam(4) },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO_SEDA[3] },
  ladrilho: { flexBasis: '47%', flexGrow: 1, borderWidth: 1, borderRadius: tam(16), padding: ESPACO_SEDA[3], gap: tam(2) },
  ladrilhoValor: { fontSize: tam(26), lineHeight: tam(32), fontFamily: FONTE.media },
  lista: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], minHeight: tam(32) },
  desfazer: { minHeight: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  x: { position: 'absolute', right: ESPACO_SEDA[6], minWidth: ESPACO_SEDA.toque, minHeight: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
});
