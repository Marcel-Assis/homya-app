/* Homya Plus: a página principal do Plus (Gus 10/12/2026, DEC-M-064), redesenhada para vender pelo que se perde e se ganha (Marcel,
   31/12/2026, DEC-M-265). Todo convite do app leva a ela: a janela dos planos (para quem bate numa trava) e a página Ajustes › Homya Plus.
   Na ordem: as cenas (CenasDoPlus: cartazes como os prints das lojas, cada um com uma dor da casa e a função do Plus que resolve), os números
   de verdade da casa (NumerosDaCasa), os dois preços, e, recolhidos, a comparação item por item e as perguntas. Quem chega por
   uma trava vê antes o que tocou. Embaixo, fixo, um botão só. Nada de prazo inventado, contagem regressiva nem culpa: só o que é verdade.
   Textos sem termos técnicos: nada de "pedidos" nem de cotas.
   Assinar compra pela loja (src/dados/loja.ts): o preço vem da loja, e embaixo ficam a frase da renovação, Restaurar compras e Gerenciar
   assinatura, como a Apple e a Play pedem; Termos e Privacidade ficam sempre. Sem a loja (site, Expo Go), assinar só anota o interesse.
   O presente (abrir_presente) está desligado (PRESENTE_LIGADO); ligado, a faixa volta a oferecê-lo. */
import { useEffect, useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { Check, ChevronDown, ChevronRight } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAviso } from '@/components/ui';
import { Cena, CenaAntesDepois, CenaDoAlto, ORDEM_DAS_CENAS, type ChaveDaCena } from '@/components/eu/CenasDoPlus';
import { NumerosDaCasa } from '@/components/eu/NumerosDaCasa';
import { abrirBemVindoPlus, type OrigemDoPlus } from '@/dados/bemVindoPlus';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { BotaoSeda, CartaoVidro, Pilula } from '@/components/ui/Seda';
import { DivisorSeda, LinhaRecolhida } from '@/components/ui/SedaLista';
import { abrirPrivacidade, abrirTermos } from '@/components/eu/Conta';
import { pedirPresente } from '@/dados/boasvindas';
import { useDados } from '@/dados/dados';
import { lojaComprar, lojaDisponivel, lojaGerenciar, lojaPacotes, lojaRestaurar, type Pacote } from '@/dados/loja';
import { nivelDaLoja, pacoteDe, precoDaLoja, precoDeEntrada, temTeste, type Periodo } from '@/dados/regras/loja';
import { mensagemDaCasa } from '@/dados/regras/presentePlus';
import { economiaEmReais } from '@/dados/regras/resultadoPlus';
import { usePerfil } from '@/dados/perfil';
import { medir } from '@/dados/uso';
import { portaDoPlus } from '@/dados/uso-regras';
import {
  aPartirDe,
  FRASE_ASSINAR_NO_APP,
  PLAN_FAQ,
  PLAN_MONEY,
  PLAN_NAME,
  PRESENTE_DIAS,
  PRESENTE_LIGADO,
  presenteLivre,
  soNoPresente,
  TABELA_PLANOS,
  TIPOS_A_VENDA,
  type TipoPlus,
} from '@/dados/regras/planos';
import { brl } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const traco = (t: number) => (2 * 24) / t;

/* a janela, para quem bate numa trava (Ver com o Plus) e volta para onde estava; a faixa do presente fica fixa embaixo */
/* tocou e previa (pente fino comercial, Gus 13/12/2026, DEC-M-163, print plus-vieses/v1 1): o nome do que a pessoa tocou e a prévia de
   verdade dele (os dados dela), que abrem a página no alto. Sem prévia, a cena da porta sobe (CENA_DA_PORTA) */
export function JanelaPlanos({ aberta, motivo, aoFechar, tocou, previa }: { aberta: boolean; motivo?: string; aoFechar: () => void; tocou?: string; previa?: ReactNode }) {
  const p = usePlanos({ ativo: aberta, motivo, aoFim: aoFechar, tocou, previa });
  return (
    <JanelaSeda aberta={aberta} titulo="Homya Plus" aoFechar={aoFechar} fixo={p.barra}>
      {p.conteudo}
    </JanelaSeda>
  );
}

