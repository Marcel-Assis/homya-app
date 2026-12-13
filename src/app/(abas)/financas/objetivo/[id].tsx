/* Um objetivo de juntar dinheiro ou de quitar dívida, página dedicada (Gus, 25/10; YNAB e Mobills): a capa com quanto já tem de
   quanto e a data; Guardar (Guardei · Tirei ou Paguei, quanto por mês para chegar na data, quem pôs quanto) e Histórico (cada
   lançamento do mês atual; ★ Homya Plus: os de antes, o saldo mês a mês, quando chega e simular outro valor por mês). */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarDays, CreditCard, PiggyBank, Plus, Target } from 'lucide-react-native';

import { Barra, Barras, Bloco, Blocos, Botao, Campo, Grupo, Linha, Segmentado, Texto, Troca, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { LinhaPlus, PreviaPlus, useTravas } from '@/components/eu/Plus';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { CapaNumero, Maiuscula, mesCurto } from '@/components/dinheiro/Paginas';
import { JanelaEditarObjetivo, JanelaLancar, Lancamentos, SemLancamentos, useGuardar } from '@/components/dinheiro/Guardar';
import { useDados } from '@/dados/dados';
import { lerValor } from '@/dados/regras/compras';
import { centavos } from '@/dados/regras/partes';
import { podeLancar, ritmo } from '@/dados/regras/guardar';
import { MESES_LIVRES, quandoChega, saldoPorMes } from '@/dados/regras/paginasDinheiro';
import { brl, diasEntre, hojeStr, mesChave, nomeMes, somarMeses } from '@/lib/datas';
import { porItem } from '@/lib/porItem';

type Secao = 'guardar' | 'historico';
const mesEAno = (k: string, hoje: string) => `${nomeMes(k)}${k.slice(0, 4) !== hoje.slice(0, 4) ? ` de ${k.slice(0, 4)}` : ''}`;

function PaginaObjetivo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { dados, eu } = useDados();
  const { prog } = useGuardar('tudo');
  const { graficos, histDesde } = useTravas();
  const router = useRouter();
  const hoje = hojeStr(),
    k = mesChave();
  const [sec, setSec] = useState<Secao>('guardar');
  const [lancar, setLancar] = useState<'in' | 'out' | null>(null);
  const [editar, setEditar] = useState(false);
  const [simula, setSimula] = useState('');
  const g = dados.objetivos.find(x => x.id === id) ?? null;
  const P = useMemo(() => (g ? prog(g) : null), [g, prog]);

  if (!g || !P)
    return (
      <Tela titulo="Objetivo" voltar={['Finanças', '/financas']} aba="financas">
        <Vazio icone={PiggyBank} titulo="Este objetivo não existe mais" mya texto="Ele foi excluído. Os outros continuam em Finanças." botao={{ titulo: 'Voltar para Finanças', aoTocar: () => router.navigate('/financas') }} />
      </Tela>
    );

  const divida = g.kind === 'debt',
    pode = podeLancar(g, eu ?? '', dados.membros),
    dono = g.created_by === eu;
  const r = ritmo(g, P, hoje);
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  /* para baixo, como na lista de Objetivos e na porta de Finanças (23,75% era 24% aqui e 23% lá) */
  const pct = Math.floor(P.pct * 100);
  const capa = {
    rotulo: divida ? 'Pago até agora' : 'Juntado até agora',
    numero: brl(P.tem),
    frase: `${pct}% de ${brl(P.alvo)}${g.due ? ` · até ${Number(g.due.slice(8))} de ${mesEAno(g.due.slice(0, 8) + '01', hoje)}` : ''}`,
  };
  /* quanto por mês para chegar na data */
  const meses = g.due && g.due > hoje ? Math.max(1, Math.round(diasEntre(hoje, g.due) / 30.4)) : 0;
  const porMes = meses && P.resta > 0 ? centavos(P.resta / meses) : null;
  const total = P.por.reduce((s, x) => s + Math.max(0, x.v), 0);
  const mostraPor = P.por.length > 1 || (P.por.length === 1 && (g.contrib !== 'me' || P.por[0].uid !== g.created_by));

  /* o histórico livre: o mês atual (no Grátis) */
  const desde = histDesde ?? somarMeses(k, -MESES_LIVRES);
  const recentes = P.log.filter(x => x.dia >= desde);
  const simulado = lerValor(simula);
  const chega = quandoChega(P.resta, P.log, k, typeof simulado === 'number' && simulado > 0 ? simulado : null);

  return (
    <Tela
      titulo={g.title}
      voltar={['Finanças', '/financas']}
      aba="financas"
      direita={
        dono ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${g.title}`} onPress={() => setEditar(true)} className="min-h-toque justify-center px-2">
            <Texto className="font-media text-primary">Editar</Texto>
          </Pressable>
        ) : undefined
      }>
      <CapaNumero {...capa} />
      <View className="mb-4">
        <Barra pct={P.pct} rotulo={`${pct}% de ${brl(P.alvo)}`} />
      </View>
      {pode ? (
        <View className="mb-5 flex-row gap-2">
          <Botao titulo={divida ? 'Paguei' : 'Guardei'} icone={Plus} className="flex-1" onPress={() => setLancar('in')} />
          {divida ? null : <Botao titulo="Tirei" tipo="contorno" className="flex-1" onPress={() => setLancar('out')} />}
        </View>
      ) : null}
      <View className="mb-5">
        <Segmentado<Secao>
          rotulo="O que ver"
          opcoes={[
            ['guardar', divida ? 'Pagar' : 'Guardar'],
            ['historico', 'Histórico'],
          ]}
          valor={sec}
          aoMudar={setSec}
        />
      </View>
      <Troca chave={sec}>
        {sec === 'guardar' ? (
          <>
            <Grupo
              rotulo="Para chegar lá"
              nota={P.conta ? `Sobe sozinho quando a conta “${P.conta.title}” é paga em Finanças.` : r ? r.frase : P.pct >= 1 ? (divida ? 'Dívida quitada!' : 'Objetivo batido!') : undefined}>
              <Linha titulo="Falta" icone={Target} valor={P.resta > 0 ? brl(P.resta) : divida ? 'quitada' : 'batido'} />
              <Linha
                titulo="Data"
                icone={CalendarDays}
                valor={g.due ? `${Number(g.due.slice(8))} de ${mesEAno(g.due.slice(0, 8) + '01', hoje)}` : 'Sem data'}
                aoTocar={dono ? () => setEditar(true) : undefined}
              />
              {porMes ? <Linha titulo="Por mês até lá" icone={divida ? CreditCard : PiggyBank} valor={brl(porMes)} /> : null}
            </Grupo>
            {mostraPor ? (
              <Grupo rotulo="Quem pôs">
                {P.por.map(x => (
                  <Linha key={x.uid} titulo={nome(x.uid)} valor={`${brl(x.v)} · ${total ? Math.round((Math.max(0, x.v) / total) * 100) : 0}%`} />
                ))}
              </Grupo>
            ) : null}
          </>
        ) : (
          <>
            {(graficos ? recentes : P.log).length ? (
              <Lancamentos g={g} log={graficos ? recentes : P.log} rotulo={graficos ? `Em ${nomeMes(desde)}` : 'Todos os valores'} />
            ) : P.log.length ? (
              <Vazio icone={divida ? CreditCard : PiggyBank} titulo={`Nada em ${nomeMes(desde)}`} texto={divida ? 'Nenhum pagamento neste mês ainda.' : 'Nada guardado neste mês ainda.'} />
            ) : (
              <SemLancamentos g={g} />
            )}
            {graficos && P.log.some(x => x.dia < desde) ? <LinhaPlus titulo="Meses anteriores no Homya Plus" motivo={FRASE_HISTORICO} /> : null}
            {P.log.length ? (
              <PreviaPlus titulo="O saldo e a previsão no Homya Plus" motivo="O saldo mês a mês, quando o objetivo chega e simular outro valor por mês são do Homya Plus.">
                <Grupo brilho rotulo="Saldo mês a mês">
                  <View className="px-4 py-4">
                    <Barras
                      rotulo={`${g.title}: o saldo no fim de cada mês`}
                      aviso="Toque numa barra para ver o mês."
                      alvo={P.alvo || undefined}
                      itens={saldoPorMes(P.log, k, 6).map(x => ({ rotulo: mesCurto(x.k), v: Math.max(0, x.v), dica: `${Maiuscula(nomeMes(x.k))}: ${brl(x.v)}` }))}
                    />
                  </View>
                </Grupo>
                {P.resta > 0 ? (
                  <>
                    <Blocos>
                      <Bloco
                        className="w-[48.25%]"
                        rotulo="Chega em"
                        valor={chega ? Maiuscula(mesEAno(chega.k, hoje)) : '—'}
                        detalhe={chega ? `${brl(chega.porMes)} por mês` : 'nada anotado nos últimos 3 meses'}
                      />
                      <Bloco className="w-[48.25%]" rotulo="Falta" valor={brl(P.resta)} detalhe={g.due ? `data: ${mesEAno(g.due.slice(0, 8) + '01', hoje)}` : 'sem data'} />
                    </Blocos>
                    <Campo
                      rotulo={divida ? 'Simular: se pagar por mês (R$)' : 'Simular: se guardar por mês (R$)'}
                      value={simula}
                      onChangeText={setSimula}
                      mascara="decimal"
                      placeholder={chega ? chega.porMes.toFixed(2).replace('.', ',') : '200,00'}
                    />
                  </>
                ) : null}
              </PreviaPlus>
            ) : null}
          </>
        )}
      </Troca>

      <JanelaLancar g={g} m={lancar} aoFechar={() => setLancar(null)} />
      <JanelaEditarObjetivo g={g} aberta={editar} aoFechar={() => setEditar(false)} aoExcluir={() => router.back()} />
    </Tela>
  );
}

export default porItem(PaginaObjetivo, 'id');
