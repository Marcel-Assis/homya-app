/* A sobra do mês aberta: o toque em "Saiu no mês" abre para onde vai a renda (a barra contas e gastos · mercado · carro ·
   guardou · sobra), quem põe quanto na casa, o que é previsão, o que só você vê e, com dólar ou euro, cada moeda no seu valor. */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { FileText } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { BarraDividida, Botao, Grupo, Janela, LinhaChave, Segmentado, Texto, useAviso } from '@/components/ui';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { MOEDAS, sobraAberta, totalDoMes, type Cotacao, type Vista } from '@/dados/regras/dinheiro';
import { brl, hojeStr, mesChave, nomeMes } from '@/lib/datas';

const NOME_MOEDA: Record<string, string> = { BRL: 'Real', USD: 'Dólar', EUR: 'Euro' };
const naMoeda = (c: string, v: number) => (c === 'BRL' ? brl(v) : brl(v).replace('R$', MOEDAS[c] ?? c));

function Valor({ titulo, detalhe, valor, forte }: { titulo: string; detalhe?: string; valor: string; forte?: boolean }) {
  return (
    <View className="min-h-toque flex-row items-center gap-3 px-4 py-2">
      <View className="flex-1">
        <Texto className={forte ? 'font-semi' : undefined}>{titulo}</Texto>
        {detalhe ? (
          <Texto estilo="detalhe" tom="suave" numberOfLines={2}>
            {detalhe}
          </Texto>
        ) : null}
      </View>
      <Texto className="font-semi">{valor}</Texto>
    </View>
  );
}

export function JanelaSobra({ aberta, mes, vista, aoFechar, aoExtrato }: { aberta: boolean; mes: string; vista: Vista; aoFechar: () => void; aoExtrato: () => void }) {
  return (
    <Janela aberta={aberta} titulo={`Sobra em ${nomeMes(mes)}`} aoFechar={aoFechar}>
      {aberta ? <Sobra mes={mes} vista={vista} aoExtrato={aoExtrato} /> : null}
    </Janela>
  );
}

