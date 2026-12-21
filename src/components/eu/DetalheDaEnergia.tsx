/* O estado da Mya explicado, em Sua Mya (Gus 21/12/2026: "detalhar melhor o estado da Mya", print 3-energia aprovado): o que deu energia
   hoje (as mesmas contas da Energia, separadas), o que falta para ela ficar radiante (a tarefa com o check ali mesmo, com Desfazer) e
   a régua dos estados com o de agora marcado. Nada de número novo: tudo já era contado. Cores só por token da Seda. */
import type { LucideIcon } from 'lucide-react-native';
import { CircleCheck, Droplet, Receipt, ShoppingBasket, Moon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { CartaoVidro, DivisorSeda, LinhaAgenda, useAviso } from '@/components/ui';
import { Mya } from '@/components/ui/mya';
import { useConcluirTarefa } from '@/components/tarefas/LinhaBloco';
import { useHojeDoDia } from '@/components/hoje/useHojeDoDia';
import { useDados } from '@/dados/dados';
import { useFinancas } from '@/dados/perfil';
import { contasPagasHoje } from '@/dados/regras/hoje-mais';
import { NOME_DO_HUMOR, partesDaEnergia, REGUA_DA_MYA, type HumorMya } from '@/dados/regras/energiaMya';
import { colunaDaHora } from '@/dados/regras/hojeSeda';
import { hojeStr } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

function Linha({ icone: Ic, titulo, detalhe, valor }: { icone: LucideIcon; titulo: string; detalhe?: string; valor: number }) {
  const { cores } = useSeda();
  return (
    <View style={s.linha} accessible accessibilityLabel={`${titulo}${detalhe ? `, ${detalhe}` : ''}: ${valor}`}>
      <Ic color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
      <View style={s.linhaTexto}>
        <Text style={[s.titulo, { color: cores.texto }]}>{titulo}</Text>
        {detalhe ? (
          <Text style={[s.detalhe, { color: cores['texto-suave'] }]} numberOfLines={1}>
            {detalhe}
          </Text>
        ) : null}
      </View>
      <Text style={[s.valor, { color: cores['texto-suave'] }]}>{valor}</Text>
    </View>
  );
}

export function DetalheDaEnergia({ humor, falta }: { humor: HumorMya; falta: number }) {
  const { cores } = useSeda();
  const { dados, eu } = useDados();
  const { h, R } = useHojeDoDia();
  const comContas = useFinancas();
  const concluir = useConcluirTarefa();
  const aviso = useAviso();
  if (!eu || !R) return null;
  const dia = hojeStr();
  const p = partesDaEnergia({
    eu, hoje: dia, habitos: dados.habitos, entradas: dados.entradas, idas: dados.idas, pagamentos: dados.pagamentos,
    pagasDoDia: comContas ? contasPagasHoje(dados.contas, dados.pagamentos, eu, dia) : 0, feitasNoDia: R.feitas,
  });
  /* o que falta: as tarefas do Seu dia que ainda estão abertas, até o que falta para encher */
  const faltam = falta > 0 && h ? h.itens.filter(i => i.tipo === 'tarefa').slice(0, Math.min(3, falta)) : [];
  return (
    <>
      <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>O que deu energia hoje</Text>
      <CartaoVidro>
        <Linha icone={CircleCheck} titulo="Do seu dia" detalhe="tarefas e contas de hoje" valor={p.doDia} />
        <DivisorSeda />
        <Linha icone={Droplet} titulo="Hábitos anotados" detalhe={p.habitos.join(', ') || undefined} valor={p.habitos.length} />
        <DivisorSeda />
        <Linha icone={ShoppingBasket} titulo="Compras registradas" valor={p.compras} />
        <DivisorSeda />
        <Linha icone={Receipt} titulo="Contas pagas antes de vencer" valor={p.contas} />
      </CartaoVidro>

      {faltam.length ? (
        <>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Falta para ela ficar radiante</Text>
          <CartaoVidro>
            {faltam.map((i, k) => {
              const col = colunaDaHora(i.hora);
              return (
                <View key={i.id}>
                  {k ? <DivisorSeda /> : null}
                  <LinhaAgenda
                    semana={col.semana}
                    dia={col.dia}
                    categoria="cat-limpeza"
                    nome={i.titulo}
                    feito={false}
                    aoMarcar={
                      i.tipo === 'tarefa'
                        ? () => {
                            const { desfazer } = concluir(i.t);
                            aviso(`${i.titulo}: feito`, { desfazer });
                          }
                        : undefined
                    }
                  />
                </View>
              );
            })}
          </CartaoVidro>
        </>
      ) : null}

      <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Como a Mya fica</Text>
      <CartaoVidro>
        {REGUA_DA_MYA.map((r, k) => {
          const agora = r.humor === humor;
          return (
            <View key={r.humor}>
              {k ? <DivisorSeda /> : null}
              <View style={s.linha} accessible accessibilityLabel={`${NOME_DO_HUMOR[r.humor]}: ${r.quando}${agora ? '. É como ela está agora' : ''}`}>
                <View style={[s.bolinha, !agora && s.apagada]} pointerEvents="none">
                  {r.humor === 'dormindo' ? <Moon color={cores['texto-suave']} size={tam(20)} strokeWidth={2} /> : <Mya tamanho={tam(26)} parada humor={r.humor} momento="esperando" />}
                </View>
                <View style={s.linhaTexto}>
                  <Text style={[s.titulo, { color: cores.texto }, agora && s.agora]}>{`${NOME_DO_HUMOR[r.humor]}${agora ? ' · agora' : ''}`}</Text>
                  <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{r.quando}</Text>
                </View>
              </View>
            </View>
          );
        })}
      </CartaoVidro>
    </>
  );
}

const s = StyleSheet.create({
  rotulo: { fontSize: tam(14), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[4], marginBottom: ESPACO_SEDA[2], marginLeft: ESPACO_SEDA[1] },
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque, paddingVertical: tam(6) },
  linhaTexto: { flex: 1 },
  titulo: { fontSize: tam(16), fontFamily: FONTE.regular },
  agora: { fontFamily: FONTE.media },
  detalhe: { fontSize: tam(13), fontFamily: FONTE.regular },
  valor: { fontSize: tam(15), fontFamily: FONTE.regular },
  bolinha: { width: tam(26), alignItems: 'center' },
  apagada: { opacity: 0.55 },
});
