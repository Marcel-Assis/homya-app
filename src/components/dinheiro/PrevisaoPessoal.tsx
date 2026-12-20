import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { BotaoSeda, AbasSeda, CalendarioDia, Campo, CartaoVidro, DivisorSeda, JanelaSeda, LinhaRecolhida } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useFontes } from '@/dados/financas';
import { lerValor } from '@/dados/regras/compras';
import { chavePrevisao } from '@/dados/copiaLocal';
import { gravar, ler } from '@/lib/guardado';
import type { Movimento } from '@/dados/regras/mesFlexivel';
import {
  movimentosPessoais,
  preverSaldo,
  atualizarPrevisao,
  fontesParaPrevisao,
  fimDoTeste,
  testarCompra,
  type PlanoLocal,
} from '@/dados/regras/previsaoPessoal';
import { brl, curto, hojeStr, nomeMes, somarDias } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';

type Resultado = ReturnType<typeof preverSaldo>;
const valor = (n: number) => (n < 0 ? '−' + brl(-n) : brl(n));
const data = (dia: string) => curto(dia) + '/' + dia.slice(0, 4);

function Grafico({ r }: { r: Resultado }) {
  const { cores } = useSeda();
  const [largura, medir] = useState(0);
  const altura = tam(128),
    margem = tam(8);
  const max = Math.max(...r.dias.map((d) => d.saldo));
  const x = (i: number) => margem + (i * (largura - 2 * margem)) / Math.max(1, r.dias.length - 1);
  const y = (v: number) => margem + ((max - v) * (altura - 2 * margem)) / (max - r.menor || 1);
  const pontos = r.dias.flatMap((d, i) => [x(i) + ',' + y(d.minimo), x(i) + ',' + y(d.saldo)]).join(' ');
  return (
    <View
      onLayout={(e) => medir(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={`Previsão de saldo. Mínimo de ${valor(r.menor)} em ${data(r.diaMenor)}.`}
    >
      {largura > 0 && (
        <Svg width={largura} height={altura}>
          {r.menor < 0 && max >= 0 && <Line x1={0} x2={largura} y1={y(0)} y2={y(0)} stroke={cores.erro} strokeDasharray="5,5" />}
          <Polyline points={pontos} fill="none" stroke={r.menor < 0 ? cores.alerta : cores.ok} strokeWidth={2.5} strokeLinejoin="round" />
          <Circle cx={x(r.dias.findIndex((d) => d.dia === r.diaMenor))} cy={y(r.menor)} r={tam(5)} fill={r.menor < 0 ? cores.erro : cores.alerta} />
        </Svg>
      )}
      <View style={s.linha}>
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>Hoje</Text>
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>{curto(r.dias[r.dias.length - 1].dia)}</Text>
      </View>
    </View>
  );
}

function Linha({ titulo, v }: { titulo: string; v: number }) {
  const { cores } = useSeda();
  return (
    <View style={s.linha}>
      <Text style={[s.txt, s.flex, { color: cores.texto }]}>{titulo}</Text>
      <Text style={[s.txt, { color: v < 0 ? cores.erro : cores.texto }]}>{valor(v)}</Text>
    </View>
  );
}

function Mes({ grupo, ate }: { grupo: Resultado['meses'][number]; ate?: string }) {
  const [aberto, mudar] = useState(false);
  const { cores } = useSeda();

  return (
    <View>
      <LinhaRecolhida
        titulo={nomeMes(grupo.mes) + (ate ? ' até ' + curto(ate) : '') + ' · ' + valor(grupo.saldo)}
        aberta={aberto}
        aoTocar={() => mudar(!aberto)}
      />
      {aberto &&
        (grupo.itens.length ? (
          grupo.itens.map((m, i) => <Linha key={i} titulo={curto(m.dia) + ' · ' + m.nome} v={m.v} />)
        ) : (
          <Text style={[s.nota, { color: cores['texto-suave'] }]}>Nenhum movimento previsto.</Text>
        ))}
    </View>
  );
}

const vazio: PlanoLocal = { historico: [], reserva: 0, diaRenda: null, entradas: [] };
const editarValor = (v: number) => v.toFixed(2).replace('.', ',');
function quantia(texto: string) {
  const t = texto.trim();
  if (!/^-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$|^-?\d+\.\d{1,2}$/.test(t)) return null;
  const v = lerValor(t.replace(/^-/, ''));
  return v != null && v < 1000000000 ? (t.startsWith('-') ? -v : v) : null;
}
function Simulador({ hoje, banco, plano, movs, parcial }: { hoje: string; banco: number; plano: PlanoLocal; movs: Movimento[]; parcial: boolean }) {
  const { cores } = useSeda();
  const [texto, escrever] = useState('');
  const [vezes, dividir] = useState('1');
  const n = Number(vezes),
    total = quantia(texto);
  const valido = Number.isInteger(n) && n >= 1 && n <= 12;
  const teste = useMemo(
    () => (valido && total !== null && total >= n / 100 ? testarCompra(hoje, banco, plano.reserva, total, n, movs) : undefined),
    [hoje, banco, plano.reserva, total, n, movs, valido],
  );
  return (
    <View>
      <Campo
        rotulo="Valor total com juros (R$)"
        value={texto}
        onChangeText={escrever}
        mascara="decimal"
        placeholder="0,00"
        erro={texto && (total === null || total < n / 100) ? 'Informe ao menos um centavo por parcela.' : null}
      />
      <Campo
        rotulo="Parcelas (1 para pagar à vista)"
        keyboardType="number-pad"
        maxLength={2}
        value={vezes}
        onChangeText={dividir}
        erro={!valido ? 'Escolha de 1 a 12 parcelas.' : null}
      />
      {teste === null && <Text style={[s.txt, { color: cores.alerta }]}>Sem data viável nos próximos 90 dias mantendo a reserva.</Text>}
      {teste && (
        <>
          <Text accessibilityLiveRegion="polite" style={[s.txt, { color: parcial ? cores.alerta : cores.ok }]}>
            {parcial ? 'Estimativa parcial · ' : ''}
            {teste.inicio === hoje ? 'Cabe na previsão de hoje' : 'Primeiro pagamento possível em ' + data(teste.inicio)}
          </Text>
          <Text style={[s.nota, { color: cores['texto-suave'] }]}>
            Menor saldo de {valor(teste.menor)} em {data(teste.quando)}. Projeção até {data(teste.fim)}.
          </Text>
          {teste.parcelas.map((p, i) => (
            <Linha key={p.dia} titulo={n === 1 ? 'À vista' : i + 1 + 'ª · ' + data(p.dia)} v={-p.v} />
          ))}
        </>
      )}
      <Text style={[s.nota, { color: cores['texto-suave'] }]}>
        Simulação sem lançamento. Primeira parcela na data indicada, após os recebimentos. Confira as contas cadastradas até a última parcela.
      </Text>
    </View>
  );
}

function Previsao({ hoje, eu, chave, base }: { hoje: string; eu: string; chave: string; base: PlanoLocal }) {
  const { cores } = useSeda();
  const d = useDadosDinheiro();
  const { fontes, implicitas } = useFontes();
  const [plano, definir] = useState(base);
  const [saldo, mudar] = useState(base.historico.length ? editarValor(base.historico[0].saldo) : '');
  const [reserva, guardar] = useState(editarValor(base.reserva));
  const [recebe, definirDia] = useState(base.diaRenda ? String(base.diaRenda) : '');
  const [aba, abrir] = useState(base.historico[0]?.dia === hoje ? '' : 'saldo');
  const [erro, falha] = useState('');
  const [salvando, aguardar] = useState(false);
  const [nome, nomear] = useState(''),
    [extra, preencher] = useState(''),
    [quando, marcar] = useState(somarDias(hoje, 1));
  const [prazo, escolher] = useState('30'),
    [dia, escolherDia] = useState(somarDias(hoje, 30));
  const fim = prazo === 'data' ? dia : somarDias(hoje, Number(prazo));
  const valido = fim > hoje && fim <= somarDias(hoje, 365);
  const atual = plano.historico[0];
  const banco = atual?.saldo;
  const digitado = quantia(saldo),
    piso = quantia(reserva || '0'),
    entrada = quantia(extra);
  const diaOk = !recebe || (/^\d{1,2}$/.test(recebe) && Number(recebe) >= 1 && Number(recebe) <= 31);
  const nota = [s.nota, { color: cores['texto-suave'] }];
  const alternar = (a: string) => {
    abrir(aba === a ? '' : a);
    falha('');
  };
  async function salvar(novo: PlanoLocal) {
    aguardar(true);
    const ok = await gravar(chave, novo);
    aguardar(false);
    if (!ok) {
      falha('Não foi possível salvar neste aparelho. Tente novamente.');
      return false;
    }
    definir(novo);
    falha('');
    return true;
  }
  const cobertura = aba === 'compra' ? fimDoTeste(somarDias(hoje, 90), 12) : somarDias(hoje, 90);
  const ate = valido && fim > cobertura ? fim : cobertura;
  const previsao = useMemo(
    () => movimentosPessoais(d, eu, fontesParaPrevisao(fontes, implicitas, plano.diaRenda), hoje, ate),
    [d, eu, fontes, implicitas, plano.diaRenda, hoje, ate],
  );
  const movs = useMemo(() => [...previsao.movs, ...plano.entradas.filter((e) => e.dia > hoje)], [previsao, plano.entradas, hoje]);
  const r = useMemo(() => (banco != null && valido ? preverSaldo(hoje, fim, banco, movs) : null), [banco, valido, hoje, fim, movs]);
  const margem = useMemo(() => (banco != null ? preverSaldo(hoje, somarDias(hoje, 90), banco, movs) : null), [hoje, banco, movs]);
  const duplicada = movs.some((m) => m.dia === quando && m.v === entrada && m.nome.trim().toLowerCase() === nome.trim().toLowerCase());
  const dataOk = quando > hoje && quando <= somarDias(hoje, 365);
  return (
    <View style={s.grupo}>
      <Text style={nota}>Pessoal · Suas contas e sua parte da casa. Dados da simulação ficam neste aparelho até sair da conta.</Text>
      <CartaoVidro>
        <LinhaRecolhida
          titulo={atual ? 'Saldo de ' + data(atual.dia) + ' · ' + valor(atual.saldo) : 'Informar saldo'}
          detalhe={'Reserva de ' + valor(plano.reserva) + ' · Ajustar e ver histórico'}
          aberta={aba === 'saldo'}
          aoTocar={() => alternar('saldo')}
        />
        {atual && atual.dia !== hoje && (
          <Text style={[s.nota, { color: cores.alerta }]}>Saldo antigo. Atualize ou confirme o valor de hoje antes de simular.</Text>
        )}
        {aba === 'saldo' && (
          <>
            <Campo
              rotulo="Saldo de hoje (R$)"
              value={saldo}
              onChangeText={mudar}
              keyboardType="numbers-and-punctuation"
              maxLength={18}
              placeholder="0,00"
              erro={saldo && digitado === null ? 'Use um valor como 1.200,50.' : null}
              dica="Inclua o que já recebeu e pagou hoje. Não altera o extrato."
            />
            <Campo
              rotulo="Reserva mínima (R$)"
              value={reserva}
              onChangeText={guardar}
              keyboardType="decimal-pad"
              erro={piso === null || piso < 0 ? 'Use zero ou um valor positivo.' : null}
            />
            {implicitas && (
              <Campo
                rotulo="Dia do salário mensal"
                value={recebe}
                onChangeText={definirDia}
                maxLength={2}
                keyboardType="number-pad"
                placeholder="1 a 31"
                erro={!diaOk ? 'Escolha um dia de 1 a 31.' : null}
                dica="Usa sua renda do Homya só nesta previsão. Sem dia, ela fica de fora."
              />
            )}
            <BotaoSeda
              titulo="Confirmar saldo e reserva"
              enviando={salvando}
              disabled={digitado === null || piso === null || piso < 0 || !diaOk}
              onPress={async () => {
                if (
                  digitado !== null &&
                  piso !== null &&
                  (await salvar(atualizarPrevisao(plano, hoje, digitado, piso, implicitas && recebe ? Number(recebe) : null)))
                )
                  abrir('');
              }}
            />
            {plano.historico.length > 0 && <Text style={nota}>Histórico · últimos 30 registros</Text>}
            {plano.historico.map((h, i) => (
              <Linha key={i} titulo={data(h.dia)} v={h.saldo} />
            ))}
          </>
        )}
        <DivisorSeda />
        <LinhaRecolhida
          titulo="Entradas futuras"
          detalhe="Adicionar ou retirar uma previsão avulsa"
          aberta={aba === 'entrada'}
          aoTocar={() => alternar('entrada')}
        />
        {aba === 'entrada' && (
          <>
            <Text style={nota}>Não repita sua renda fixa. No dia do recebimento, atualize o saldo. A previsão avulsa deixa de ser somada nessa data.</Text>
            {plano.entradas.map((e, i) => (
              <View key={i}>
                <Linha titulo={data(e.dia) + ' · ' + e.nome} v={e.v} />
                <BotaoSeda
                  contorno
                  titulo="Retirar da previsão"
                  disabled={salvando}
                  onPress={() => void salvar({ ...plano, entradas: plano.entradas.filter((_, j) => i !== j) })}
                />
              </View>
            ))}
            <Campo rotulo="Origem" value={nome} onChangeText={nomear} maxLength={60} placeholder="Ex. Trabalho extra" />
            <Campo
              rotulo="Valor (R$)"
              value={extra}
              onChangeText={preencher}
              mascara="decimal"
              erro={extra && (!entrada || entrada < 0) ? 'Informe um valor positivo.' : null}
            />
            <Text style={nota}>Recebimento em {data(quando)}</Text>
            <CalendarioDia hoje={hoje} valor={quando} aoEscolher={marcar} />
            {(!dataOk || duplicada) && (
              <Text style={[s.nota, { color: cores.erro }]}>
                {duplicada ? 'Esta entrada já está prevista.' : 'Escolha uma data futura em até 365 dias.'}
              </Text>
            )}
            <BotaoSeda
              titulo="Adicionar à previsão"
              enviando={salvando}
              disabled={!dataOk || !nome.trim() || !entrada || entrada < 0 || duplicada}
              onPress={async () => {
                if (
                  entrada &&
                  (await salvar({
                    ...plano,
                    entradas: [...plano.entradas, { dia: quando, nome: nome.trim(), v: entrada }].sort((a, b) => a.dia.localeCompare(b.dia)),
                  }))
                ) {
                  nomear('');
                  preencher('');
                  escolherDia(quando);
                  escolher('data');
                  abrir('');
                }
              }}
            />
          </>
        )}
        {erro ? <Text style={[s.nota, { color: cores.erro }]}>{erro}</Text> : null}
      </CartaoVidro>
      {implicitas && !plano.diaRenda && (
        <Text style={[s.nota, { color: cores.alerta }]}>Sua renda mensal está fora da previsão. Informe o dia do salário em Saldo.</Text>
      )}
      {margem && atual.dia === hoje && (
        <CartaoVidro>
          <Text style={nota}>Margem estimada para gastar hoje · 90 dias</Text>
          <Text style={[s.numero, { color: margem.menor < plano.reserva ? cores.erro : cores.texto }]}>
            {valor(Math.max(0, margem.menor - plano.reserva))}
          </Text>
          <Text style={nota}>
            Menor saldo de {valor(margem.menor)} em {data(margem.diaMenor)}. Reserva de {valor(plano.reserva)}.
          </Text>
          <LinhaRecolhida titulo="Posso comprar?" aberta={aba === 'compra'} aoTocar={() => alternar('compra')} />
          {aba === 'compra' && <Simulador hoje={hoje} banco={banco} plano={plano} movs={movs} parcial={!!previsao.semValor} />}
        </CartaoVidro>
      )}
      <AbasSeda
        rotulo="Prazo da previsão"
        opcoes={[
          ['7', '7 dias'],
          ['30', '30 dias'],
          ['90', '90 dias'],
          ['data', 'Outra data'],
        ]}
        valor={prazo}
        aoMudar={escolher}
      />
      {prazo === 'data' && <CalendarioDia hoje={hoje} valor={dia} aoEscolher={escolherDia} />}
      {!valido && <Text style={[s.nota, { color: cores.erro }]}>Escolha uma data entre amanhã e {data(somarDias(hoje, 365))}.</Text>}
      {r && atual.dia === hoje && (
        <>
          <CartaoVidro>
            <Text style={nota}>Saldo previsto em {data(fim)}</Text>
            <Text accessibilityLiveRegion="polite" style={[s.numero, { color: r.saldo < 0 ? cores.erro : cores.texto }]}>
              {valor(r.saldo)}
            </Text>
            <Text style={[s.nota, { color: r.menor < 0 ? cores.erro : cores.alerta }]}>
              Menor saldo de {valor(r.menor)} em {curto(r.diaMenor)}
            </Text>
            <Grafico r={r} />
            <DivisorSeda />
            <Linha titulo="Entradas previstas" v={r.entradas} />
            <Linha titulo="Saídas previstas" v={-r.gastos} />
            <DivisorSeda />
            <Linha titulo="Resultado do período" v={r.resultado} />
          </CartaoVidro>
          {previsao.semValor > 0 && (
            <Text style={[s.nota, { color: cores.alerta }]}>Previsão parcial. Contas sem valor ou cotação ficaram fora do cálculo.</Text>
          )}
          {previsao.estimativa && <Text style={nota}>Algumas saídas usam valores estimados.</Text>}
          {!r.entradas && <Text style={[s.nota, { color: cores.alerta }]}>Nenhuma entrada com data neste período. Confira os dias em Sua renda.</Text>}
          <Text style={[s.txt, { color: cores.texto }]}>Como fica mês a mês</Text>
          <CartaoVidro>
            {r.meses.map((grupo, i) => (
              <Mes key={grupo.mes} grupo={grupo} ate={i === r.meses.length - 1 ? fim : undefined} />
            ))}
          </CartaoVidro>
          <Text style={nota}>
            Entram a renda fixa com dia definido e as previsões avulsas. Receitas sem data ficam de fora. Contas atrasadas entram hoje. No mesmo dia, as
            contas vêm antes da renda. Confira os gastos ainda não cadastrados.
          </Text>
        </>
      )}
    </View>
  );
}

function Local({ eu, casa }: { eu: string; casa: string }) {
  const chave = chavePrevisao(eu, casa);
  const { cores } = useSeda();
  const [base, carregar] = useState<PlanoLocal | null>(null);
  const [erro, falha] = useState(false);
  useEffect(() => {
    let ativo = true;
    ler(chave, vazio, true)
      .then((v) => {
        if (ativo) carregar(v);
      })
      .catch(() => {
        if (ativo) falha(true);
      });
    return () => {
      ativo = false;
    };
  }, [chave]);
  if (!base)
    return (
      <Text style={[s.nota, { color: cores.texto }]}>{erro ? 'Não foi possível ler a previsão. Feche e tente novamente.' : 'Abrindo previsão…'}</Text>
    );
  return <Previsao hoje={hojeStr()} eu={eu} chave={chave} base={base} />;
}
export function JanelaPrevisao({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { eu, casaId } = useDados();
  return (
    <JanelaSeda aberta={aberta} titulo="Quanto vai sobrar?" aoFechar={aoFechar}>
      {aberta && eu && casaId && <Local key={chavePrevisao(eu, casaId)} eu={eu} casa={casaId} />}
    </JanelaSeda>
  );
}
const s = StyleSheet.create({
  grupo: { gap: ESPACO_SEDA[4] },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: ESPACO_SEDA[2],
    paddingVertical: ESPACO_SEDA[2],
    flexWrap: 'wrap',
  },
  flex: { flexGrow: 1, flexShrink: 1 },

  nota: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(20) },
  numero: { fontFamily: FONTE.media, fontSize: tam(32) },
  txt: { fontFamily: FONTE.media, fontSize: tam(16) },
});
