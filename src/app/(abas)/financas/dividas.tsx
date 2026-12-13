/* Dívidas (Finanças completa, lote 1, Gus 12/12/2026: "ajudar a sair das dívidas de verdade"). No alto, o mês em que a pessoa fica
   livre, em letras grandes, e quanto isso adianta e economiza de juros contra pagar só as mínimas. Embaixo, quanto dá para pagar
   por mês (o controle deslizante muda a data ao vivo), a ordem mês a mês, o aviso de quem paga só o mínimo do cartão e a escolha
   da ordem (juros mais altos primeiro ou a menor primeiro). Cada dívida abre a janela dela, onde tudo pode ser mudado depois
   (o nome, quanto falta, os juros, a mínima e o dia). Tudo por conta (regras/dividas.ts): sem a Mya e sem indicar banco,
   empréstimo ou investimento. O valor por mês e a ordem ficam no plano pessoal (money_coach, v217). */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BotaoSeda, Campo, CartaoVidro, DeslizarSeda, DivisorSeda, JanelaSeda, LinhaPorta, LinhaSeda, Pilula, PilulasEscolha, SecaoSeda, useAviso } from '@/components/ui';
import { Mya } from '@/components/ui/mya';
import { Tela } from '@/components/ui/Tela';
import { ChevronRight } from 'lucide-react-native';
import { useCoach, useDividas, type DividaComObjetivo } from '@/dados/financas';
import { useDados } from '@/dados/dados';
import { gruposDeParcelas, mesDaFatura, parcelasPorMes } from '@/dados/regras/parcelas';
import { lerValor } from '@/dados/regras/compras';
import { faixaDoDeslizar, ganhoSobreAMinima, porMesDaRota, mesLivreCurto, nomeDoMesLivre, nuncaAcaba, simular, somaDasMinimas, tomDaOrdem, type Ordem } from '@/dados/regras/dividas';
import { brl, mesChave, nomeMes, somarMeses } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { LinhaDaMya } from '@/components/seda/CartaoSugestaoIA';