/* um link de texto da Seda (Restaurar compras, Termos): texto suave, 44 px de toque */
function LinkSeda({ titulo, onPress, enviando, disabled }: { titulo: string; onPress: () => void; enviando?: boolean; disabled?: boolean }) {
  const { cores } = useSeda();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || enviando), busy: !!enviando }}
      disabled={disabled || enviando}
      onPress={onPress}
      style={({ pressed }) => [s.link, (pressed || enviando) && { opacity: 0.6 }]}>
      <Text style={[s.linkTexto, { color: cores['texto-suave'] }]}>{enviando ? `${titulo}…` : titulo}</Text>
    </Pressable>
  );
}

/* uma célula da tabela: ✓ (verde no Plus), um traço para o que não tem, ou a palavra curta */
function Celula({ v, plus }: { v: string; plus: boolean }) {
  const { cores } = useSeda();
  const cor = plus ? cores.ok : cores['texto-suave'];
  if (v === '✓') return <Check color={cor} size={tam(18)} strokeWidth={traco(tam(18))} />;
  return <Text style={[s.td, s.centro, { color: v ? cor : cores['texto-suave'] }]}>{v || '–'}</Text>;
}

function Avatar({ nome, n }: { nome: string; n: 1 | 2 }) {
  const { cores } = useSeda();
  return (
    <View style={[s.avatar, { backgroundColor: cores[n === 1 ? 'morador-1' : 'morador-2'] }]}>
      <Text style={[s.avatarLetra, { color: cores[n === 1 ? 'morador-1-texto' : 'morador-2-texto'] }]}>{nome.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

/* a comparação item por item (TABELA_PLANOS) */
function Tabela() {
  const { cores } = useSeda();
  return (
    <View style={s.tabela}>
      <View style={s.linhaTabela}>
        <Text style={[s.td, s.tdNome]} />
        <Text style={[s.th, s.tdCol, { color: cores['texto-suave'] }]}>Grátis</Text>
        <Text style={[s.th, s.tdCol, { color: cores.texto }]}>Plus</Text>
      </View>
      {TABELA_PLANOS.map(([oque, g, pl]) => (
        <View
          key={oque}
          style={[s.linhaTabela, { borderTopColor: cores.linha }]}
          accessible
          accessibilityLabel={`${oque}: no Grátis, ${g === '✓' ? 'tem' : g || 'não tem'}; no Plus, ${pl === '✓' ? 'tem' : pl}`}>
          <Text style={[s.td, s.tdNome, { color: cores.texto }]}>{oque}</Text>
          <View style={s.tdCol}>
            <Celula v={g} plus={false} />
          </View>
          <View style={s.tdCol}>
            <Celula v={pl} plus />
          </View>
        </View>
      ))}
    </View>
  );
}

/* ---------- a página ---------- */

/* o conteúdo (na janela e na página Ajustes › Homya Plus, app/(abas)/eu/plus.tsx) e a faixa fixa do presente, que cada uma põe
   embaixo do seu jeito; aoFim sai depois de assinar ou de abrir o presente */
/* a cena que sobe para o alto pela porta de entrada (portaDoPlus, a mesma da medição do painel) */
const CENA_DA_PORTA: Record<string, ChaveDaCena> = {
  'cartao-dinheiro': 'dinheiro',
  'cartao-casa': 'quem',
  'cartao-compras': 'precos',
  hist: 'dinheiro',
  rotinas: 'repete',
  contas: 'repete',
};
/* o endereço da página do Plus na mensagem de "Combinar com a casa" (abre o app ou o site, com o mesmo login) */
const LINK_DO_PLUS = 'https://homya.app/eu/plus';

export function usePlanos({
  ativo = true,
  motivo,
  aoFim,
  tocou,
  previa,
}: {
  ativo?: boolean;
  motivo?: string;
  aoFim: () => void;
  tocou?: string;
  previa?: ReactNode;
}): { conteudo: ReactNode; barra: ReactNode } {
  const { plano } = usePerfil();
  const aviso = useAviso();
  const { cores } = useSeda();
  /* o Anual já escolhido: o valor por mês dele faz do Mensal a âncora (estratégia do Plus, Gus 05/12/2026) */
  const [per, setPer] = useState<Periodo>('ano');
  const [faq, setFaq] = useState<number | null>(null);
  /* o que fica recolhido no fim: a comparação e as perguntas */
  const [aberta, setAberta] = useState<'comparar' | 'perguntas' | null>(null);
  /* "Combinar com a casa" (DEC-M-165, print 2): abre por cima a mensagem que vai para quem mora junto */
  const [combinar, setCombinar] = useState(false);
  const { recarregar, dados, eu } = useDados();
  /* o plano já escolhido: o Casa para quem mora com alguém, o Só Eu para quem mora sozinho (prints v1, ok do Gus 06/12/2026) */
  const [tipo] = useState<TipoPlus>(dados.membros.length > 1 || !TIPOS_A_VENDA.includes('eu') ? 'plus' : 'eu');
  const loja = lojaDisponivel();
  const [pacotes, setPacotes] = useState<Pacote[] | null>(null);
  const [enviando, setEnviando] = useState<string | null>(null);
  /* o banco disse que o presente já foi usado: a faixa passa a assinar */
  const [semPresente, setSemPresente] = useState(false);
  useEffect(() => {
    if (ativo && loja && !pacotes) lojaPacotes().then(setPacotes);
  }, [ativo, loja, pacotes]);
  /* para o painel (Marketing › Homya Plus): abriu, e por qual porta */
  useEffect(() => {
    if (ativo) medir('planos', { k: portaDoPlus(motivo) });
  }, [ativo]); // eslint-disable-line react-hooks/exhaustive-deps
  /* a loja confirmou: a janela fecha e a tela "Pronto, a casa é Plus!" espera o plano chegar do servidor (BemVindoPlus.tsx, Gus 12/12/2026) */
  const pronto = (o: OrigemDoPlus) => {
    recarregar(['perfil']);
    aoFim();
    abrirBemVindoPlus(o);
  };
  const assinar = async () => {
    medir('plan_want', { v: tipo === 'eu' ? 'eu' : 'plus', per });
    const p = pacoteDe(pacotes, per, tipo);
    if (!loja || !p) {
      aoFim();
      aviso(loja ? 'A assinatura ainda não abriu na loja. Tente de novo mais tarde.' : Platform.OS === 'web' ? FRASE_ASSINAR_NO_APP : `Anotamos que você quer o ${PLAN_NAME.plus}. Avisamos quando a assinatura abrir no app.`);
      return;
    }
    setEnviando('plus');
    const r = await lojaComprar(p);
    setEnviando(null);
    /* a compra passou na loja: o servidor é quem liga o Plus (o webhook), então não depende do nome do direito no RevenueCat */
    if (r.ok) pronto('loja');
    else if (r.erro) aviso(r.erro);
  };
  const presente = async () => {
    medir('plan_want', { v: 'presente' });
    setEnviando('presente');
    const r = await pedirPresente();
    setEnviando(null);
    if ('ate' in r) pronto('presente'); else if (r.motivo === 'sem_rede') aviso('Não deu para abrir o presente agora. Confira a internet e tente de novo.');
    else if (r.motivo === 'ja_tem_plus') pronto('presente');
    else {
      setSemPresente(true);
      aviso('O presente desta casa já foi usado. Dá para assinar aqui embaixo.');
    }
  };
  const restaurar = async () => {
    setEnviando('restaurar');
    const r = await lojaRestaurar();
    setEnviando(null);
    if (!r.ok) return aviso(r.erro || 'Não deu para falar com a loja. Confira a internet e tente de novo em instantes.');
    nivelDaLoja(r.ativos, r.assinaturas) === 'free' ? aviso('Não achamos assinatura nesta conta da loja.') : pronto('restaurar');
  };
  const moradores = dados.membros.length;
  const nomes = dados.membros.map(m => m.display_name.trim().split(/\s+/)[0]).filter(Boolean);
  const atual = plano === 'plus',
    noPresente = atual && soNoPresente(eu ?? '', dados.perfil.planos),
    p = pacoteDe(pacotes, per, tipo),
    /* o produto da loja com dias grátis próprios (a loja decide): só muda a frase da renovação */
    testeDaLoja = !!loja && !!p && temTeste(p),
    livre = !semPresente && presenteLivre(dados.perfil.planos);
  /* a porta: com a prévia de verdade, ela abre a página; sem ela, a cena da porta sobe */
  const cenaDaPorta = previa ? null : (CENA_DA_PORTA[portaDoPlus(motivo)] ?? (/limite de cada gasto/i.test(motivo ?? '') ? 'dinheiro' : null));
  const outros = dados.membros.filter(m => m.user_id !== eu).map(m => m.display_name.trim().split(/\s+/)[0]).filter(Boolean);
  const porPessoa = brl(PLAN_MONEY.plus.ano / 12 / Math.max(2, moradores));
  const mensagem = mensagemDaCasa({ para: outros, porPessoaMes: porPessoa, presenteLivre: livre, dias: PRESENTE_DIAS, link: LINK_DO_PLUS });
  const mandar = async (zap: boolean) => {
    medir('plan_want', { v: zap ? 'combinar-zap' : 'combinar' });
    const url = `whatsapp://send?text=${encodeURIComponent(mensagem)}`;
    if (zap && Platform.OS !== 'web' && (await Linking.canOpenURL(url).catch(() => false))) return void Linking.openURL(url);
    if (zap && Platform.OS === 'web') return void Linking.openURL(`https://wa.me/?text=${encodeURIComponent(mensagem)}`);
    Share.share({ message: mensagem }).catch(() => {});
  };

  const janelaDaCasa = (
    <JanelaSeda
      aberta={combinar}
      titulo="Combinar com a casa"
      aoFechar={() => setCombinar(false)}
      fixo={
        <View style={s.barra}>
          <BotaoSeda titulo="Mandar no WhatsApp" onPress={() => void mandar(true)} />
          <BotaoSeda titulo="Outro jeito de mandar" contorno onPress={() => void mandar(false)} />
        </View>
      }>
        <View style={s.combinar}>
          <View style={s.alto}>
            <Text style={[s.sub, { color: cores['texto-suave'] }]}>
              {`O Plus vale para todo mundo que mora com você. Mande ${outros.length === 1 ? `para ${outros[0]}` : 'para a casa'} e dividam:`}
            </Text>
          </View>
          <CartaoVidro>
            <Text style={[s.frase, { color: cores.texto }]}>{mensagem}</Text>
          </CartaoVidro>
          <CartaoVidro>
            {(
              [
                ['Plus no anual', brl(PLAN_MONEY.plus.ano)],
                [`Dividido por ${Math.max(2, moradores)}`, `${brl(PLAN_MONEY.plus.ano / Math.max(2, moradores))} cada`],
                ['Por mês, para cada um', porPessoa],
              ] as const
            ).map(([k, v], i) => (
              <View key={k}>
                {i ? <DivisorSeda /> : null}
                <View style={[s.linhaValor, s.linhaPreco]}>
                  <Text style={[s.item, { color: cores.texto }]}>{k}</Text>
                  <Text style={[s.item, { color: i === 2 ? cores.ok : cores.texto, fontFamily: FONTE.semi }]}>{v}</Text>
                </View>
              </View>
            ))}
          </CartaoVidro>
          <Text style={[s.nota, { color: cores['texto-suave'] }]}>Quem assina paga pela loja; a divisão é combinada entre vocês. O Homya não cobra de ninguém além de quem assinou.</Text>
        </View>
    </JanelaSeda>
  );

  const conteudo = (
    <View style={s.tudo}>
      {/* o que a pessoa tocou, com a prévia de verdade (os dados dela), antes de tudo (DEC-M-163) */}
      {previa && tocou ? (
        <View style={s.alto}>
          <Text style={[s.rotuloTocou, { color: cores.marca }]}>VOCÊ TOCOU EM</Text>
          <Text style={[s.secao, { color: cores.texto }]}>{tocou}</Text>
          <Text style={[s.sub, { color: cores['texto-suave'] }]}>Já está calculado com os seus dados:</Text>
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
            <CartaoVidro>
              <View style={s.previa}>{previa}</View>
            </CartaoVidro>
          </View>
        </View>
      ) : null}
      {/* o motivo de quem chegou por uma trava (o limite, a análise), antes de tudo; com a prévia, o que a pessoa tocou já diz */}
      {motivo && !(previa && tocou) ? <Text style={[s.motivo, { color: cores.texto, borderLeftColor: cores.marca }]}>{motivo}</Text> : null}
      <View style={s.cenas}>
        {/* quem bateu numa trava vê primeiro a cena do que tocou */}
        {cenaDaPorta ? <Cena qual={cenaDaPorta} /> : null}
        <CenaDoAlto texto={atual ? `Você está no ${PLAN_NAME.plus}. Tudo isto já é da sua casa.` : `O Plus lembra, divide e faz as contas ${moradores > 1 ? 'por vocês' : 'por você'}.`} />
        <CenaAntesDepois />
        {ORDEM_DAS_CENAS.filter(c => c !== cenaDaPorta).map(c => (
          <Cena key={c} qual={c} />
        ))}
        <Text style={[s.exemplos, { color: cores['texto-suave'] }]}>As cenas mostram uma casa de exemplo.</Text>
      </View>

      {atual ? null : <NumerosDaCasa />}

      <View style={s.precos}>
        <View style={s.alto}>
          <Text style={[s.secao, { color: cores.texto }]} accessibilityRole="header">
            Um plano. A casa toda.
          </Text>
          <Text style={[s.sub, { color: cores['texto-suave'] }]}>Uma pessoa assina e todos da casa ganham, até 6 moradores.</Text>
        </View>
        {/* os dois períodos à vista, um embaixo do outro; o valor cobrado é sempre o maior número (regra das lojas) */}
        <View style={s.planos} accessibilityRole="radiogroup" accessibilityLabel="Período">
          {(['ano', 'mes'] as const).map(x => {
            const v = PLAN_MONEY[tipo][x],
              sel = per === x,
              pac = pacoteDe(pacotes, x, tipo),
              preco = precoDaLoja(pac, brl(v)),
              /* as contas em reais só valem quando a loja cobra o preço de tabela (outra moeda ou preço novo: não aparecem) */
              deTabela = preco.replace(/\s/g, '') === brl(v).replace(/\s/g, ''),
              entrada = x === 'ano' ? precoDeEntrada(pac) : null,
              detalhe = x === 'mes' ? 'Mude ou cancele no mês que quiser.' : deTabela ? `Dá ${brl(aPartirDe())} por mês.` : 'Pago uma vez por ano.';
            return (
              <Pressable
                key={x}
                accessibilityRole="radio"
                accessibilityState={{ checked: sel }}
                accessibilityLabel={`${x === 'ano' ? 'Anual' : 'Mensal'}, ${preco} por ${x === 'ano' ? 'ano' : 'mês'}. ${detalhe}`}
                onPress={() => setPer(x)}
                style={({ pressed }) => [s.plano, { borderColor: sel ? cores.texto : cores.borda, backgroundColor: sel ? cores.superficie : 'transparent' }, pressed && { opacity: 0.7 }]}>
                <View style={[s.bolinha, { borderColor: sel ? cores.acao : cores['texto-suave'], backgroundColor: sel ? cores.acao : 'transparent' }]}>
                  {sel ? <Check color={cores['acao-texto']} size={tam(14)} strokeWidth={traco(tam(14))} /> : null}
                </View>
                <View style={s.flex}>
                  <View style={s.planoTopo}>
                    <Text style={[s.nome, { color: cores.texto }]}>{x === 'ano' ? 'Anual' : 'Mensal'}</Text>
                    {x === 'ano' && deTabela ? <Pilula tom="ok">{`Economize ${brl(economiaEmReais())}`}</Pilula> : null}
                  </View>
                  <Text style={[s.preco, { color: cores.texto }]}>
                    {preco}
                    <Text style={[s.per, { color: cores['texto-suave'] }]}>{x === 'ano' ? ' por ano' : ' por mês'}</Text>
                  </Text>
                  <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{detalhe}</Text>
                  {entrada ? <Text style={[s.detalhe, { color: cores.ok }]}>{`1º ano por ${entrada} para quem assina pela primeira vez.`}</Text> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
        {atual ? (
          <View style={s.ja}>
            <Pilula tom="ok">{noPresente ? 'Você está no presente de 14 dias' : 'Você já tem o Plus'}</Pilula>
          </View>
        ) : null}
        {/* "Combinar com a casa" (DEC-M-165): o Plus vale para todos, então quem mora junto pode dividir */}
        {moradores > 1 && !atual ? (
          <Pressable accessibilityRole="button" onPress={() => setCombinar(true)} style={({ pressed }) => [s.dividir, pressed && { opacity: 0.6 }]}>
            <View style={s.rostos}>
              {nomes.slice(0, 4).map((n, i) => (
                <View key={`${n}${i}`} style={[i ? s.rostoSobre : null, s.rosto, { borderColor: cores.fundo }]}>
                  <Avatar nome={n} n={i % 2 ? 2 : 1} />
                </View>
              ))}
            </View>
            <View style={s.flex}>
              <Text style={[s.item, { color: cores.texto, fontFamily: FONTE.media }]}>Combinar com a casa</Text>
              <Text style={[s.itemNota, { color: cores['texto-suave'] }]}>{`Dividindo o anual por ${moradores}, dá ${porPessoa} por mês para cada um.`}</Text>
            </View>
            <ChevronRight color={cores['texto-suave']} size={tam(18)} strokeWidth={traco(tam(18))} />
          </Pressable>
        ) : null}
      </View>

      {/* o que tira o medo de assinar, só o que é verdade */}
      {atual ? null : (
        <View style={s.garantias}>
          {['Cancele quando quiser, na própria loja.', 'Voltou ao Grátis? Nada do que vocês anotaram é apagado.', 'Vale no Android, no iPhone e no site, com o mesmo login.'].map(g => (
            <View key={g} style={s.garantia}>
              <Check color={cores.ok} size={tam(18)} strokeWidth={traco(tam(18))} />
              <Text style={[s.itemGarantia, { color: cores.texto }]}>{g}</Text>
            </View>
          ))}
        </View>
      )}

      {/* o detalhe para quem quer conferir antes, recolhido (cada coisa num lugar só, DEC-M-255) */}
      <View>
        <DivisorSeda />
        <LinhaRecolhida titulo="Comparar Grátis e Plus" aberta={aberta === 'comparar'} aoTocar={() => setAberta(aberta === 'comparar' ? null : 'comparar')} />
        {aberta === 'comparar' ? <Tabela /> : null}
        <DivisorSeda />
        <LinhaRecolhida titulo="Perguntas" aberta={aberta === 'perguntas'} aoTocar={() => setAberta(aberta === 'perguntas' ? null : 'perguntas')} />
        {aberta === 'perguntas'
          ? PLAN_FAQ.map(([q, r], i) => (
              <Pressable
                key={q}
                accessibilityRole="button"
                accessibilityState={{ expanded: faq === i }}
                onPress={() => setFaq(faq === i ? null : i)}
                style={({ pressed }) => [s.pergunta, pressed && { opacity: 0.6 }]}>
                <View style={s.perguntaLinha}>
                  <Text style={[s.perguntaTexto, { color: cores.texto }]}>{q}</Text>
                  <View style={{ transform: [{ rotate: faq === i ? '180deg' : '0deg' }] }}>
                    <ChevronDown color={cores['texto-suave']} size={tam(18)} strokeWidth={traco(tam(18))} />
                  </View>
                </View>
                {faq === i ? <Text style={[s.resposta, { color: cores['texto-suave'] }]}>{r}</Text> : null}
              </Pressable>
            ))
          : null}
        <DivisorSeda />
      </View>

      {janelaDaCasa}
      <View style={s.rodape}>
        {loja ? (
          <>
            <Text style={[s.renova, { color: cores['texto-suave'] }]}>
              {`${PRESENTE_LIGADO ? `O presente de ${PRESENTE_DIAS} dias não pede cartão e não vira assinatura. ` : ''}A assinatura renova sozinha ao fim de cada período, pelo preço da loja, e é cobrada na sua conta da ${Platform.OS === 'ios' ? 'Apple' : 'Google Play'}${testeDaLoja ? ' depois do período grátis da loja' : ''}. Cancele na loja até 24 horas antes da renovação.`}
            </Text>
            <View style={s.links}>
              <LinkSeda titulo="Restaurar compras" enviando={enviando === 'restaurar'} disabled={!!enviando} onPress={restaurar} />
              {plano !== 'free' ? <LinkSeda titulo="Gerenciar assinatura" onPress={lojaGerenciar} /> : null}
            </View>
          </>
        ) : Platform.OS === 'web' ? (
          /* no site não se compra: a assinatura é feita no celular e vale aqui pelo login (P0 da avaliação, 12/12/2026) */
          <Text style={[s.renova, { color: cores['texto-suave'] }]}>{FRASE_ASSINAR_NO_APP}</Text>
        ) : null}
        <View style={s.links}>
          <LinkSeda titulo="Termos" onPress={abrirTermos} />
          <LinkSeda titulo="Privacidade" onPress={abrirPrivacidade} />
        </View>
      </View>
    </View>
  );

  /* a faixa fixa: o presente enquanto a casa não usou; depois, assinar pela loja. Quem já tem o Plus não vê faixa, menos quem está
     no presente: esse já pode assinar (Gus 12/12/2026) */
  const barra = atual && !noPresente ? null : (
    <View style={s.barra}>
      <BotaoSeda
        titulo={livre ? `Começar ${PRESENTE_DIAS} dias de presente` : `Assinar o ${PLAN_NAME.plus}`}
        enviando={enviando === (livre ? 'presente' : 'plus')}
        disabled={!!enviando}
        onPress={livre ? presente : assinar}
      />
      <Text style={[s.barraNota, { color: cores['texto-suave'] }]}>
        {livre
          ? `Sem cartão · depois, a partir de ${brl(aPartirDe())} por mês`
          : `${precoDaLoja(p, brl(PLAN_MONEY[tipo][per]))} por ${per === 'ano' ? 'ano' : 'mês'} · ${noPresente ? 'começa já, no lugar do presente' : 'cancele quando quiser'}`}
      </Text>
    </View>
  );
  return { conteudo, barra };
}

/* a faixa fixa embaixo da página (fora da janela): por cima do fundo, com o espaço do fim do celular */
export function FaixaFixa({ children }: { children: ReactNode }) {
  const { cores } = useSeda();
  const insets = useSafeAreaInsets();
  if (!children) return null;
  return <View style={[s.faixaFixa, { backgroundColor: cores.fundo, borderTopColor: cores.borda, paddingBottom: insets.bottom + ESPACO_SEDA[2] }]}>{children}</View>;
}

const s = StyleSheet.create({
  tudo: { gap: tam(44), paddingBottom: ESPACO_SEDA[4] },
  cenas: { gap: ESPACO_SEDA[4] },
  exemplos: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular, textAlign: 'center' },
  secao: { fontSize: tam(24), lineHeight: tam(30), letterSpacing: -tam(0.5), fontFamily: FONTE.semi },
  previa: { maxHeight: tam(360), overflow: 'hidden' },
  rotuloTocou: { fontSize: tam(12), letterSpacing: tam(1.4), fontFamily: FONTE.semi },
  alto: { gap: ESPACO_SEDA[3], paddingTop: ESPACO_SEDA[2] },
  combinar: { gap: ESPACO_SEDA[5] },
  motivo: { fontSize: tam(17), lineHeight: tam(24), fontFamily: FONTE.media, borderLeftWidth: 3, paddingLeft: ESPACO_SEDA[3], marginBottom: -ESPACO_SEDA[4] },
  sub: { fontSize: tam(18), lineHeight: tam(25), fontFamily: FONTE.regular },
  frase: { fontSize: tam(16), lineHeight: tam(23), fontFamily: FONTE.regular },
  item: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular },
  itemNota: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular },
  nota: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
  linhaValor: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[3] },
  linhaPreco: { paddingVertical: ESPACO_SEDA[3] },
  avatar: { width: tam(32), height: tam(32), borderRadius: tam(16), alignItems: 'center', justifyContent: 'center' },
  avatarLetra: { fontSize: tam(13), fontFamily: FONTE.semi },
  flex: { flex: 1 },
  precos: { gap: ESPACO_SEDA[4] },
  planos: { gap: ESPACO_SEDA[3] },
  plano: { flexDirection: 'row', gap: ESPACO_SEDA[3], borderRadius: tam(20), borderWidth: 2, padding: ESPACO_SEDA[4] },
  planoTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[2], minHeight: tam(26) },
  bolinha: { width: tam(26), height: tam(26), borderRadius: tam(13), borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  nome: { fontSize: tam(18), fontFamily: FONTE.semi },
  preco: { fontSize: tam(30), lineHeight: tam(38), letterSpacing: -tam(0.8), fontFamily: FONTE.semi, fontVariant: ['tabular-nums'] },
  per: { fontSize: tam(16), letterSpacing: 0, fontFamily: FONTE.regular },
  detalhe: { fontSize: tam(15), lineHeight: tam(20), fontFamily: FONTE.regular },
  dividir: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque },
  rostos: { flexDirection: 'row' },
  rosto: { borderWidth: 2, borderRadius: tam(20) },
  rostoSobre: { marginLeft: -tam(12) },
  garantias: { gap: ESPACO_SEDA[3], marginTop: -ESPACO_SEDA[3] },
  garantia: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  itemGarantia: { flex: 1, fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular },
  tabela: { paddingBottom: ESPACO_SEDA[3] },
  linhaTabela: { flexDirection: 'row', alignItems: 'center', paddingVertical: tam(11), borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'transparent' },
  th: { fontSize: tam(14), fontFamily: FONTE.media, textAlign: 'center' },
  td: { fontSize: tam(15), lineHeight: tam(20), fontFamily: FONTE.regular },
  centro: { textAlign: 'center' },
  tdNome: { flex: 1, paddingRight: ESPACO_SEDA[2] },
  tdCol: { width: tam(78), alignItems: 'center' },
  ja: { alignItems: 'center' },
  rodape: { alignItems: 'center', gap: ESPACO_SEDA[1] },
  renova: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, textAlign: 'center' },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: ESPACO_SEDA[5] },
  link: { minHeight: ESPACO_SEDA.toque, minWidth: ESPACO_SEDA.toque, justifyContent: 'center', alignItems: 'center' },
  linkTexto: { fontSize: tam(14), fontFamily: FONTE.media },
  pergunta: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center', paddingVertical: tam(6) },
  perguntaLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  perguntaTexto: { flex: 1, fontSize: tam(16), fontFamily: FONTE.media },
  resposta: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
  barra: { gap: ESPACO_SEDA[2] },
  barraNota: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, textAlign: 'center' },
  faixaFixa: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: ESPACO_SEDA[6], paddingTop: ESPACO_SEDA[3], borderTopWidth: StyleSheet.hairlineWidth },
});
