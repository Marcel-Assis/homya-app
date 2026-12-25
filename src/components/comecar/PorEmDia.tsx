/* "Pôr em dia" de cada área para quem volta depois de um tempo (Gus 25/12/2026: "parei de usar por um tempo, agora preciso atualizar o
   app com a minha vida atual"; prints 5-voltar-por-area, aprovados 04:48Z). O mesmo molde pulável do Montar: Finanças pergunta se as
   contas que passaram foram pagas (Paguei marca no mês dela, sem virar gasto de hoje; Cancelei encerra a conta), Casa pergunta se as
   tarefas paradas ainda fazem sentido (as que repetem recomeçam de hoje, sem atraso) e Compras limpa a lista esquecida. Cada toque grava
   na hora com Desfazer; a linha resolvida sai da folha. As regras do que ficou velho moram em dados/regras/comecar.ts. */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { BotaoSeda, JanelaSeda, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { useDinheiro } from '@/dados/dinheiro';
import { coisaVelha, dataAoRecomecar, nomeDosMeses, velhaDaArea, type Area, type ContaQuePassou } from '@/dados/regras/comecar';
import { valorDoMes } from '@/dados/regras/dinheiro';
import { vencimento } from '@/dados/regras/hoje';
import { proximaData, rotuloRepetir, regraDe } from '@/dados/regras/tarefas';
import { useTarefas } from '@/dados/tarefas';
import { useVoltou } from '@/dados/voltou';
import { brl, deYmd, hojeStr, mesChave, nomeMes } from '@/lib/datas';

import { Acoes, Caixa, LinhaMarcar, Link, Nota, Pilulas } from './Pecas';

const reais = (v: number) => brl(v).replace(/,00$/, '');
const TITULO: Record<Area, string> = { financas: 'Pôr em dia as Finanças', casa: 'Pôr em dia a Casa', compras: 'Pôr em dia as Compras' };

/* abre sozinha uma vez por volta, na primeira visita à área com coisa velha (quem ficou 14 dias ou mais fora, ou veio pelo cartão
   do Hoje); `abrir` é a linha "Pôr em dia" do alto da área */
export function usePorEmDia(area: Area) {
  const { dados, eu, carregando, doBanco } = useDados();
  const volta = useVoltou(eu);
  const v = coisaVelha(dados, eu ?? '', hojeStr());
  const tem = !!eu && velhaDaArea(v, area);
  const sozinha = !carregando && doBanco && tem && volta.lido && !volta.jaAbriu(area) && (volta.pedida(area) || (volta.dias != null && volta.dias >= 14));
  const [aberta, setAberta] = useState(false);
  useEffect(() => {
    if (!sozinha) return;
    setAberta(true);
    volta.marcarAberta(area);
  }, [sozinha, area, volta]);
  return { aberta, tem, velha: v, abrir: () => setAberta(true), fechar: () => setAberta(false) };
}

export function PorEmDia({ area, aberta, aoFechar }: { area: Area; aberta: boolean; aoFechar: () => void }) {
  if (!aberta) return null;
  return (
    <JanelaSeda aberta titulo={TITULO[area]} aoFechar={aoFechar} fixo={<Link titulo="Pular" aoTocar={aoFechar} rotulo="Pular e ver depois" />}>
      {area === 'financas' ? <ContasQuePassaram aoFechar={aoFechar} /> : area === 'casa' ? <TarefasParadas aoFechar={aoFechar} /> : <ListaEsquecida aoFechar={aoFechar} />}
    </JanelaSeda>
  );
}

/* tudo resolvido: a frase e o botão de fechar */
function Pronto({ frase, aoFechar }: { frase: string; aoFechar: () => void }) {
  return (
    <View>
      <Nota>{frase}</Nota>
      <BotaoSeda titulo="Pronto" onPress={aoFechar} />
    </View>
  );
}

/* ---------- Finanças: as contas que passaram ---------- */
function ContasQuePassaram({ aoFechar }: { aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const { pagarMes, tirarConta } = useDinheiro();
  const aviso = useAviso();
  const router = useRouter();
  const hoje = hojeStr();
  const [deixadas, setDeixadas] = useState<string[]>([]);
  const contas = coisaVelha(dados, eu ?? '', hoje).contas.filter(c => !deixadas.includes(c.id));

  /* o valor de cada mês como Finanças calcula (o lançamento já anotado, o histórico do valor, o último pago da que varia); o mês sem
     valor conhecido não vira zero: a conta abre em Finanças para a pessoa dizer quanto foi (achado do Codex no #543) */
  const valores = (x: ContaQuePassou) => x.meses.map(k => [k, valorDoMes(x.c as Parameters<typeof valorDoMes>[0], k, dados.pagamentos, dados.gastos, hoje)] as const);
  const sabe = (x: ContaQuePassou) => valores(x).every(([, v]) => !v.nada);
  /* paga cada mês na data em que venceu: não vira gasto de hoje */
  const pagar = (x: ContaQuePassou) => valores(x).map(([k, v]) => pagarMes(x.c, k, v.v, true, { dia: vencimento(x.c, k) }));
  const semValor = () => {
    aoFechar();
    router.push('/financas');
  };
  const paguei = (x: ContaQuePassou) => {
    if (!sabe(x)) return semValor();
    const volta = pagar(x);
    aviso(`${x.c.title} paga em ${nomeDosMeses(x.meses)}`, { desfazer: () => volta.forEach(f => f()) });
  };
  const pagueiTodas = () => {
    const certas = contas.filter(sabe);
    const faltam = contas.length - certas.length;
    if (!certas.length) return semValor();
    const volta = certas.flatMap(pagar);
    const feitas = certas.length === 1 ? '1 conta paga nos meses dela' : `${certas.length} contas pagas nos meses delas`;
    aviso(faltam ? `${feitas}. ${faltam === 1 ? '1 ficou' : `${faltam} ficaram`} sem valor: toque nela em Finanças para dizer quanto foi` : feitas, { desfazer: () => volta.forEach(f => f()) });
  };
  const cancelei = (x: ContaQuePassou) => {
    const r = tirarConta(x.c);
    aviso(`${x.c.title} encerrada. O que já foi pago fica no histórico`, { desfazer: r.desfazer });
  };

  if (!contas.length)
    return (
      <View>
        <Nota>As contas que passaram estão em dia. Se algum valor mudou neste mês, toque na conta em Finanças para trocar.</Nota>
        <BotaoSeda titulo="Ver as contas do mês" onPress={() => (aoFechar(), router.push('/financas'))} />
      </View>
    );
  return (
    <View>
      <Nota>Estas já foram pagas? Elas venceram enquanto você estava fora.</Nota>
      <BotaoSeda titulo={contas.length === 1 ? 'Paguei' : 'Paguei todas'} onPress={pagueiTodas} />
      <View style={{ height: 12 }} />
      <Caixa>
        {contas.map(x => {
          const v = x.valor ?? (x.varia ? null : 0);
          return (
            <LinhaMarcar
              key={x.id}
              titulo={x.c.title}
              detalhe={`${nomeDosMeses(x.meses)}${v ? ` · ${reais(v)}` : ''}`}
              marcada={false}
              aoMarcar={() => paguei(x)}
              embaixo={
                <Acoes
                  acoes={[
                    { titulo: 'Paguei', aoTocar: () => paguei(x), principal: true, rotulo: `Paguei ${x.c.title}` },
                    { titulo: 'Não paguei', aoTocar: () => setDeixadas(d => [...d, x.id]), rotulo: `Não paguei ${x.c.title}: segue como atrasada` },
                    { titulo: 'Cancelei', aoTocar: () => cancelei(x), rotulo: `Cancelei ${x.c.title}` },
                  ]}
                />
              }
            />
          );
        })}
      </Caixa>
      <Nota>Paguei marca cada mês como pago no dia em que venceu, sem virar gasto de hoje. Não paguei deixa a conta como atrasada.</Nota>
    </View>
  );
}

/* ---------- Casa: as tarefas paradas ---------- */
function TarefasParadas({ aoFechar }: { aoFechar: () => void }) {
  const { dados, eu, concluir } = useDados();
  const { moverAtrasadas, excluir } = useTarefas();
  const aviso = useAviso();
  const hoje = hojeStr();
  const ts = coisaVelha(dados, eu ?? '', hoje).tarefas;
  const data = (t: (typeof ts)[number]) => dataAoRecomecar(t, hoje, proximaData);
  const recomecar = (t: (typeof ts)[number]) => moverAtrasadas([t], data(t));
  const todas = () => {
    const volta = ts.map(recomecar);
    aviso(ts.length === 1 ? '1 tarefa recomeçou de hoje' : `${ts.length} tarefas recomeçaram de hoje`, { desfazer: () => volta.forEach(f => f()) });
  };
  if (!ts.length) return <Pronto frase="As tarefas estão em dia." aoFechar={aoFechar} />;
  return (
    <View>
      <Nota>Ainda fazem sentido? As que repetem recomeçam de hoje, sem contar atraso.</Nota>
      <BotaoSeda titulo={ts.length === 1 ? 'Recomeçar de hoje' : 'Recomeçar todas de hoje'} onPress={todas} />
      <View style={{ height: 12 }} />
      <Caixa>
        {ts.map(t => {
          const repete = !!t.recurrence_days;
          const parada = `${nomeMes(mesChave(deYmd(t.due_date.slice(0, 10))))}`;
          return (
            <LinhaMarcar
              key={t.id}
              titulo={t.title}
              detalhe={`${repete ? `${rotuloRepetir(t.recurrence_days, regraDe(t))} · ` : 'uma vez · '}parada desde ${t.due_date.slice(8, 10)}/${t.due_date.slice(5, 7)}`}
              marcada={false}
              aoMarcar={() => {
                const d = recomecar(t);
                aviso(`${t.title} recomeçou`, { desfazer: d });
              }}
              embaixo={
                <Acoes
                  acoes={[
                    repete
                      ? { titulo: 'Recomeçar', principal: true, aoTocar: () => aviso(`${t.title} recomeçou`, { desfazer: recomecar(t) }), rotulo: `Recomeçar ${t.title} de hoje` }
                      : { titulo: 'Para hoje', principal: true, aoTocar: () => aviso(`${t.title} ficou para hoje`, { desfazer: recomecar(t) }), rotulo: `${t.title} para hoje` },
                    ...(repete ? [] : [{ titulo: 'Já fiz', aoTocar: () => aviso(`${t.title} feita`, { desfazer: concluir(t) }), rotulo: `Já fiz ${t.title}` }]),
                    { titulo: 'Tirar', aoTocar: () => aviso(`${t.title} saiu`, { desfazer: excluir(t) }), rotulo: `Tirar ${t.title} (era de ${parada})` },
                  ]}
                />
              }
            />
          );
        })}
      </Caixa>
      <Nota>Tirar apaga a tarefa, com Desfazer. O que já foi feito continua no histórico.</Nota>
    </View>
  );
}

/* ---------- Compras: a lista esquecida ---------- */
function ListaEsquecida({ aoFechar }: { aoFechar: () => void }) {
  const { dados } = useDados();
  const { excluir } = useCompras();
  const aviso = useAviso();
  const v = coisaVelha(dados, '', hojeStr());
  const [ficam, setFicam] = useState<string[]>([]);
  if (!v.compras.length) return <Pronto frase="A lista está em dia." aoFechar={aoFechar} />;
  const mes = v.desde ? nomeMes(mesChave(deYmd(v.desde))) : '';
  const tirar = (todos: boolean) => {
    const sai = v.compras.filter(i => todos || !ficam.includes(i.id));
    const volta = sai.map(i => excluir(i));
    aoFechar();
    aviso(sai.length === 1 ? '1 item saiu da lista' : `${sai.length} itens saíram da lista`, { desfazer: () => volta.forEach(f => f()) });
  };
  const n = ficam.length;
  return (
    <View>
      <Nota>{`A lista é de ${mes}. Toque no que ainda falta para manter.`}</Nota>
      <Pilulas rotulo="Itens da lista" opcoes={v.compras.map(i => [i.id, i.title])} marcadas={ficam} aoTocar={id => setFicam(L => (L.includes(id) ? L.filter(x => x !== id) : [...L, id]))} />
      <BotaoSeda titulo={n ? `Manter ${n} e tirar o resto` : 'Tirar todos'} onPress={() => tirar(false)} />
      {n ? <Link titulo="Limpar a lista toda" aoTocar={() => tirar(true)} /> : null}
      <Nota>Os itens tirados continuam no histórico de compras e no ritmo de cada um.</Nota>
    </View>
  );
}