const TIPOS_DIVIDA = ['Cartão', 'Empréstimo', 'Crediário', 'Cheque especial'];
const ORDENS: { v: Ordem; titulo: string }[] = [
  { v: 'juros', titulo: 'Juros mais altos primeiro' },
  { v: 'menor', titulo: 'Menor primeiro' },
];
/* o mês na linha do tempo: "dez" neste ano, "dez/28" em outro (como o "acaba dez/28" da lista); sem o ano, a linha dizia "dez dez" */
const mesCurto = (m: string, k: string) => `${nomeMes(m).slice(0, 3)}${m.slice(0, 4) === k.slice(0, 4) ? '' : `/${m.slice(2, 4)}`}`;
const escrito = (v: number | null | undefined) => (v == null || !v ? '' : v.toFixed(2).replace('.', ','));
const redondo = (v: number) => brl(Math.round(v)).replace(/,00$/, '');
const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function PaginaDividas() {
  const { dividas, quitadas, salvarDivida } = useDividas();
  const { coach, mudarCoach } = useCoach();
  const { cores } = useSeda();
  const aviso = useAviso();
  const router = useRouter();
  const { dados, eu } = useDados();
  const k = mesChave();
  /* as compras parceladas no cartão (lote 1b): a porta para a página delas */
  const mesDe = useMemo(() => mesDaFatura(dados.contas), [dados.contas]);
  const nParc = useMemo(() => gruposDeParcelas(dados.gastos, eu ?? '', k, mesDe).length, [dados.gastos, eu, k, mesDe]);
  const proxParc = useMemo(() => parcelasPorMes(dados.gastos, eu ?? '', k, 1, mesDe)[0], [dados.gastos, eu, k, mesDe]);
  const portaParcelas = (
    <CartaoVidro>
      <LinhaPorta
        faixa="alerta"
        titulo="Parcelas no cartão"
        detalhe={nParc ? `${nParc} ${nParc === 1 ? 'compra parcelada' : 'compras parceladas'}` : 'compras em vezes'}
        valor={proxParc.v ? brl(proxParc.v) : undefined}
        abaixo={proxParc.v ? `em ${nomeMes(proxParc.k).slice(0, 3)}` : undefined}
        aoTocar={() => router.push('/financas/parcelas')}
      />
    </CartaoVidro>
  );
  const ordem: Ordem = coach.ordem === 'menor' ? 'menor' : 'juros';
  /* o extra pausado neste mês por um imprevisto (lote 3): a data de ficar livre anda 1 mês */
  const pausado = coach.pausa === k;
  const salvo = Number(coach.porMes) || 0;
  /* o teto do deslizar cabe o valor já escolhido (quitar uma dívida baixa o teto, mas não o que a pessoa escolheu) */
  const faixa = useMemo(() => {
    const f = faixaDoDeslizar(dividas);
    return salvo > f.max ? { ...f, max: Math.ceil(salvo / f.passo) * f.passo } : f;
  }, [dividas, salvo]);
  const [porMes, setPorMes] = useState(() => porMesDaRota(dividas, salvo));
  // as dívidas mudaram (outra mínima): o valor volta para dentro da faixa
  useEffect(() => setPorMes(v => Math.min(faixa.max, Math.max(faixa.min, v))), [faixa.min, faixa.max]);
  const [verPorque, setVerPorque] = useState(false);
  /* o momento "quitei" (lote 2, tela v3-3): a dívida sua que acabou e ainda não foi comemorada abre a tela dela, uma vez só
     (só as que a página já viu com saldo, guardadas em coach.abertas: as quitadas de antes não pulam na tela) */
  const abertas = useMemo(() => (Array.isArray(coach.abertas) ? (coach.abertas as string[]) : []), [coach.abertas]);
  const paraComemorar = quitadas.find(g => g.created_by === eu && abertas.includes(g.id));
  const idsAbertos = dividas.filter(x => x.g.created_by === eu).map(x => x.id).sort().join(',');
  useEffect(() => {
    if (paraComemorar) router.push({ pathname: '/financas/quitei', params: { id: paraComemorar.id } });
    else {
      /* só acrescenta (enquanto os dados carregam a lista vem vazia e não pode apagar o que já foi visto); sai ao comemorar */
      const novas = idsAbertos ? idsAbertos.split(',').filter(id => !abertas.includes(id)) : [];
      if (novas.length) mudarCoach({ abertas: [...abertas, ...novas] });
    }
  }, [paraComemorar, router, idsAbertos, abertas, mudarCoach]);
  const [aberta, setAberta] = useState<{ d: DividaComObjetivo | null } | null>(null);

  const rota = useMemo(() => simular(dividas, porMes, ordem), [dividas, porMes, ordem]);
  const ganho = useMemo(() => ganhoSobreAMinima(dividas, porMes, ordem), [dividas, porMes, ordem]);
  const semFim = dividas.filter(nuncaAcaba);
  const primeiroFoco = rota.ordem[0];

  /* a linha do tempo: cada dívida ocupa os meses em que ela é a que recebe o extra (até acabar) */
  const segmentos = useMemo(() => {
    if (rota.meses == null) return [];
    let antes = 0;
    return rota.fim.map((f, i) => {
      const seg = { id: f.id, nome: f.nome, de: antes, ate: f.mes, i };
      antes = f.mes;
      return seg;
    });
  }, [rota]);
  /* as dívidas que acabam só com a parcela, antes de virar a vez delas */
  const soParcela = rota.fim.filter((f, i) => i < rota.ordem.indexOf(f.id));

  if (!dividas.length)
    return (
      <Tela titulo="Dívidas" voltar={['Finanças', '/financas']} aba="financas">
        <View style={s.blocos}>
          <CartaoVidro>
            <Text style={[s.titulo, { color: cores.texto }]}>Nenhuma dívida anotada</Text>
            <Text style={[s.texto, { color: cores['texto-suave'] }]}>
              Anote cartão, empréstimo ou crediário com quanto falta e os juros. O Homya mostra em que mês você fica livre e qual pagar primeiro.
            </Text>
            <View style={s.botoes}>
              <BotaoSeda titulo="Anotar uma dívida" onPress={() => setAberta({ d: null })} />
            </View>
          </CartaoVidro>
          {nParc ? portaParcelas : null}
        </View>
        <JanelaDivida alvo={aberta} aoFechar={() => setAberta(null)} aoSalvar={(f, d) => (setAberta(null), aviso(d ? `${f.nome} salva` : `${f.nome} anotada`, { desfazer: salvarDivida(f, d) }))} />
      </Tela>
    );

  return (
    <Tela titulo="Dívidas" voltar={['Finanças', '/financas']} aba="financas">
      <View style={s.blocos}>
        <View>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{rota.meses != null ? 'Você fica livre das dívidas em' : 'Com esse valor por mês, as dívidas'}</Text>
          {/* o mês numa linha só (Gus 12/12 14:14Z: "arruma esse layout"): a letra encolhe se o nome do mês for longo */}
          <Text style={[s.grande, { color: cores.texto }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} accessibilityLiveRegion="polite">
            {rota.meses != null ? nomeDoMesLivre(k, rota.meses + (pausado ? 1 : 0)) : 'não acabam'}
          </Text>
          {/* a pílula à esquerda, alinhada ao texto, com valores redondos */}
          <View style={s.linhaPilula}>
            {rota.meses == null ? (
              <Pilula tom="erro">Os juros crescem mais que o pagamento</Pilula>
            ) : ganho && (ganho.meses || ganho.juros) ? (
              <Pilula tom="ok">{`${[ganho.meses ? `${n(ganho.meses, 'mês', 'meses')} antes` : null, ganho.juros ? `${redondo(ganho.juros)} a menos de juros` : null].filter(Boolean).join(' e ')} do que pagando só a mínima`}</Pilula>
            ) : ganho && ganho.meses == null ? (
              <Pilula tom="ok">Só com as mínimas, não acabaria</Pilula>
            ) : null}
          </View>
          {pausado ? (
            <View style={s.pausa}>
              <Text style={[s.pequeno, s.flex, { color: cores['texto-suave'] }]}>{`Extra pausado em ${nomeMes(k)} por um imprevisto.`}</Text>
              <Pressable accessibilityRole="button" onPress={() => aviso('Extra de volta neste mês', { desfazer: mudarCoach({ pausa: null }) })} style={s.porque}>
                <Text style={[s.porqueTexto, { color: cores.texto }]}>Voltar o extra</Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* a ideia da Mya numa linha (DEC-M-066): a conversa que monta a rota (lote 4, telas m1/m2; Plus) */}
        <CartaoVidro>
          <Pressable accessibilityRole="button" onPress={() => router.push('/financas/coach')} style={({ pressed }) => [s.mya, pressed && { opacity: 0.6 }]}>
            <Mya tamanho={36} parada />
            <View style={s.flex}>
              <Text style={[s.myaTitulo, { color: cores.texto }]}>Sair das dívidas com a Mya</Text>
              <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>ela monta a sua rota em poucas perguntas</Text>
            </View>
            <ChevronRight color={cores['texto-suave']} size={tam(20)} strokeWidth={2} />
          </Pressable>
        </CartaoVidro>

        <CartaoVidro>
          <View style={s.linhaTopo}>
            <Text style={[s.rotulo, s.flex, { color: cores['texto-suave'] }]}>Quanto dá para pagar por mês</Text>
            <Text style={[s.valorGrande, { color: cores.texto }]}>{brl(porMes)}</Text>
          </View>
          <DeslizarSeda
            valor={porMes}
            min={faixa.min}
            max={faixa.max}
            passo={faixa.passo}
            aoMudar={setPorMes}
            aoSoltar={v => mudarCoach({ porMes: v })}
            rotulo="Quanto dá para pagar por mês"
            texto={brl}
          />
          <View style={s.linhaTopo}>
            <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{`${brl(somaDasMinimas(dividas))} (mínimo)`}</Text>
            <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{brl(faixa.max)}</Text>
          </View>
        </CartaoVidro>
        {/* a Mya logo abaixo do quanto falta (DEC-M-140) */}
        <LinhaDaMya tela="financas" bloco="financas-dividas" />

        {segmentos.length ? (
          <SecaoSeda titulo="A ordem, mês a mês">
            <View style={s.tempo}>
              {segmentos.map(g => (
                <View key={g.id} style={[s.segmento, { flex: Math.max(1, g.ate - g.de), backgroundColor: cores[tomDaOrdem(g.i)] }]}>
                  <Text style={[s.segmentoTexto, { color: cores.fundo }]} numberOfLines={1}>
                    {`${g.i + 1} · ${g.nome}`}
                  </Text>
                </View>
              ))}
            </View>
            <View style={s.linhaTopo}>
              {[0, ...segmentos.map(g => g.ate - 1)].filter((x, i, a) => a.indexOf(x) === i).map(m => (
                <Text key={m} style={[s.pequeno, { color: cores['texto-suave'] }]}>
                  {mesCurto(somarMeses(k, m), k)}
                </Text>
              ))}
            </View>
            {soParcela.map(f => (
              <Text key={f.id} style={[s.texto, { color: cores['texto-suave'] }]}>{`${f.nome} acaba em ${nomeMes(somarMeses(k, f.mes - 1))}, pagando só a parcela.`}</Text>
            ))}
          </SecaoSeda>
        ) : null}

        {semFim.length ? (
          <CartaoVidro>
            <View style={s.aviso}>
              <Text style={[s.exclamacao, { color: cores.alerta }]}>!</Text>
              <Text style={[s.texto, s.flex, { color: cores.texto }]}>{`Só o mínimo ${semFim.length === 1 ? `de ${semFim[0].nome}` : 'dessas dívidas'}? ${semFim.length === 1 ? 'Ela nunca acaba.' : 'Elas nunca acabam.'}`}</Text>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: verPorque }} onPress={() => setVerPorque(v => !v)} style={s.porque}>
                <Text style={[s.porqueTexto, { color: cores.texto }]}>Por quê?</Text>
              </Pressable>
            </View>
            {verPorque ? (
              <Text style={[s.texto, s.porqueAberto, { color: cores['texto-suave'] }]}>
                {`Os juros de um mês (${semFim.map(d => `${d.juros}% de ${brl(d.saldo)}`).join(', ')}) já são do tamanho da parcela mínima. Você paga e a dívida não diminui. Pagar um pouco a mais todo mês é o que faz ela acabar.`}
              </Text>
            ) : null}
          </CartaoVidro>
        ) : null}

        <PilulasEscolha rotulo="Qual pagar primeiro" opcoes={ORDENS} valor={ordem} aoEscolher={o => aviso(o === 'juros' ? 'Juros mais altos primeiro: paga menos juros no fim' : 'Menor primeiro: uma dívida acaba antes', { desfazer: mudarCoach({ ordem: o }) })} />

        <SecaoSeda titulo="Suas dívidas" acao={{ titulo: 'Nova ›', aoTocar: () => setAberta({ d: null }), rotulo: 'Anotar uma dívida' }}>
          <CartaoVidro>
            {rota.ordem.map((id, i) => {
              const d = dividas.find(x => x.id === id)!;
              const fim = rota.fim.find(f => f.id === id);
              return (
                <View key={id}>
                  {i ? <DivisorSeda /> : null}
                  <LinhaPorta
                    faixa={tomDaOrdem(i)}
                    titulo={`${i + 1} · ${d.nome}`}
                    detalhe={[d.juros ? `${String(d.juros).replace('.', ',')}% ao mês` : 'sem juros', fim ? `acaba ${mesLivreCurto(k, fim.mes)}` : null].filter(Boolean).join(' · ')}
                    valor={brl(d.saldo)}
                    abaixo={id === primeiroFoco && rota.primeiro[id] ? `pagar ${brl(rota.primeiro[id])}` : rota.primeiro[id] ? `parcela ${brl(rota.primeiro[id])}` : undefined}
                    aoTocar={() => setAberta({ d })}
                  />
                </View>
              );
            })}
          </CartaoVidro>
        </SecaoSeda>
        {portaParcelas}
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>
          O Homya faz as contas com os juros que você escreveu. É uma ajuda para se organizar, não uma orientação financeira.
        </Text>
      </View>
      <JanelaDivida alvo={aberta} aoFechar={() => setAberta(null)} aoSalvar={(f, d) => (setAberta(null), aviso(d ? `${f.nome} salva` : `${f.nome} anotada`, { desfazer: salvarDivida(f, d) }))} />
    </Tela>
  );
}

