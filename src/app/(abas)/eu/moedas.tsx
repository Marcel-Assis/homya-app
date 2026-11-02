/* Recompensas › Como ganhar moedas (Gus 01/11: "os detalhes de ganho/limite de moedas devem estar claros pro usuário"): o teto do
   mês na capa; um cartão por regra, com quanto vale e quanto falta; como cada uma conta; o que não conta; e as regras gerais
   (a liberar, validade, cancelar o Plus). As regras são as mesmas do banco (v170); o andamento vem de coin_state. */
import { View } from 'react-native';
import { CalendarCheck, CalendarDays, Flame, Trophy } from 'lucide-react-native';

import { Barra, Capa, Cartao, Cartoes, Divisoria, Grupo, Linha, Texto } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { SoComPlanos } from '@/components/eu/Plus';
import { corDoCartao } from '@/components/ui/Cartao';
import { useMoedas } from '@/dados/moedas';
import { usePerfil } from '@/dados/perfil';
import {
  DIAS_A_LIBERAR,
  MESES_DE_VALIDADE,
  NAO_CONTA,
  REGRAS_DAS_MOEDAS,
  TETO_DO_MES,
  andamento,
  estadoDoExemplo,
  fraseDoTeto,
  type ChaveDaRegra,
} from '@/dados/regras/moedas';

const ICONE: Record<ChaveDaRegra, typeof Flame> = { dia: CalendarCheck, semana: CalendarDays, desafio: Trophy, mes: Trophy, sequencia: Flame };

export default function Pagina() {
  return (
    <SoComPlanos>
      <ComoGanhar />
    </SoComPlanos>
  );
}

function ComoGanhar() {
  const { plano } = usePerfil();
  const { estado } = useMoedas();
  /* no Grátis, as regras aparecem com o exemplo: a página explica o que o Plus dá */
  const E = plano === 'plus' ? estado : estadoDoExemplo();
  const noMes = E?.noMes ?? 0;
  return (
    <Tela titulo="Como ganhar moedas" tituloBarra="Como ganhar" voltar={['Recompensas', '/eu/recompensas']}>
      <Capa rotulo="Neste mês" className="mb-6">
        <View className="flex-row items-baseline gap-2">
          <Texto estilo="tituloGrande">{noMes}</Texto>
          <Texto tom="suave">de {TETO_DO_MES} moedas</Texto>
        </View>
        <View className="my-3">
          <Barra pct={noMes / TETO_DO_MES} rotulo={`${noMes} de ${TETO_DO_MES} moedas neste mês`} />
        </View>
        <Texto estilo="detalhe" tom="suave">
          {fraseDoTeto(noMes)}
        </Texto>
      </Capa>

      <Divisoria titulo="Como ganhar" />
      <Cartoes className="mb-6">
        {REGRAS_DAS_MOEDAS.map((r, i) => {
          const a = E ? andamento(r.k, E) : null;
          return (
            <Cartao
              key={r.k}
              nome={r.curto}
              icone={ICONE[r.k]}
              cor={corDoCartao(i)}
              numero={`+${r.moedas}`}
              unidade={r.por}
              pct={a?.pct}
              rotuloBarra={a?.texto}
              detalhe={a?.texto}
            />
          );
        })}
      </Cartoes>

      <Grupo rotulo="Como cada uma conta" nota="As moedas são contadas uma vez por dia, de madrugada, pelo que ficou feito no dia anterior.">
        {REGRAS_DAS_MOEDAS.map(r => (
          <Linha key={r.k} titulo={r.nome} detalhe={r.como} />
        ))}
      </Grupo>

      <Grupo rotulo="O que não conta">
        {NAO_CONTA.map(t => (
          <View key={t} className="px-4 py-3">
            <Texto estilo="detalhe">{t}</Texto>
          </View>
        ))}
      </Grupo>

      <Grupo junto rotulo="Regras" nota="Toda mudança nas regras ou nos preços é avisada no sino 30 dias antes, e o que você já ganhou fica.">
        <Linha titulo="A liberar" valor={`${DIAS_A_LIBERAR} dias`} />
        <Linha titulo="Validade" valor={`${MESES_DE_VALIDADE} meses`} />
        <Linha titulo="Teto do mês" valor={`${TETO_DO_MES} moedas`} />
        <Linha titulo="Se cancelar o Plus" valor="o saldo fica guardado" />
      </Grupo>
    </Tela>
  );
}
