/* Seu perfil › Recompensas (proposta das moedas do Plus, 01/11): o saldo e o "a liberar" na capa, com o teto do mês; o item que a
   pessoa escolheu como objetivo, com o ritmo; o que dá para trocar neste mês; Como ganhar moedas; e o extrato, cada linha com o
   motivo. PROTÓTIPO: lê o EXEMPLO de regras/moedas.ts até o banco existir. */
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { CircleHelp, Gift, HeartHandshake, Sparkles, Ticket } from 'lucide-react-native';

import { Barra, Capa, Cartao, Cartoes, Divisoria, Grupo, Linha, Texto } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { CATALOGO, EXEMPLO, MESES_DE_VALIDADE, TETO_DO_MES, milhar, ritmoAte, type ItemDoCatalogo } from '@/dados/regras/moedas';

const ICONE: Record<ItemDoCatalogo['tipo'], typeof Gift> = { cupom: Ticket, enfeite: Sparkles, doacao: HeartHandshake, vale: Gift };

export default function Recompensas() {
  const router = useRouter();
  const E = EXEMPLO;
  const alvo = CATALOGO.find(i => i.id === E.objetivo)!;
  return (
    <Tela titulo="Recompensas" voltar={['Seu perfil', '/voce']}>
      <Capa rotulo="Suas moedas" className="mb-6">
        <View className="flex-row items-baseline gap-2">
          <Texto estilo="tituloGrande">{milhar(E.saldo)}</Texto>
          <Texto tom="suave">moedas</Texto>
        </View>
        <Texto estilo="detalhe" tom="suave" className="mb-4 mt-1">
          +{E.aLiberar} a liberar em {E.liberaEm}
        </Texto>
        <Barra pct={E.noMes / TETO_DO_MES} rotulo={`${E.noMes} de ${TETO_DO_MES} moedas neste mês`} />
        <Texto estilo="detalhe" tom="suave" className="mt-2">
          {E.noMes} de {TETO_DO_MES} neste mês
        </Texto>
      </Capa>

      <Divisoria titulo="Seu objetivo" acao={{ titulo: 'Trocar', aoTocar: () => {} }} />
      <Cartoes className="mb-6">
        <Cartao
          largo
          nome={alvo.nome}
          icone={ICONE[alvo.tipo]}
          numero={milhar(E.saldo)}
          unidade={`de ${milhar(alvo.moedas)}`}
          pct={E.saldo / alvo.moedas}
          rotuloBarra={`${milhar(E.saldo)} de ${milhar(alvo.moedas)} moedas`}
          detalhe={ritmoAte(alvo.moedas - E.saldo, E.porMes)}
        />
      </Cartoes>

      <Grupo junto>
        <Linha icone={CircleHelp} titulo="Como ganhar moedas" aoTocar={() => router.push('/eu/moedas')} />
      </Grupo>

      <Grupo rotulo="Trocar neste mês" nota={`As moedas valem ${MESES_DE_VALIDADE} meses. Os vales têm estoque por mês e voltam no dia 1.`}>
        {CATALOGO.filter(i => i.id !== E.objetivo).map(i => (
          <Linha
            key={i.id}
            icone={ICONE[i.tipo]}
            titulo={i.nome}
            detalhe={i.estoque ? `Restam ${i.estoque[0]} de ${i.estoque[1]} neste mês` : undefined}
            valor={milhar(i.moedas)}
            aoTocar={() => {}}
          />
        ))}
      </Grupo>

      <Grupo rotulo="Extrato" acao={{ titulo: 'Ver tudo', aoTocar: () => {} }}>
        {E.extrato.map(([nome, dia, v], k) => (
          <Linha key={k} titulo={nome} detalhe={dia} direita={<Texto tom={v > 0 ? 'feito' : 'suave'} className="font-semi">{v > 0 ? `+${v}` : milhar(v)}</Texto>} />
        ))}
      </Grupo>
    </Tela>
  );
}
