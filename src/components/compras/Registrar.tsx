/* Registrar compra (Gus 01/11): a compra que a pessoa já sabe quanto foi, sem o modo mercado. Uma pergunta, "Quanto foi"; dia e mercado
   vêm prontos em pílulas (DEC-M-116) e marcar o que comprou da lista é opcional. O preço item por item fica no modo mercado ou na nota
   fiscal (DEC-M-269). Grava pela finish_purchase (useCompras().registrar) e avisa com Desfazer. */
import { BOLSO_CASA } from '@/dados/regras/dinheiro';
import { Calendar, ListChecks, Receipt, Store } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Botao, Campo, Fichas, Grupo, Janela, Linha, LinhaItem, PilulasEscolha, PilulasProntas, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import {
  lerValor, nomesDasLojas, porSecao, TOTAL_DA_COMPRA,
} from '@/dados/regras/compras';
import { brl, hojeStr, somarDias } from '@/lib/datas';
import { CampoDinheiro } from './pecas';

/* aoNota: a nota fiscal mora aqui dentro desde DEC-M-120 (Gus 12/12/2026), numa linha no alto; a linha de Compras saiu */
export function JanelaRegistrar({ aberta, aoFechar, aoNota }: { aberta: boolean; aoFechar: () => void; aoNota?: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Registrar compra" aoFechar={aoFechar}>
      {aberta && aoNota ? <View className="mb-3"><Linha icone={Receipt} titulo="Pela nota fiscal" detalhe="ler o QR da nota" aoTocar={() => (aoFechar(), aoNota())} /></View> : null}
      {aberta ? <Registrar aoFechar={aoFechar} /> : null}
    </Janela>
  );
}

function Registrar({ aoFechar }: { aoFechar: () => void }) {
  const { dados } = useDados();
  const { registrar } = useCompras();
  const aviso = useAviso();
  const [verLista, setVerLista] = useState(false);
  const [loja, setLoja] = useState(dados.mercado.loja ?? dados.idas.find(c => c.store)?.store ?? '');
  const [quando, setQuando] = useState<'hoje' | 'ontem'>('hoje');
  const [tirar, setTirar] = useState<string[]>([]);
  const [total, setTotal] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const lojas = [...nomesDasLojas(dados.idas, dados.precosVistos).values()].slice(0, 5);
  const lista = useMemo(() => porSecao(dados.compras, dados.secoes).flatMap(g => g.itens), [dados.compras, dados.secoes]);

  const terminar = () => {
    const v = lerValor(total);
    if (v == null || Number.isNaN(v) || v <= 0) return setErro('Escreva quanto foi a compra, como 230,00.');
    const dia = quando === 'hoje' ? hojeStr() : somarDias(hojeStr(), -1);
    const saem = dados.compras.filter(i => tirar.includes(i.id));
    const r = registrar(loja, dia, [{ title: TOTAL_DA_COMPRA, quantity: null, price: v }, ...saem.map(i => ({ sid: i.id, title: i.title, quantity: i.quantity, price: null }))], BOLSO_CASA);
    if (!r) return;
    aoFechar();
    aviso(`Compra registrada: ${brl(Number(r.ida.total))}${r.ida.store ? ` · ${r.ida.store}` : ''}`, { desfazer: r.desfazer });
  };

  return (
    <>
      <CampoDinheiro rotulo="Quanto foi" valor={total} aoMudar={v => (setTotal(v), setErro(null))} erro={erro} aoEnviar={terminar} />
      <PilulasDaCompra quando={quando} aoQuando={setQuando} loja={loja} aoLoja={setLoja} lojas={lojas} />
      {lista.length ? (
        verLista ? (
          <Grupo rotulo="O que comprou da lista" nota="Os marcados saem da lista.">
            {lista.map(i => (
              <LinhaItem
                key={i.id}
                titulo={i.title}
                detalhe={i.quantity ? [i.quantity] : []}
                feito={tirar.includes(i.id)}
                rotuloConcluir={`Marcar ${i.title} como comprado`}
                aoConcluir={() => setTirar(t => [...t, i.id])}
                aoDesmarcar={() => setTirar(t => t.filter(x => x !== i.id))}
              />
            ))}
          </Grupo>
        ) : (
          <Grupo>
            <Linha titulo="Marcar o que comprou da lista" icone={ListChecks} detalhe="opcional" aoTocar={() => setVerLista(true)} />
          </Grupo>
        )
      ) : null}
      <Botao titulo={lerValor(total) ? `Registrar ${brl(lerValor(total)!)}` : 'Registrar compra'} onPress={terminar} />
    </>
  );
}

/* Quando e Mercado da compra em pílulas prontas (toda compra é da casa, DEC-M-258): as mesmas no Registrar compra e no Finalizar do modo mercado
   (pente fino de UX, Gus 13/12/2026: as duas perguntavam o mesmo de dois jeitos) */
export function PilulasDaCompra({ quando, aoQuando, loja, aoLoja, lojas }: {
  quando: 'hoje' | 'ontem';
  aoQuando: (v: 'hoje' | 'ontem') => void;
  loja: string;
  aoLoja: (v: string) => void;
  lojas: string[];
}) {
  return (
    <PilulasProntas
      itens={[
        {
          id: 'quando',
          rotulo: 'Quando',
          icone: Calendar,
          valor: quando === 'hoje' ? 'Hoje' : 'Ontem',
          conteudo: fechar => (
            <PilulasEscolha
              rotulo="Quando"
              opcoes={[
                { v: 'hoje', titulo: 'Hoje' },
                { v: 'ontem', titulo: 'Ontem' },
              ]}
              valor={quando}
              aoEscolher={v => (fechar(), aoQuando(v as 'hoje' | 'ontem'))}
            />
          ),
        },
        {
          id: 'loja',
          rotulo: 'Mercado',
          icone: Store,
          valor: loja.trim() || 'Qual mercado?',
          conteudo: fechar => (
            <View className="pb-2">
              <Campo rotulo="Onde" value={loja} onChangeText={aoLoja} placeholder="Nome do mercado" returnKeyType="done" onSubmitEditing={fechar} />
              {lojas.length ? (
                <Fichas rotulo="Mercados" opcoes={lojas.map(x => [x, x] as [string, string])} valor={lojas.includes(loja) ? loja : null} aoTocar={l => (aoLoja(l), fechar())} className="-mt-1 mb-2" />
              ) : null}
            </View>
          ),
        },
      ]}
    />
  );
}
