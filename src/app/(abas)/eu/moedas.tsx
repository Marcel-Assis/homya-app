/* Recompensas › Como ganhar moedas (Gus 01/11: "os detalhes de ganho/limite de moedas devem estar claros pro usuário"): o teto do
   mês na capa; um cartão por regra, com quanto vale, o limite e quanto falta; o que não conta; e as regras gerais (a liberar,
   validade, cancelar o Plus) com o regulamento no fim. PROTÓTIPO: o andamento vem do EXEMPLO de regras/moedas.ts. */
import { View } from 'react-native';
import { CalendarCheck, CalendarDays, FileText, Flame, Trophy, UserPlus } from 'lucide-react-native';

import { Barra, Capa, Cartao, Cartoes, Divisoria, Grupo, Linha, Texto } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { corDoCartao } from '@/components/ui/Cartao';
import { DIAS_A_LIBERAR, EXEMPLO, MESES_DE_VALIDADE, NAO_CONTA, REGRAS_DAS_MOEDAS, TETO_DO_MES } from '@/dados/regras/moedas';

const ICONE: Record<string, typeof Flame> = { dia: CalendarCheck, semana: CalendarDays, desafio: Trophy, mes: Trophy, sequencia: Flame, indicacao: UserPlus };

export default function ComoGanhar() {
  const E = EXEMPLO;
  const falta = TETO_DO_MES - E.noMes;
  return (
    <Tela titulo="Como ganhar moedas" tituloBarra="Como ganhar" voltar={['Recompensas', '/eu/recompensas']}>
      <Capa rotulo="Neste mês" className="mb-6">
        <View className="flex-row items-baseline gap-2">
          <Texto estilo="tituloGrande">{E.noMes}</Texto>
          <Texto tom="suave">de {TETO_DO_MES} moedas</Texto>
        </View>
        <View className="my-3">
          <Barra pct={E.noMes / TETO_DO_MES} rotulo={`${E.noMes} de ${TETO_DO_MES} moedas neste mês`} />
        </View>
        <Texto estilo="detalhe" tom="suave">
          {falta > 0 ? `Ainda dá para ganhar ${falta} este mês. O máximo é ${TETO_DO_MES} e volta no dia 1.` : 'Você chegou ao máximo do mês. Volta no dia 1.'}
        </Texto>
      </Capa>

      <Divisoria titulo="Como ganhar" />
      <Cartoes className="mb-6">
        {REGRAS_DAS_MOEDAS.map((r, i) => (
          <Cartao
            key={r.k}
            nome={r.curto}
            icone={ICONE[r.k]}
            cor={corDoCartao(i)}
            numero={`+${r.moedas}`}
            unidade={r.por}
            pct={E.pct[r.k]}
            rotuloBarra={E.progresso[r.k]}
            detalhe={E.progresso[r.k]}
          />
        ))}
      </Cartoes>

      <Grupo rotulo="Como cada uma conta" nota="Sequência: 100 aos 30 dias, 300 aos 100 e 1.000 aos 365. Indicação: quando quem você convidou assina, até 10 por ano.">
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
        <Linha titulo="Se cancelar o Plus" valor="o saldo fica guardado" />
        <Linha icone={FileText} titulo="Regulamento completo" aoTocar={() => {}} />
      </Grupo>
    </Tela>
  );
}
