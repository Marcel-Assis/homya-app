/* Seu perfil › Recompensas (as moedas do Plus, layout aprovado pelo Gus em 01/11): o saldo e o "a liberar" na capa, com o teto do
   mês; o item que a pessoa escolheu como objetivo, com o ritmo; Como ganhar moedas; o que dá para trocar neste mês; e o extrato,
   cada linha com o motivo. No Grátis, a página aparece borrada com o convite (o exemplo por baixo), como as análises. */
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { CircleHelp, Coins } from 'lucide-react-native';

import { Barra, Capa, Cartao, Cartoes, Divisoria, Grupo, Linha, Texto, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { PreviaPlus, SoComPlanos, useTravas } from '@/components/eu/Plus';
import { ICONE_DO_ITEM, JanelaDoItem } from '@/components/eu/Moedas';
import { useMoedas } from '@/dados/moedas';
import { usePerfil } from '@/dados/perfil';
import { hojeStr } from '@/lib/datas';
import {
  MESES_DE_VALIDADE,
  TETO_DO_MES,
  detalheDoItem,
  diaMes,
  estadoDoExemplo,
  linhaDoExtrato,
  milhar,
  ritmoAte,
  type EstadoDasMoedas,
} from '@/dados/regras/moedas';

function Conteudo({ E, aoAbrir }: { E: EstadoDasMoedas; aoAbrir: (id: string) => void }) {
  const router = useRouter();
  const hoje = hojeStr();
  const alvo = E.catalogo.find(i => i.id === E.objetivo);
  return (
    <>
      <Capa rotulo="Suas moedas" className="mb-6">
        <View className="flex-row items-baseline gap-2">
          <Texto estilo="tituloGrande">{milhar(E.saldo)}</Texto>
          <Texto tom="suave">moedas</Texto>
        </View>
        <Texto estilo="detalhe" tom="suave" className="mb-4 mt-1">
          {E.aLiberar > 0 && E.liberaEm ? `+${milhar(E.aLiberar)} a liberar em ${diaMes(E.liberaEm)}` : 'Nada esperando para liberar'}
          {E.vencem ? ` · ${milhar(E.vencem[0])} vencem em ${diaMes(E.vencem[1])}` : ''}
        </Texto>
        <Barra pct={E.noMes / TETO_DO_MES} rotulo={`${E.noMes} de ${TETO_DO_MES} moedas neste mês`} />
        <Texto estilo="detalhe" tom="suave" className="mt-2">
          {E.noMes} de {TETO_DO_MES} neste mês
        </Texto>
      </Capa>

      {alvo ? (
        <>
          {/* sem o Trocar ao lado (Gus 02/11): o cartão abre o item, onde se troca */}
          <Divisoria titulo="Seu objetivo" />
          <Cartoes className="mb-6">
            <Cartao
              largo
              nome={alvo.name}
              icone={ICONE_DO_ITEM[alvo.kind]}
              numero={milhar(Math.min(E.saldo, alvo.coins))}
              unidade={`de ${milhar(alvo.coins)}`}
              pct={E.saldo / alvo.coins}
              rotuloBarra={`${milhar(E.saldo)} de ${milhar(alvo.coins)} moedas`}
              detalhe={ritmoAte(alvo.coins - E.saldo, E.porMes)}
              aoTocar={() => aoAbrir(alvo.id)}
            />
          </Cartoes>
        </>
      ) : null}

      <Grupo junto>
        <Linha icone={CircleHelp} titulo="Como ganhar moedas" aoTocar={() => router.push('/eu/moedas')} />
      </Grupo>

      {E.catalogo.length ? (
        <Grupo
          rotulo="Trocar neste mês"
          nota={`As moedas valem ${MESES_DE_VALIDADE} meses. Os vales têm estoque por mês e voltam no dia 1.${alvo ? '' : ' Toque num item para escolher o seu objetivo.'}`}>
          {E.catalogo
            .filter(i => i.id !== alvo?.id)
            .map(i => (
              <Linha key={i.id} icone={ICONE_DO_ITEM[i.kind]} titulo={i.name} detalhe={detalheDoItem(i, E.saldo)} valor={milhar(i.coins)} aoTocar={() => aoAbrir(i.id)} />
            ))}
        </Grupo>
      ) : (
        <Vazio icone={Coins} titulo="O catálogo abre em breve" texto="Junte moedas desde já: cupons de parceiros e vales entram aqui." />
      )}

      {E.extrato.length ? (
        <Grupo rotulo="Extrato" nota="Cada moeda ganha fica a liberar por 7 dias.">
          {E.extrato.map((l, k) => {
            const x = linhaDoExtrato(l, E.catalogo, hoje);
            return (
              <Linha
                key={k}
                titulo={x.nome}
                detalhe={x.detalhe}
                direita={
                  <Texto tom={x.ganho ? 'feito' : 'suave'} className="font-semi">
                    {x.valor}
                  </Texto>
                }
              />
            );
          })}
        </Grupo>
      ) : null}
    </>
  );
}

export default function Pagina() {
  return (
    <SoComPlanos>
      <Recompensas />
    </SoComPlanos>
  );
}

function Recompensas() {
  const { plano } = usePerfil();
  const { graficos: trancado } = useTravas();
  const { estado, falhou, reler, trocar, escolher } = useMoedas();
  const [aberto, setAberto] = useState<string | null>(null);
  const gratis = plano !== 'plus';
  const E = gratis ? estadoDoExemplo() : estado;
  const item = (E?.catalogo ?? []).find(i => i.id === aberto) ?? null;
  return (
    <Tela titulo="Recompensas" voltar={['Seu perfil', '/voce']}>
      {gratis && !trancado ? (
        <Vazio icone={Coins} titulo="As moedas são do Homya Plus" texto="No Plus, cada dia organizado vale moedas, que viram cupons e vales." />
      ) : gratis ? (
        <PreviaPlus titulo="Moedas por se organizar" motivo="No Homya Plus, cada dia organizado vale moedas, que viram cupons e vales." altura={900}>
          <Conteudo E={estadoDoExemplo()} aoAbrir={() => {}} />
        </PreviaPlus>
      ) : E ? (
        <>
          {!E.junta ? (
            <Texto estilo="detalhe" tom="suave" className="mb-4">
              O seu Plus foi dado pela equipe e não junta moedas. Ao assinar, as moedas começam a contar.
            </Texto>
          ) : null}
          <Conteudo E={E} aoAbrir={setAberto} />
        </>
      ) : falhou ? (
        <Vazio icone={Coins} titulo="Não deu para abrir as moedas" texto="Confira a internet e tente de novo. Suas moedas continuam guardadas." botao={{ titulo: 'Tentar de novo', aoTocar: reler }} />
      ) : null}
      {E && !gratis ? (
        <JanelaDoItem item={item} saldo={E.saldo} objetivo={E.objetivo === item?.id} aoFechar={() => setAberto(null)} aoTrocar={trocar} aoEscolher={escolher} />
      ) : null}
    </Tela>
  );
}
