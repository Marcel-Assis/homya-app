/* O painel de Cotações (fxBoxHtml do PWA), no fim das Análises: recolhido numa linha com o dólar; um toque abre o dólar, o
   euro, o bitcoin, o ethereum e o ouro, com a variação do dia. Só para consulta: os totais de Finanças são sempre em reais. */
import { useState } from 'react';
import { View } from 'react-native';
import { ChartLine } from 'lucide-react-native';

import { Escolha, Grupo, Texto } from '@/components/ui';
import { PAINEL, usePainelCotacoes, type ItemCotacao } from '@/dados/cotacao';
import { brl } from '@/lib/datas';

const valor = (k: string, x: ItemCotacao) => (k === 'BTC' || k === 'ETH' ? brl(Math.round(x.v)).replace(/,00$/, '') : brl(x.v));
const variou = (p: number) => `${p > 0 ? '↑' : p < 0 ? '↓' : ''} ${Math.abs(p).toFixed(1).replace('.', ',')}%`.trim();

export function PainelCotacoes() {
  const [aberto, setAberto] = useState(false);
  const { painel, falhou } = usePainelCotacoes(aberto);
  const hora = painel ? new Date(painel.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
  return (
    <Grupo
      nota={
        aberto
          ? painel
            ? `Atualizado às ${hora}. Só para consulta: os totais de Finanças são sempre em reais.`
            : falhou
              ? 'Sem internet para buscar as cotações. Tente de novo depois.'
              : 'Buscando as cotações…'
          : undefined
      }>
      <Escolha
        titulo="Cotações"
        icone={ChartLine}
        opcoes={[]}
        valor={null}
        mostra={painel?.q.USD ? `Dólar ${brl(painel.q.USD.v)}` : undefined}
        aoEscolher={() => {}}
        aberta={aberto}
        aoAbrir={() => setAberto(x => !x)}
        extra={
          aberto && painel ? (
            <View>
              {PAINEL.filter(([k]) => painel.q[k]).map(([k, nome, un]) => (
                <View key={k} className="min-h-toque flex-row items-center px-4 py-2" accessible accessibilityLabel={`${nome}, ${un}: ${valor(k, painel.q[k]!)}, ${variou(painel.q[k]!.pct)} hoje`}>
                  <View className="flex-1">
                    <Texto>{nome}</Texto>
                    <Texto estilo="detalhe" tom="suave">
                      {un}
                    </Texto>
                  </View>
                  <View className="items-end">
                    <Texto className="font-semi">{valor(k, painel.q[k]!)}</Texto>
                    <Texto estilo="detalhe" tom={painel.q[k]!.pct > 0 ? 'feito' : painel.q[k]!.pct < 0 ? 'atrasado' : 'suave'}>
                      {variou(painel.q[k]!.pct)}
                    </Texto>
                  </View>
                </View>
              ))}
            </View>
          ) : null
        }
      />
    </Grupo>
  );
}
