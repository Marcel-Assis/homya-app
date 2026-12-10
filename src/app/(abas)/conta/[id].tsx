/* Uma conta, página dedicada (Gus, 25/10; Mobills e Organizze), em /conta/[id]?mes=AAAA-MM-01 (abre por Finanças, Plano e Hoje): a capa com quanto é este mês, quando vence e se está paga;
   Este mês (pagar, as partes da dividida, o Pix ou o código, o que dá para mudar) e Histórico (cada pagamento dos últimos 3 meses,
   com quem pagou e se foi em dia; ★ Homya Plus: quanto variou no ano, a média e o total). Mudar a conta abre a janela (Editar). */
import { BotaoLevarParaCasa } from '@/components/casa/LevarParaCasa';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarDays, Check, Circle, CircleCheck, Eye, FileText, Repeat, Tag, Trash2, User } from 'lucide-react-native';

import { Barras, Bloco, Blocos, Botao, Grupo, Linha, LinhaItem, Segmentado, Texto, Troca, Vazio, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { LinhaPlus, PreviaPlus, useTravas } from '@/components/eu/Plus';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { CapaNumero, Maiuscula, mesCurto } from '@/components/dinheiro/Paginas';
import { CodigoParaPagar } from '@/components/dinheiro/Dividir';
import { JanelaConta, JanelaPagar } from '@/components/dinheiro/Janelas';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { ehDividida, MOEDAS, pagamentoDe, paga, pagaNumToque, partesDaConta, valorDoMes } from '@/dados/regras/dinheiro';
import { pagamentosQueContam } from '@/dados/regras/guardar';
import { textoVenceu, vencimento } from '@/dados/regras/hoje';
import { anoDaConta, historicoDaConta } from '@/dados/regras/paginasDinheiro';
import { brl, curto, hojeStr, mesChave, nomeMes, somarDias, somarMeses } from '@/lib/datas';
import { porItem } from '@/lib/porItem';

type Secao = 'mes' | 'historico';
const REPETE = (c: { recurring: boolean; yearly?: boolean | null; installments: number | null }) =>
  !c.recurring ? 'Só uma vez' : c.installments ? `${c.installments} parcelas` : c.yearly ? 'Todo ano' : 'Todo mês';

function PaginaConta() {
  /* mes: o mês que a página abre (a atrasada do mês passado, vinda do Hoje ou de Finanças); sem ele, o de agora */
  const { id, mes, de } = useLocalSearchParams<{ id: string; mes?: string; de?: string }>();
  /* aberta pelo Hoje: o voltar diz Hoje e a aba Hoje fica acesa, como na página do hábito */
  const deHoje = de === 'hoje';
  const voltar: [string, '/' | '/financas'] = deHoje ? ['Hoje', '/'] : ['Finanças', '/financas'];
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const { pagarMes, despagar, tirarConta } = useDinheiro();
  const { graficos, histDesde } = useTravas();
  const aviso = useAviso();
  const router = useRouter();
  const hoje = hojeStr(),
    k = mes && /^\d{4}-\d{2}-01$/.test(mes) && mes <= mesChave() ? mes : mesChave();
  const [sec, setSec] = useState<Secao>('mes');
  const [editar, setEditar] = useState(false);
  const [pagar, setPagar] = useState(false);
  const c = dados.contas.find(x => x.id === id) ?? null;
  const ps = useMemo(() => pagamentosQueContam(dados.pagamentos, dados.pagamentosHarmonia), [dados.pagamentos, dados.pagamentosHarmonia]);
  const H = useMemo(() => (c ? historicoDaConta(c, ps, dados.partes, mesChave(), hoje, 12) : []), [c, ps, dados.partes, hoje]);
  const dep = dados.membros.find(m => m.user_id === eu)?.role === 'dependent';
  const varios = dados.membros.length > 1;
  const nome = (u: string | null) => (!u ? 'alguém' : u === eu ? 'você' : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'alguém'));

  if (!c)
    return (
      <Tela titulo="Conta" voltar={voltar} aba={deHoje ? 'index' : 'financas'}>
        <Vazio icone={FileText} titulo="Esta conta não existe mais" mya texto="Ela foi excluída. As outras contas continuam em Finanças." botao={{ titulo: 'Voltar para Finanças', aoTocar: () => router.navigate('/financas') }} />
      </Tela>
    );

  const a = valorDoMes(c, k, d.pagamentos, d.gastos, hoje, d.cotacao);
  const p = pagamentoDe(c, k, d.pagamentos);
  const venc = vencimento(c, k),
    pagou = paga(p),
    atrasada = !pagou && venc < hoje;
  const doMes = H.find(x => x.k === k);
  const vale = !!doMes; // a conta vale neste mês (a de outro mês, a encerrada, mostra só o histórico)
  const quando = venc === hoje ? 'vence hoje' : venc === somarDias(hoje, 1) ? 'vence amanhã' : atrasada ? textoVenceu(venc, hoje) : `vence dia ${+venc.slice(8)}`;
  const capa = !vale
    ? { rotulo: c.title, numero: c.amount != null ? brl(Number(c.amount)) : '—', frase: `Não vence em ${nomeMes(k)}` }
    : pagou
      ? { rotulo: `${Maiuscula(nomeMes(k))} · paga`, numero: brl(Number(p!.amount)), frase: `Paga por ${nome(p!.paid_by)}${p!.paid_on ? ` em ${curto(p!.paid_on)}` : ''}` }
      : {
          rotulo: `${Maiuscula(nomeMes(k))} · ${atrasada ? 'atrasada' : 'falta pagar'}`,
          numero: a.nada ? 'Sem valor' : `${a.est ? '~' : ''}${brl(a.v)}`,
          frase: `${Maiuscula(quando)}${a.est && !a.nada ? ' · valor de costume' : a.nada ? ' · anote quando chegar' : ''}`,
        };
  const sr = vale && ehDividida(c) && varios ? partesDaConta(c, k, a.v, d) : null;

  const tocarPagar = () => {
    if (pagou) return aviso(`${c.title}: pagamento desfeito`, { desfazer: despagar(p!) });
    if (!pagaNumToque(c, a) || p) return setPagar(true);
    aviso(`${c.title}: paga`, { desfazer: pagarMes(c, k, a.v) });
  };
  const excluir = () => {
    const r = tirarConta(c);
    router.back();
    aviso(r.encerrou ? `${c.title} encerrada: some dos próximos meses` : `${c.title} excluída`, { desfazer: r.desfazer });
  };

  /* o histórico: só o mês atual no Grátis; no Plus, o ano */
  const livres = H.filter(x => !histDesde || x.k >= histDesde);
  const ANO = anoDaConta(H);
  const mostra = graficos ? livres : H;

  return (
    <Tela
      titulo={c.title}
      voltar={voltar}
      aba={deHoje ? 'index' : 'financas'}
      direita={
        dep ? undefined : (
          <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${c.title}`} onPress={() => setEditar(true)} className="min-h-toque justify-center px-2">
            <Texto className="font-media text-primary">Editar</Texto>
          </Pressable>
        )
      }>
      <CapaNumero {...capa} />
      {vale && !dep ? (
        <Botao
          titulo={pagou ? 'Desfazer o pagamento' : sr ? 'Pagar a minha parte' : 'Pagar'}
          tipo={pagou ? 'contorno' : undefined}
          icone={pagou ? undefined : Check}
          className="mb-5"
          onPress={tocarPagar}
        />
      ) : null}
      <View className="mb-5">
        <Segmentado<Secao>
          rotulo="O que ver"
          opcoes={[
            ['mes', k === mesChave() ? 'Este mês' : Maiuscula(nomeMes(k))],
            ['historico', 'Histórico'],
          ]}
          valor={sec}
          aoMudar={setSec}
        />
      </View>
      <Troca chave={sec}>
        {sec === 'mes' ? (
          <>
            {sr ? (
              <Grupo rotulo="Quem paga quanto" nota={sr.falta > 0 ? `Falta ${brl(sr.falta)} para fechar a conta.` : 'A conta está paga.'}>
                {sr.linhas.map(x => (
                  <LinhaItem
                    key={x.u}
                    icone={User}
                    titulo={Maiuscula(nome(x.u))}
                    detalhe={[x.deve == null ? 'ainda não disse a parte' : x.falta != null && x.falta <= 0 ? 'pagou' : `falta ${brl(x.falta ?? 0)}`]}
                    estado={x.falta != null && x.falta > 0 && atrasada ? 'atrasado' : 'normal'}
                    direita={x.deve == null ? brl(x.pagou) : brl(x.deve)}
                  />
                ))}
              </Grupo>
            ) : null}
            {c.pay_code ? (
              <View className="mb-6">
                <CodigoParaPagar codigo={c.pay_code} />
              </View>
            ) : null}
            <Grupo rotulo="A conta" nota={dep ? undefined : 'Toque para mudar o valor, o dia, a divisão ou a moeda.'}>
              <Linha
                titulo="Valor"
                icone={FileText}
                valor={c.variable ? (c.amount != null ? `cerca de ${brl(Number(c.amount))}` : 'muda todo mês') : c.amount != null ? (c.currency ? `${MOEDAS[c.currency] ?? c.currency} ${Number(c.amount).toFixed(2).replace('.', ',')}` : brl(Number(c.amount))) : '—'}
                aoTocar={dep ? undefined : () => setEditar(true)}
              />
              <Linha titulo="Vence" icone={CalendarDays} valor={`dia ${c.due_day}`} aoTocar={dep ? undefined : () => setEditar(true)} />
              <Linha titulo="Repete" icone={Repeat} valor={REPETE(c)} aoTocar={dep ? undefined : () => setEditar(true)} />
              {varios ? (
                <Linha
                  titulo="Quem vê"
                  icone={Eye}
                  valor={c.private ? 'Só eu' : ehDividida(c) ? 'A casa · dividida' : c.assigned_to ? `A casa · ${nome(c.assigned_to)} paga` : 'A casa'}
                  aoTocar={dep ? undefined : () => setEditar(true)}
                />
              ) : null}
              {c.category ? <Linha titulo="Tipo" icone={Tag} valor={c.category} aoTocar={dep ? undefined : () => setEditar(true)} /> : null}
            </Grupo>
            {/* levar para outra casa onde a pessoa também mora (v209, Gus 10/12/2026) */}
            {dep ? null : <BotaoLevarParaCasa tipo="conta" id={c.id} titulo={c.title} podeMover={c.created_by === eu} aoMover={() => router.back()} />}
            {dep ? null : <Botao titulo={c.category === 'Guardar' ? 'Encerrar a conta' : 'Excluir a conta'} tipo="perigo" icone={Trash2} onPress={excluir} />}
          </>
        ) : (
          <>
            {mostra.length ? (
              <Grupo rotulo={graficos && histDesde ? `Em ${nomeMes(histDesde)}` : 'Pagamentos'}>
                {mostra.map(x => (
                  <LinhaItem
                    key={x.k}
                    titulo={`${Maiuscula(nomeMes(x.k))}${x.k.slice(0, 4) !== k.slice(0, 4) ? ` de ${x.k.slice(0, 4)}` : ''}`}
                    icone={x.paga ? CircleCheck : Circle}
                    detalhe={
                      x.paga
                        ? [varios ? `paga por ${nome(x.quem)}` : 'paga', x.emDia === false ? `atrasada, em ${curto(x.dia!)}` : x.dia ? `em ${curto(x.dia)}` : ''].filter(Boolean)
                        : [x.emDia === false ? `não paga, venceu ${curto(x.venc)}` : `vence ${curto(x.venc)}`, x.parcial ? `${brl(x.parcial)} das partes` : ''].filter(Boolean)
                    }
                    estado={!x.paga && x.emDia === false ? 'atrasado' : 'normal'}
                    direita={x.v != null ? brl(x.v) : '—'}
                  />
                ))}
              </Grupo>
            ) : (
              <Vazio icone={FileText} titulo="Nenhum mês ainda" texto="Quando a conta for paga, cada mês aparece aqui com quem pagou e se foi em dia." />
            )}
            {graficos && H.some(x => histDesde && x.k < histDesde) ? <LinhaPlus titulo="Meses anteriores no Homya Plus" motivo={FRASE_HISTORICO} /> : null}
            {ANO ? (
              <PreviaPlus titulo="Quanto a conta variou no Homya Plus" motivo="O gráfico do ano, a média e o total são do Homya Plus.">
                <Grupo brilho rotulo="Quanto variou">
                  <View className="px-4 py-4">
                    <Barras
                      rotulo={`${c.title} nos últimos meses`}
                      aviso="Toque numa barra para ver o mês."
                      media={ANO.n > 1 ? ANO.media : undefined}
                      itens={Array.from({ length: 12 }, (_, i) => somarMeses(k, i - 11))
                        .filter(m => m >= (H[H.length - 1]?.k ?? k))
                        .map(m => {
                          const x = H.find(y => y.k === m);
                          const v = x?.paga ? (x.v ?? 0) : 0;
                          return { rotulo: mesCurto(m), v, dica: `${Maiuscula(nomeMes(m))}: ${x?.paga ? brl(v) : 'não paga'}` };
                        })}
                    />
                  </View>
                </Grupo>
                <Blocos>
                  <Bloco className="w-[48.25%]" rotulo="Média" valor={brl(ANO.media)} detalhe={`${ANO.n} ${ANO.n === 1 ? 'mês pago' : 'meses pagos'}`} />
                  <Bloco className="w-[48.25%]" rotulo="No total" valor={brl(ANO.total)} detalhe={ANO.menor !== ANO.maior ? `de ${brl(ANO.menor)} a ${brl(ANO.maior)}` : 'sempre igual'} />
                </Blocos>
              </PreviaPlus>
            ) : null}
          </>
        )}
      </Troca>

      <JanelaConta aberta={editar} conta={c} mes={k} aoFechar={() => setEditar(false)} />
      <JanelaPagar alvo={pagar ? { c, k } : null} aoFechar={() => setPagar(false)} aoAbrirConta={() => setEditar(true)} />
    </Tela>
  );
}

export default porItem(PaginaConta, 'id');