type FormDivida = { nome: string; falta: number; juros: number; minimo: number; dia: number | null; soEu?: boolean };
function JanelaDivida({ alvo, aoFechar, aoSalvar }: { alvo: { d: DividaComObjetivo | null } | null; aoFechar: () => void; aoSalvar: (f: FormDivida, d: DividaComObjetivo | null) => void }) {
  return (
    <JanelaSeda aberta={!!alvo} titulo={alvo?.d ? alvo.d.nome : 'Nova dívida'} aoFechar={aoFechar}>
      {alvo ? <Form key={alvo.d?.id ?? 'nova'} d={alvo.d} aoSalvar={f => aoSalvar(f, alvo.d)} aoFechar={aoFechar} /> : null}
    </JanelaSeda>
  );
}

function Form({ d, aoSalvar, aoFechar }: { d: DividaComObjetivo | null; aoSalvar: (f: FormDivida) => void; aoFechar: () => void }) {
  const router = useRouter();
  const { cores } = useSeda();
  const [nome, setNome] = useState(d?.nome ?? '');
  const [falta, setFalta] = useState(escrito(d?.saldo));
  const [juros, setJuros] = useState(d?.juros ? String(d.juros).replace('.', ',') : '');
  const [minimo, setMinimo] = useState(escrito(d?.minimo));
  const [dia, setDia] = useState(d?.dia ? String(d.dia) : '');
  /* Quem vê (lote 2, tela v3-1): a dívida nasce Só eu; dá para mudar quando quiser */
  const [soEu, setSoEu] = useState(d ? d.g.private !== false : true);
  /* menos campos à vista (Gus 12/12 12:01Z: "gasto mental de ver vários campos"): o tipo num toque e quanto falta; juros, parcela e
     dia ficam recolhidos e são opcionais (sem juros escritos, a conta usa 3% de parcela) */
  const tipoInicial = d ? (TIPOS_DIVIDA.includes(d.nome) ? d.nome : 'outra') : null;
  const [tipo, setTipo] = useState<string | null>(tipoInicial);
  const [verMais, setVerMais] = useState(false);
  const [e, setE] = useState<Partial<Record<'nome' | 'falta' | 'juros' | 'minimo' | 'dia', string>>>({});
  const salvar = () => {
    const f = lerValor(falta),
      j = juros.trim() ? Number(juros.replace(',', '.')) : 0,
      m = minimo.trim() ? lerValor(minimo) : 0,
      di = dia.trim() ? Number(dia) : null;
    const x: typeof e = {};
    const n = tipo && tipo !== 'outra' ? tipo : nome.trim();
    if (!n) x.nome = tipo === 'outra' ? 'Dê um nome, como Cartão da loja.' : 'Escolha o que é.';
    if (f == null || Number.isNaN(f) || f <= 0) x.falta = 'Escreva quanto falta pagar, como 4.000,00.';
    if (Number.isNaN(j) || j < 0 || j > 30) x.juros = 'Escreva os juros do mês, de 0 a 30, como 12 ou 2,5.';
    if (m == null || Number.isNaN(m) || m < 0) x.minimo = 'Escreva só o número, ou deixe vazio.';
    if (di != null && (!Number.isInteger(di) || di < 1 || di > 31)) x.dia = 'De 1 a 31.';
    setE(x);
    if (x.juros || x.minimo || x.dia) setVerMais(true);
    if (Object.keys(x).length) return;
    aoSalvar({ nome: n.slice(0, 60), falta: f as number, juros: j, minimo: (m as number) || 0, dia: di, soEu });
  };
  const quitei = () => d && aoSalvar({ nome: d.nome, falta: 0, juros: d.juros, minimo: d.minimo, dia: d.dia, soEu });
  return (
    <View>
      <PilulasEscolha
        rotulo="O que é"
        opcoes={[...TIPOS_DIVIDA.map(t => ({ v: t, titulo: t })), { v: 'outra', titulo: 'Outra' }]}
        valor={tipo}
        aoEscolher={v => (setTipo(v), setE({}))}
      />
      {e.nome && tipo !== 'outra' ? <Text style={[s.erro, { color: cores.erro }]}>{e.nome}</Text> : null}
      {tipo === 'outra' ? <Campo rotulo="Nome" value={nome} onChangeText={v => (setNome(v), setE({}))} placeholder="Cartão da loja, consignado" maxLength={60} erro={e.nome} autoFocus={!d} /> : null}
      <Campo rotulo="Quanto falta pagar hoje (R$)" value={falta} onChangeText={v => (setFalta(v), setE({}))} mascara="decimal" placeholder="0,00" erro={e.falta} />
      <LinhaSeda
        titulo="Juros, parcela e dia"
        detalhe={verMais ? 'opcional' : [juros ? `${juros}% ao mês` : null, minimo ? `parcela ${minimo}` : null, dia ? `dia ${dia}` : null].filter(Boolean).join(' · ') || 'opcional: deixa a data de ficar livre mais certa'}
        aoTocar={() => setVerMais(v => !v)}
      />
      {verMais ? (
        <View>
          <Campo
            rotulo="Juros por mês (%)"
            value={juros}
            onChangeText={v => (setJuros(v.replace(/[^\d,]/g, '').slice(0, 5)), setE({}))}
            keyboardType="decimal-pad"
            placeholder="0"
            erro={e.juros}
            dica="Está na fatura ou no contrato. Cartão costuma ser de 10% a 15%."
          />
          <Campo rotulo="Parcela mínima por mês (R$)" value={minimo} onChangeText={v => (setMinimo(v), setE({}))} mascara="decimal" placeholder="0,00" erro={e.minimo} dica="Vazio: o Homya conta 3% do que falta." />
          <Campo rotulo="Dia do vencimento" value={dia} onChangeText={v => (setDia(v.replace(/\D/g, '').slice(0, 2)), setE({}))} keyboardType="number-pad" maxLength={2} erro={e.dia} />
        </View>
      ) : null}
      <View style={s.vao} />
      <PilulasEscolha
        rotulo="Quem vê"
        opcoes={[
          { v: 'eu', titulo: 'Só eu' },
          { v: 'casa', titulo: 'A casa' },
        ]}
        valor={soEu ? 'eu' : 'casa'}
        aoEscolher={v => setSoEu(v === 'eu')}
        nota={soEu ? 'Fica no seu plano. Quem mora com você não vê.' : 'Entra no plano da casa: quem mora com você vê a dívida e a rota.'}
      />
      <View style={s.botoes}>
        <BotaoSeda titulo="Salvar" onPress={salvar} />
        {d ? <BotaoSeda titulo="Quitei esta dívida" contorno onPress={quitei} /> : null}
        {d ? (
          <LinhaSeda titulo="Negociar esta dívida" detalhe="comparar as propostas do banco ou da loja" aoTocar={() => (aoFechar(), router.push({ pathname: '/financas/negociar', params: { id: d.id } }))} />
        ) : null}
        {d ? (
          <LinhaSeda titulo="Pagamentos e histórico" detalhe="anotar um pagamento, excluir a dívida" aoTocar={() => (aoFechar(), router.push({ pathname: '/financas/objetivo/[id]', params: { id: d.id } }))} />
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[6] },
  flex: { flex: 1 },
  linhaTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[2] },
  rotulo: { fontSize: tam(15), fontFamily: FONTE.regular },
  grande: { fontSize: tam(44), lineHeight: tam(52), letterSpacing: -tam(1.2), fontFamily: FONTE.leve, marginTop: ESPACO_SEDA[1], marginBottom: ESPACO_SEDA[3] },
  linhaPilula: { flexDirection: 'row' },
  valorGrande: { fontSize: tam(20), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  pequeno: { fontSize: tam(13), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  titulo: { fontSize: tam(18), fontFamily: FONTE.media },
  texto: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2] },
  nota: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular },
  vao: { height: ESPACO_SEDA[3] },
  erro: { fontSize: tam(14), fontFamily: FONTE.regular, marginTop: -ESPACO_SEDA[2], marginBottom: ESPACO_SEDA[3] },
  botoes: { gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[3] },
  tempo: { flexDirection: 'row', gap: tam(3), marginBottom: ESPACO_SEDA[2] },
  segmento: { height: tam(36), borderRadius: RAIO_SEDA.faixa * 3, justifyContent: 'center', paddingHorizontal: ESPACO_SEDA[2], minWidth: tam(28) },
  segmentoTexto: { fontSize: tam(13), fontFamily: FONTE.media },
  aviso: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  pausa: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[2] },
  exclamacao: { fontSize: tam(22), fontFamily: FONTE.media },
  mya: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 52 },
  myaTitulo: { fontSize: tam(17), fontFamily: FONTE.media },
  porque: { minHeight: 44, justifyContent: 'center' },
  porqueTexto: { fontSize: tam(15), fontFamily: FONTE.media, textDecorationLine: 'underline' },
  porqueAberto: { marginTop: ESPACO_SEDA[3] },
});