function Sobra({ mes, vista, aoExtrato }: { mes: string; vista: Vista; aoExtrato: () => void }) {
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const hoje = hojeStr();
  const T = useMemo(() => totalDoMes(d, mes, eu ?? '', hoje, vista), [d, mes, eu, hoje, vista]);
  const S = useMemo(() => sobraAberta(d, T, eu ?? ''), [d, T, eu]);
  const [porMoeda, setPorMoeda] = useState<'real' | 'moeda'>('real');
  const M = T.M;
  const q: Cotacao | null = d.cotacao;
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const moedas = S.usadas.filter(c => q?.[c as keyof Cotacao]);
  const { preverMercado } = useDinheiro();
  const aviso = useAviso();
  // a chave da previsão do mercado: só no mês atual e na visão da casa (no Pessoal o mercado já é só o comprado)
  const chaveMercado = vista !== 'eu' && mes === mesChave() && (T.mercadoPrevisto || d.previsaoMercado === false);
  const casa = vista !== 'eu' && dados.membros.length > 1;
  return (
    <View>
      {M.renda > 0 ? (
        <Grupo brilho rotulo="Para onde vai a renda">
          <View className="px-4 py-4">
            <BarraDividida rotulo="Para onde vai a renda" partes={S.partes.map(p => ({ nome: p.nome, v: p.v, valor: brl(p.v) }))} />
          </View>
        </Grupo>
      ) : null}
      <Grupo>
        {/* morando junto, na Casa e no Tudo, é o que entra na casa: a renda que a casa vê e, na renda só sua, o que você põe (Gus 10/11:
            "Renda da casa" com os R$ 400 que ele põe parecia a renda dele) */}
        <Valor
          titulo={casa ? 'Entra na casa' : 'Sua renda'}
          detalhe={M.extra ? `com ${brl(M.extra)} de entradas extras` : casa && S.poe.length ? 'o que cada um põe, abaixo' : undefined}
          valor={`+ ${brl(M.renda)}`}
        />
        <Valor titulo="Contas e gastos" detalhe={M.parteCasa ? 'com a sua parte da casa' : undefined} valor={`− ${brl(S.contasGastos)}`} />
        {T.mercado ? <Valor titulo="Mercado" detalhe={T.mercadoPrevisto ? 'com o previsto até o fim do mês' : undefined} valor={`− ${brl(T.mercado)}`} /> : null}
        {M.carro ? <Valor titulo="Carro" valor={`− ${brl(M.carro)}`} /> : null}
        {M.guardado ? <Valor titulo="Guardou" detalhe="nos objetivos de juntar dinheiro" valor={`− ${brl(M.guardado)}`} /> : null}
        <Valor titulo={T.sobra >= 0 ? 'Sobra' : 'Falta'} valor={brl(Math.abs(T.sobra))} forte />
      </Grupo>

      {chaveMercado ? (
        <Grupo nota={`Ligada, o mercado de ${nomeMes(mes)} conta pelo menos o que a casa gastou no mês passado. Desligada, só o que já foi comprado. Vale para a casa toda.`}>
          <LinhaChave
            titulo="Prever o mercado do mês"
            ligado={d.previsaoMercado !== false}
            aoMudar={on => aviso(on ? 'O mercado previsto voltou para a sobra' : 'A sobra agora conta só o mercado já comprado', { desfazer: preverMercado(on) })}
          />
        </Grupo>
      ) : null}

      {S.poe.length ? (
        <Grupo rotulo="Quem põe quanto na casa" nota="A renda que a casa vê ou, na renda que é só sua, o que você disse que põe na casa (em Sua renda).">
          {S.poe.map(x => {
            const m = dados.membros.find(y => y.user_id === x.u);
            return (
              <View key={x.u} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
                {m ? <Avatar nome={m.display_name} tamanho={28} foto={m.photo} emoji={m.avatar} /> : null}
                <Texto className="flex-1" numberOfLines={1}>
                  {nome(x.u)}
                </Texto>
                <Texto tom={x.v == null ? 'suave' : 'normal'}>{x.v == null ? 'não disse' : brl(x.v)}</Texto>
              </View>
            );
          })}
        </Grupo>
      ) : null}

      {S.usadas.length ? (
        <View className="mb-4">
          <Segmentado
            rotulo="Como mostrar as moedas"
            opcoes={[
              ['real', 'Tudo em real'],
              ['moeda', 'Por moeda'],
            ]}
            valor={porMoeda}
            aoMudar={setPorMoeda}
          />
        </View>
      ) : null}
      {S.usadas.length && porMoeda === 'moeda' ? (
        <Grupo nota="Sem converter. A sobra, acima, junta tudo em reais pela cotação de hoje.">
          <View className="flex-row px-4 pt-2">
            <Texto estilo="detalhe" tom="suave" className="flex-1">
              Moeda
            </Texto>
            <Texto estilo="detalhe" tom="suave" className="w-28 text-right">
              Entra
            </Texto>
            <Texto estilo="detalhe" tom="suave" className="w-28 text-right">
              Sai
            </Texto>
          </View>
          {['BRL', ...S.usadas].filter(c => S.porMoeda[c]).map(c => (
            <View key={c} className="min-h-toque flex-row items-center px-4 py-2">
              <Texto className="flex-1">{NOME_MOEDA[c] ?? c}</Texto>
              <Texto className="w-28 text-right" tom="feito">
                {S.porMoeda[c].entra ? naMoeda(c, S.porMoeda[c].entra) : '—'}
              </Texto>
              <Texto className="w-28 text-right">{S.porMoeda[c].sai ? naMoeda(c, S.porMoeda[c].sai) : '—'}</Texto>
            </View>
          ))}
        </Grupo>
      ) : null}

      {S.previsao ? <Nota>Inclui previsão: contas que variam com o valor do mês passado e a manutenção do carro que vence no mês.</Nota> : null}
      {S.soVoce > 0 && vista !== 'eu' ? <Nota>{`Inclui ${brl(S.soVoce)} de contas e gastos que só você vê.`}</Nota> : null}
      {S.usadas.length ? (
        <Nota>
          {moedas.length
            ? `Valores em ${S.usadas.map(c => NOME_MOEDA[c]?.toLowerCase() ?? c).join(' e ')} entram em reais pela cotação de hoje: ${moedas.map(c => `${MOEDAS[c]} 1 = ${brl(q![c as keyof Cotacao]!)}`).join(' · ')}.`
            : 'Sem internet para buscar a cotação: valores em outra moeda ficam fora do total por enquanto.'}
        </Nota>
      ) : null}
      <Botao titulo="Ver o extrato do mês" icone={FileText} tipo="contorno" className="mt-2" onPress={aoExtrato} />
    </View>
  );
}

function Nota({ children }: { children: string }) {
  return (
    <Texto estilo="detalhe" tom="suave" className="mb-3 px-4">
      {children}
    </Texto>
  );
}
