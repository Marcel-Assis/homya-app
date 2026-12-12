/* Homya Plus: a página principal do Plus (Gus 10/12/2026, DEC-M-064; estrategia-experiencia.md, seções 6.3 e 6.4; prints
   project-files/estrategia/segunda-analise/plus-comparacao-1..4 e plus-botao-flutuante). Todo convite do app leva a ela: a janela dos
   planos (para quem bate numa trava) e a página Seu perfil › Homya Plus. Abre com o resultado ("A casa da Bia e do Rafa no automático"),
   mostra um exemplo para cada recurso do Plus (nunca mais de um), a tabela Grátis ou Plus, as perguntas e os preços. Embaixo, fixa desde
   o topo, a faixa "Começar 14 dias de presente · Sem cartão": no fim da rolagem ela fica logo abaixo dos preços, sem um segundo botão.
   Textos sem termos técnicos: nada de "pedidos" nem de cotas. O exemplo dos hábitos usa o desenho da análise nova (DEC-M-063).
   O presente (abrir_presente) vale uma vez por pessoa e por casa; quem já usou vê "Assinar o Plus Casa", que compra pela loja
   (src/dados/loja.ts): o preço vem da loja, e embaixo ficam a frase da renovação, Restaurar compras e Gerenciar assinatura, como a Apple
   e a Play pedem; Termos e Privacidade ficam sempre. Sem a loja (site, Expo Go), assinar só anota o interesse.
   Vender o Plus com a Finanças (Gus 12/12/2026 11:42, print v4-pagina-do-plus): a página começa pelo dinheiro, com os números da pessoa
   (o mês livre das dívidas, os juros que deixa de pagar e o Seu plano; components/dinheiro/ResumoDoPlus, entregue pelo layout das abas)
   e o que ela perde no Grátis; o resto do Plus vem depois, em "E a casa no automático". Sem números, um exemplo marcado como exemplo. */
import { useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Mya } from '@/components/ui/mya';
import { Check, ChevronDown, CreditCard, ReceiptText, RotateCcw, ShoppingBasket, Wallet, type LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAviso } from '@/components/ui';
import { BlocoDoDinheiro } from '@/components/eu/blocoDoDinheiro';
import { abrirBemVindoPlus, type OrigemDoPlus } from '@/dados/bemVindoPlus';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { BotaoSeda, CartaoVidro, Pilula } from '@/components/ui/Seda';
import { AbasSeda, BarraSeda, DivisorSeda, SecaoSeda } from '@/components/ui/SedaLista';
import { abrirPrivacidade, abrirTermos } from '@/components/eu/Conta';
import { pedirPresente } from '@/dados/boasvindas';
import { useDados } from '@/dados/dados';
import { lojaComprar, lojaDisponivel, lojaGerenciar, lojaPacotes, lojaRestaurar, type Pacote } from '@/dados/loja';
import { nivelDaLoja, pacoteDe, precoDaLoja, temTeste, type Periodo } from '@/dados/regras/loja';
import { usePerfil } from '@/dados/perfil';
import { medir } from '@/dados/uso';
import { portaDoPlus } from '@/dados/uso-regras';
import {
  aPartirDe,
  FRASE_ASSINAR_NO_APP,
  mesesGratisNoAnual,
  NOME_DO_TIPO,
  PLAN_FAQ,
  PLAN_MONEY,
  PLAN_NAME,
  PRESENTE_DIAS,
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
export function JanelaPlanos({ aberta, motivo, aoFechar }: { aberta: boolean; motivo?: string; aoFechar: () => void }) {
  const p = usePlanos({ ativo: aberta, motivo, aoFim: aoFechar });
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

/* ---------- os exemplos: um por recurso do Plus, com os nomes da casa quando há dois ---------- */

function Exemplo({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  const { cores } = useSeda();
  return (
    <View style={s.exemplo}>
      <View style={s.exemploTextos}>
        <Text style={[s.exemploTitulo, { color: cores.texto }]} accessibilityRole="header">
          {titulo}
        </Text>
        <Text style={[s.exemploTexto, { color: cores['texto-suave'] }]}>{texto}</Text>
      </View>
      {/* o exemplo é ilustração: o leitor de tela lê o título e o texto, e o resumo do exemplo num rótulo só */}
      {children}
    </View>
  );
}

/* a marca da IA no exemplo: as estrelinhas de hoje. Quando a Mya entrar (MarcaIA, thread "Pôr a Mya no app"), ela vem para cá */
function MarcaDaIA({ rotulo }: { rotulo: string }) {
  const { cores } = useSeda();
  return (
    <View style={s.marca}>
      {/* a Mya é a cara da IA (DEC-M-069); aqui sempre acesa, porque mostra o que vem com o Plus */}
      <Mya tamanho={tam(34)} acesa parada />
      <Text style={[s.marcaTexto, { color: cores.marca }]}>{rotulo}</Text>
    </View>
  );
}

function Rotulo({ children }: { children: string }) {
  const { cores } = useSeda();
  return <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{children}</Text>;
}

function Avatar({ nome, n }: { nome: string; n: 1 | 2 }) {
  const { cores } = useSeda();
  return (
    <View style={[s.avatar, { backgroundColor: cores[n === 1 ? 'morador-1' : 'morador-2'] }]}>
      <Text style={[s.avatarLetra, { color: cores[n === 1 ? 'morador-1-texto' : 'morador-2-texto'] }]}>{nome.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

function LinhaComIcone({ icone: I, titulo, detalhe, parte }: { icone: LucideIcon; titulo: string; detalhe: string; parte?: number }) {
  const { cores } = useSeda();
  return (
    <View style={s.linhaIcone}>
      <View style={s.linhaIconeTopo}>
        <View style={[s.icone, { backgroundColor: cores['superficie-2'] }]}>
          <I color={cores.texto} size={tam(20)} strokeWidth={traco(tam(20))} />
        </View>
        <View style={s.flex}>
          <Text style={[s.item, { color: cores.texto }]}>{titulo}</Text>
          <Text style={[s.itemNota, { color: cores['texto-suave'] }]}>{detalhe}</Text>
        </View>
      </View>
      {parte != null ? <BarraSeda parte={parte} /> : null}
    </View>
  );
}

function Exemplos({ a, b }: { a: string; b: string }) {
  const { cores } = useSeda();
  const sugestao = `A louça atrasou 3 vezes este mês. Que tal revezar entre ${a} e ${b}?`;
  const faxina: [string, string, string][] = [
    ['Banheiro', a, '25 min'],
    ['Cozinha', b, '20 min'],
    ['Aspirar a casa', a, '15 min'],
    ['Trocar a roupa de cama', b, '10 min'],
  ];
  const precos: [string, string, string, 'alerta' | 'ok' | null][] = [
    ['Café 500 g', 'R$ 19,90 → R$ 21,50', '+8%', 'alerta'],
    ['Leite 1 L', 'R$ 5,49 → R$ 4,99', '−9%', 'ok'],
    ['Sabão em pó', 'R$ 32,90 → R$ 32,90', 'igual', null],
  ];
  return (
    <>
      <View style={s.alto}>
        <Text style={[s.secao, { color: cores.texto }]} accessibilityRole="header">
          E a casa no automático
        </Text>
      </View>
      <Exemplo titulo="Ele percebe e resolve num toque" texto="O Homya olha a casa todo dia e avisa o que dá para melhorar. Você toca e está feito.">
        <CartaoVidro>
          <View style={s.miolo} accessible accessibilityLabel={`Exemplo de sugestão: ${sugestao}`}>
            <MarcaDaIA rotulo="Ideia da Mya" />
            <Text style={[s.frase, { color: cores.texto }]}>{sugestao}</Text>
            <View style={s.botoes} pointerEvents="none">
              <View style={s.flex}>
                <BotaoSeda titulo="Revezar" onPress={() => {}} />
              </View>
              <View style={s.flex}>
                <BotaoSeda titulo="Agora não" contorno onPress={() => {}} />
              </View>
            </View>
          </View>
        </CartaoVidro>
      </Exemplo>

      <Exemplo titulo="Você pede, ele monta" texto="Escreva como falaria com alguém da casa. O Homya monta tudo e você só confere.">
        <View style={s.miolo} accessible accessibilityLabel={`Exemplo: você escreve "Monta uma faxina de sábado pra gente" e o Homya monta 4 tarefas, divididas entre ${a} e ${b}`}>
          <View style={[s.bolha, { backgroundColor: cores['superficie-2'] }]}>
            <Text style={[s.item, { color: cores.texto }]}>Monta uma faxina de sábado pra gente</Text>
          </View>
          <CartaoVidro>
            <Rotulo>FAXINA DE SÁBADO</Rotulo>
            {faxina.map(([t, q, min]) => (
              <View key={t} style={s.linhaFaxina}>
                <Text style={[s.item, s.flex, { color: cores.texto }]} numberOfLines={1}>
                  {t}
                </Text>
                <Text style={[s.itemNota, { color: cores['texto-suave'] }]}>{`${q} · ${min}`}</Text>
                <View style={[s.check, { backgroundColor: cores.acao }]}>
                  <Check color={cores['acao-texto']} size={tam(14)} strokeWidth={traco(tam(14))} />
                </View>
              </View>
            ))}
            <View style={s.aplicar} pointerEvents="none">
              <BotaoSeda titulo="Aplicar" onPress={() => {}} />
            </View>
          </CartaoVidro>
        </View>
      </Exemplo>

      <Exemplo titulo="O que se repete, volta sozinho" texto="Contas e compras de sempre aparecem sozinhas. Ninguém precisa lembrar.">
        <CartaoVidro>
          <LinhaComIcone icone={ShoppingBasket} titulo="Café e leite voltam para a lista" detalhe="toda segunda" />
          <DivisorSeda />
          <LinhaComIcone icone={ReceiptText} titulo="Aluguel, luz e internet aparecem no mês" detalhe="com quem paga cada uma" />
          <DivisorSeda />
          <LinhaComIcone icone={RotateCcw} titulo="Tirar o lixo reveza entre vocês" detalhe="terça e sexta" />
          <Text style={[s.nota, { color: cores['texto-suave'] }]}>No Grátis: até 3 coisas que se repetem.</Text>
        </CartaoVidro>
      </Exemplo>

      <Exemplo titulo="O dinheiro da casa, sem planilha" texto="Quanto a casa gastou, o que falta pagar e quem pagou o quê. No dia 1, o mês fecha sozinho.">
        <CartaoVidro>
          <View style={s.miolo}>
            <Text style={[s.itemNota, { color: cores['texto-suave'] }]}>O mês custou para a casa</Text>
            <Text style={[s.grande, { color: cores.texto }]}>R$ 3.276,40</Text>
            <View style={s.linhaValor}>
              <Text style={[s.item, { color: cores.texto }]}>Moradia</Text>
              <Text style={[s.item, { color: cores.texto }]}>R$ 2.400</Text>
            </View>
            <BarraSeda parte={0.73} />
            <View style={s.linhaValor}>
              <Text style={[s.item, { color: cores.texto }]}>Mercado</Text>
              <Text style={[s.item, { color: cores.texto }]}>R$ 699</Text>
            </View>
            <BarraSeda parte={0.21} />
            <DivisorSeda />
            <View style={s.linhaValor}>
              <View style={s.quem}>
                <Avatar nome={b} n={2} />
                <Text style={[s.item, { color: cores.texto }]}>{`${b} pagou a luz e a internet`}</Text>
              </View>
              <Text style={[s.itemNota, { color: cores['texto-suave'] }]}>ontem</Text>
            </View>
          </View>
        </CartaoVidro>
      </Exemplo>

      <Exemplo titulo="Um resumo da semana" texto="Todo domingo, o que andou bem e o que dá para melhorar, área por área.">
        <CartaoVidro>
          <View style={s.miolo}>
            <Rotulo>SUA SEMANA</Rotulo>
            <Text style={[s.frase, { color: cores.texto }]}>Semana boa: 18 tarefas feitas e todas as contas no prazo. O mercado passou R$ 40 do costume. Que tal um limite?</Text>
            <View pointerEvents="none">
              <BotaoSeda titulo="Pôr um limite" contorno onPress={() => {}} />
            </View>
          </View>
        </CartaoVidro>
      </Exemplo>

      <Exemplo titulo="Quanto cada coisa do mercado subiu" texto="O Homya guarda o preço de tudo o que vocês compram e mostra onde está mais barato.">
        <CartaoVidro>
          {precos.map(([nome, de, dif, tom], i) => (
            <View key={nome}>
              {i ? <DivisorSeda /> : null}
              <View style={[s.linhaValor, s.linhaPreco]}>
                <View style={s.flex}>
                  <Text style={[s.item, { color: cores.texto }]}>{nome}</Text>
                  <Text style={[s.itemNota, { color: cores['texto-suave'] }]}>{de}</Text>
                </View>
                <Text style={[s.dif, { color: tom ? cores[tom] : cores['texto-suave'] }]}>{dif}</Text>
              </View>
            </View>
          ))}
          <Text style={[s.nota, { color: cores['texto-suave'] }]}>O café está R$ 2,30 mais barato no outro mercado.</Text>
        </CartaoVidro>
      </Exemplo>

      <Exemplo titulo="Os meses anteriores, lado a lado" texto="Veja se a casa está gastando mais ou menos que antes, sem montar gráfico nenhum.">
        <CartaoVidro>
          <View style={s.miolo} accessible accessibilityLabel="Exemplo: gastos da casa por mês, de julho a dezembro; dezembro gastou R$ 410 a menos que outubro">
            <Text style={[s.itemNota, { color: cores['texto-suave'] }]}>Gastos da casa por mês</Text>
            <View style={s.barras}>
              {(
                [
                  ['jul', 0.62],
                  ['ago', 0.7],
                  ['set', 0.66],
                  ['out', 0.84],
                  ['nov', 0.72],
                  ['dez', 0.7],
                ] as const
              ).map(([m, h], i, l) => (
                <View key={m} style={s.barraCol}>
                  <View style={s.barraFundo}>
                    <View style={[s.barraMes, { height: `${h * 100}%`, backgroundColor: i === l.length - 1 ? cores.ok : cores.barra }]} />
                  </View>
                  <Text style={[s.itemNota, { color: i === l.length - 1 ? cores.texto : cores['texto-suave'] }]}>{m}</Text>
                </View>
              ))}
            </View>
            <Text style={[s.itemNota, { color: cores.texto }]}>Dezembro: R$ 410 a menos que outubro.</Text>
          </View>
        </CartaoVidro>
      </Exemplo>

      <Exemplo titulo="Quem fez o quê na casa" texto="Sem discussão de quem fez mais: o Homya mostra como as tarefas se dividiram no mês.">
        <CartaoVidro>
          <View style={s.miolo}>
            {(
              [
                [a, 1, '22 tarefas · 6 h', 0.52],
                [b, 2, '20 tarefas · 5 h 30', 0.48],
              ] as const
            ).map(([nome, n, det, parte]) => (
              <View key={nome} style={s.pessoa}>
                <View style={s.linhaValor}>
                  <View style={s.quem}>
                    <Avatar nome={nome} n={n} />
                    <Text style={[s.item, { color: cores.texto }]}>{nome}</Text>
                  </View>
                  <Text style={[s.itemNota, { color: cores['texto-suave'] }]}>{det}</Text>
                </View>
                <BarraSeda parte={parte} />
              </View>
            ))}
            <Text style={[s.itemNota, { color: cores['texto-suave'] }]}>Bem dividido este mês.</Text>
          </View>
        </CartaoVidro>
      </Exemplo>

      <Exemplo titulo="Separar o dinheiro em bolsos" texto="Além de Pessoal e Casa, crie outros, cada um com a sua renda e o seu plano.">
        <CartaoVidro>
          <LinhaComIcone icone={Wallet} titulo="Viagem de julho" detalhe="R$ 1.850 de R$ 4.000" parte={0.46} />
          <DivisorSeda />
          <LinhaComIcone icone={CreditCard} titulo={`Trabalho de ${a}`} detalhe="R$ 620 de entrada este mês" parte={0.7} />
        </CartaoVidro>
      </Exemplo>

      {/* o mesmo desenho da análise do hábito (AnaliseHabito, DEC-M-063): como você está, as barras com o alvo e o que a gente percebeu */}
      <Exemplo titulo="Como vão os seus hábitos" texto="Para cada hábito, como você está, o que mudou e o que dá para melhorar nesta semana.">
        <CartaoVidro>
          <View style={s.miolo} accessible accessibilityLabel="Exemplo: beber água, 1,6 litro por dia nesta semana, 15% menos que a sua média; nos dias de meditar, a leitura rende mais">
            <Rotulo>COMO VOCÊ ESTÁ</Rotulo>
            <Text style={[s.frase, { color: cores.texto }]}>
              {'Beber água nesta semana: 1,6 L por dia, '}
              <Text style={{ color: cores.alerta }}>15% menos</Text>
              {' que a sua média (1,9 L).'}
            </Text>
            <View style={s.barrasHabito}>
              <View style={[s.alvo, { borderColor: cores['texto-suave'] }]} />
              {[0.9, 0.86, 0.8, 0.76, 0.72, 0.66, 0.5].map((h, i, l) => (
                <View key={i} style={s.barraCol}>
                  <View style={s.barraFundo}>
                    <View style={[s.barraMes, { height: `${h * 100}%`, backgroundColor: cores.ok, opacity: i === l.length - 1 ? 1 : 0.45 }]} />
                  </View>
                </View>
              ))}
            </View>
            <DivisorSeda />
            <Text style={[s.rotulo, { color: cores.marca }]}>O QUE A GENTE PERCEBEU</Text>
            <Text style={[s.item, { color: cores.texto }]}>Nos dias de Meditar, a Leitura rende mais</Text>
            <Text style={[s.itemNota, { color: cores['texto-suave'] }]}>22 páginas nos dias de Meditar, contra 7 nos outros.</Text>
          </View>
        </CartaoVidro>
      </Exemplo>
    </>
  );
}

/* ---------- a página ---------- */

/* o conteúdo (na janela e na página Seu perfil › Homya Plus, app/(abas)/eu/plus.tsx) e a faixa fixa do presente, que cada uma põe
   embaixo do seu jeito; aoFim sai depois de assinar ou de abrir o presente */
export function usePlanos({ ativo = true, motivo, aoFim }: { ativo?: boolean; motivo?: string; aoFim: () => void }): { conteudo: ReactNode; barra: ReactNode } {
  const { plano } = usePerfil();
  const aviso = useAviso();
  const { cores } = useSeda();
  /* o Anual já escolhido: o valor por mês dele faz do Mensal a âncora (estratégia do Plus, Gus 05/12/2026) */
  const [per, setPer] = useState<Periodo>('ano');
  const [faq, setFaq] = useState<number | null>(null);
  const { recarregar, dados, eu } = useDados();
  /* o plano já escolhido: o Casa para quem mora com alguém, o Só Eu para quem mora sozinho (prints v1, ok do Gus 06/12/2026) */
  const [tipo, setTipo] = useState<TipoPlus>(dados.membros.length > 1 || !TIPOS_A_VENDA.includes('eu') ? 'plus' : 'eu');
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
    if (!r.ok) return aviso(r.erro || 'Não deu para falar com a loja.');
    nivelDaLoja(r.ativos, r.assinaturas) === 'free' ? aviso('Não achamos assinatura nesta conta da loja.') : pronto('restaurar');
  };
  const moradores = dados.membros.length;
  const nomes = dados.membros.map(m => m.display_name.trim().split(/\s+/)[0]).filter(Boolean);
  const atual = plano === 'plus',
    noPresente = atual && soNoPresente(eu ?? '', dados.perfil.planos),
    p = pacoteDe(pacotes, per, tipo),
    /* o produto da loja com dias grátis próprios (a loja decide): só muda a frase da renovação */
    testeDaLoja = !!loja && !!p && temTeste(p),
    gratis = mesesGratisNoAnual(tipo),
    livre = !semPresente && presenteLivre(dados.perfil.planos);
  /* os exemplos com os nomes da casa quando são dois; sozinho ou com mais, a Bia e o Rafa dos prints */
  const [a, b] = nomes.length === 2 ? nomes : ['Bia', 'Rafa'];
  /* o título com a casa da pessoa (plano do Plus, 06/12/2026): o resultado é dela, não de um app qualquer */
  /* o título começa pelo dinheiro (print v4): a Finanças é a base do Plus */
  const titulo = 'O dinheiro com plano. A casa no automático.';
  const Dinheiro = useContext(BlocoDoDinheiro);

  const conteudo = (
    <View style={s.tudo}>
      <View style={s.alto}>
        <Text style={[s.chamada, { color: cores.texto }]} accessibilityRole="header">
          {titulo}
        </Text>
        {/* o motivo de quem chegou por uma trava (o limite, a análise), antes do resto */}
        {motivo ? <Text style={[s.motivo, { color: cores.texto }]}>{motivo}</Text> : null}
        <Text style={[s.sub, { color: cores['texto-suave'] }]}>
          {atual
            ? `Você está no ${PLAN_NAME.plus}. Tudo isto já é da sua casa:`
            : `No Grátis, ${moradores > 1 ? 'vocês anotam e organizam' : 'você anota e organiza'}. No Plus, o Homya monta o plano do dinheiro e faz o trabalho chato por ${moradores > 1 ? 'vocês' : 'você'}:`}
        </Text>
      </View>

      {/* o dinheiro primeiro, com os números da pessoa (ou o exemplo), e o que ela perde no Grátis */}
      {Dinheiro ? <Dinheiro atual={atual} /> : null}

      <Exemplos a={a} b={b} />

      <SecaoSeda titulo="Grátis ou Plus">
        <CartaoVidro>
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
        </CartaoVidro>
      </SecaoSeda>

      <SecaoSeda titulo="Perguntas">
        <CartaoVidro>
          {PLAN_FAQ.map(([q, r], i) => (
            <View key={q}>
              {i ? <DivisorSeda /> : null}
              <Pressable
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
            </View>
          ))}
        </CartaoVidro>
      </SecaoSeda>

      {/* os preços por último: a faixa fixa do presente fica logo abaixo deles no fim da rolagem */}
      <View style={s.precos}>
        <AbasSeda
          rotulo="Período"
          opcoes={[
            ['mes', 'Mensal'],
            ['ano', gratis >= 1 ? `Anual · mais de ${gratis} ${gratis === 1 ? 'mês' : 'meses'} grátis` : 'Anual'],
          ]}
          valor={per}
          aoMudar={setPer}
        />
        {/* os planos lado a lado; o da situação da pessoa vem marcado (Casa com mais de um morador) */}
        <View style={s.planos} accessibilityRole="radiogroup">
          {TIPOS_A_VENDA.map(t => {
            const v = PLAN_MONEY[t][per],
              sel = tipo === t,
              pac = pacoteDe(pacotes, per, t),
              porMes = per === 'ano' ? v / 12 : v,
              detalhe =
                t === 'plus'
                  ? `${moradores > 1 ? `${brl(porMes / moradores)} por pessoa por mês, com ${moradores}.` : `${brl(porMes)} por mês.`} Até 6 pessoas.`
                  : `${brl(porMes)} por mês, para quem mora sozinho.`;
            return (
              <Pressable
                key={t}
                accessibilityRole="radio"
                accessibilityState={{ selected: sel }}
                accessibilityLabel={`Plus ${NOME_DO_TIPO[t]}, ${precoDaLoja(pac, brl(v))} por ${per === 'ano' ? 'ano' : 'mês'}. ${detalhe}`}
                onPress={() => setTipo(t)}
                style={({ pressed }) => [
                  s.plano,
                  { borderColor: sel ? cores.texto : cores.borda, borderWidth: sel ? 2 : 1, backgroundColor: sel ? cores.brilho : 'transparent' },
                  pressed && { opacity: 0.7 },
                ]}>
                {t === 'plus' && moradores > 1 ? (
                  <View style={s.pilula}>
                    <Pilula tom="ok">O da casa</Pilula>
                  </View>
                ) : null}
                <Text style={[s.nome, { color: cores.texto }]}>{NOME_DO_TIPO[t]}</Text>
                <Text style={[s.preco, { color: cores.texto }]}>
                  {precoDaLoja(pac, brl(v))}
                  <Text style={[s.per, { color: cores['texto-suave'] }]}>{per === 'ano' ? '/ano' : '/mês'}</Text>
                </Text>
                <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{detalhe}</Text>
              </Pressable>
            );
          })}
        </View>
        {atual ? (
          <View style={s.ja}>
            <Pilula tom="ok">{noPresente ? 'Você está no presente de 14 dias' : 'Você já tem o Plus'}</Pilula>
          </View>
        ) : null}
      </View>

      <View style={s.rodape}>
        {loja ? (
          <>
            <Text style={[s.renova, { color: cores['texto-suave'] }]}>
              {`O presente de ${PRESENTE_DIAS} dias não pede cartão e não vira assinatura. A assinatura renova sozinha ao fim de cada período, pelo preço da loja, e é cobrada na sua conta da ${Platform.OS === 'ios' ? 'Apple' : 'Google Play'}${testeDaLoja ? ' depois do período grátis da loja' : ''}. Cancele na loja até 24 horas antes da renovação.`}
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
        titulo={livre ? `Começar ${PRESENTE_DIAS} dias de presente` : `Assinar o Plus ${NOME_DO_TIPO[tipo]}`}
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
  tudo: { gap: ESPACO_SEDA[8], paddingBottom: ESPACO_SEDA[4] },
  secao: { fontSize: tam(22), lineHeight: tam(28), fontFamily: FONTE.semi },
  alto: { gap: ESPACO_SEDA[3], paddingTop: ESPACO_SEDA[2] },
  chamada: { fontSize: tam(32), lineHeight: tam(38), letterSpacing: -tam(0.9), fontFamily: FONTE.leve },
  motivo: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.media },
  sub: { fontSize: tam(16), lineHeight: tam(23), fontFamily: FONTE.regular },
  exemplo: { gap: ESPACO_SEDA[4] },
  exemploTextos: { gap: ESPACO_SEDA[1] },
  exemploTitulo: { fontSize: tam(20), lineHeight: tam(26), fontFamily: FONTE.media },
  exemploTexto: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  miolo: { gap: ESPACO_SEDA[3] },
  frase: { fontSize: tam(16), lineHeight: tam(23), fontFamily: FONTE.regular },
  botoes: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  bolha: { alignSelf: 'flex-end', borderRadius: tam(18), paddingHorizontal: ESPACO_SEDA[4], paddingVertical: ESPACO_SEDA[3], maxWidth: '90%' },
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.6), fontFamily: FONTE.media },
  linhaFaxina: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: tam(40) },
  check: { width: tam(26), height: tam(26), borderRadius: tam(13), alignItems: 'center', justifyContent: 'center' },
  aplicar: { marginTop: ESPACO_SEDA[2] },
  linhaIcone: { gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[3] },
  linhaIconeTopo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[4] },
  icone: { width: tam(44), height: tam(44), borderRadius: tam(12), alignItems: 'center', justifyContent: 'center' },
  item: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular },
  itemNota: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular },
  nota: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
  grande: { fontSize: tam(30), lineHeight: tam(36), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  linhaValor: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[3] },
  linhaPreco: { paddingVertical: ESPACO_SEDA[3] },
  dif: { fontSize: tam(15), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  quem: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], flexShrink: 1 },
  pessoa: { gap: ESPACO_SEDA[2] },
  avatar: { width: tam(32), height: tam(32), borderRadius: tam(16), alignItems: 'center', justifyContent: 'center' },
  avatarLetra: { fontSize: tam(13), fontFamily: FONTE.semi },
  flex: { flex: 1 },
  marca: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  marcaTexto: { fontSize: tam(14), fontFamily: FONTE.media },
  barras: { flexDirection: 'row', gap: ESPACO_SEDA[3], height: tam(130) },
  barrasHabito: { flexDirection: 'row', gap: ESPACO_SEDA[3], height: tam(100) },
  barraCol: { flex: 1, alignItems: 'center', gap: ESPACO_SEDA[2] },
  barraFundo: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  barraMes: { width: '100%', borderRadius: tam(6) },
  alvo: { position: 'absolute', left: 0, right: 0, top: '20%', borderTopWidth: 1, borderStyle: 'dashed', zIndex: 1 },
  precos: { gap: ESPACO_SEDA[4] },
  planos: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  plano: { flex: 1, borderRadius: tam(18), padding: ESPACO_SEDA[4], gap: tam(4), minHeight: ESPACO_SEDA.toque, alignItems: 'flex-start' },
  nome: { fontSize: tam(16), fontFamily: FONTE.semi },
  preco: { fontSize: tam(22), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  per: { fontSize: tam(13), fontFamily: FONTE.regular },
  detalhe: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular },
  linhaTabela: { flexDirection: 'row', alignItems: 'center', paddingVertical: tam(11), borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'transparent' },
  th: { fontSize: tam(14), fontFamily: FONTE.media, textAlign: 'center' },
  td: { fontSize: tam(15), lineHeight: tam(20), fontFamily: FONTE.regular },
  centro: { textAlign: 'center' },
  tdNome: { flex: 1, paddingRight: ESPACO_SEDA[2] },
  tdCol: { width: tam(78), alignItems: 'center' },
  ja: { alignItems: 'center' },
  pilula: { alignSelf: 'flex-start' },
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
