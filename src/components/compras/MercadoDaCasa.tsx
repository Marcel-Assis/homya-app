/* Compras › Mercado da casa (curadoria de espaço, Gus 01/11: "a rolagem está longa"): as últimas compras e o que se ajusta uma
   vez (dia, verba, o que tem em casa, a ordem das seções), numa página; a lista de compras fica só com o que se compra */
import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { CalendarDays, ChartLine, House, ListOrdered, Store, Wallet } from 'lucide-react-native';

import { JanelaEmCasa } from '@/components/compras/EmCasa';
import { JanelaMercado, type PagMercado } from '@/components/compras/Mercado';
import { JanelaNota } from '@/components/compras/NotaFiscal';
import { Grupo, Linha } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { useLimiteIda } from '@/dados/mercado';
import { chaveDoMercado, emCasa, nomeDaOrdem, nomeRepeteMercado, nomeVerba, proximaIda, quandoMercado } from '@/dados/regras/compras';
import { brl, diaFalado, hojeStr } from '@/lib/datas';

const n = (x: number, um: string, varios: string) => `${x} ${x === 1 ? um : varios}`;

export function PaginaMercadoDaCasa() {
  const { dados } = useDados();
  const router = useRouter();
  const limite = useLimiteIda();
  const [mercado, setMercado] = useState<PagMercado | null>(null);
  const [estoque, setEstoque] = useState(false);
  const [nota, setNota] = useState(false);
  const k = chaveDoMercado(dados.mercado.loja, dados.idas);
  const acabando = useMemo(() => emCasa(dados.frequentes, dados.compras, dados.itensIdas, dados.idas).filter(x => x.nivel < 2 && !x.naLista).length, [dados.frequentes, dados.compras, dados.itensIdas, dados.idas]);
  return (
    <Tela titulo="Mercado da casa" voltar={['Compras', '/compras']} aba="compras">
      <Grupo junto>
        <Linha icone={CalendarDays} titulo="Dia do mercado" valor={dados.mercado.repete ? nomeRepeteMercado(dados.mercado.repete, dados.mercado.val) : (p => (p ? quandoMercado(p, dados.mercado.hora, hojeStr()) : 'Escolher'))(proximaIda(dados.mercado, hojeStr()))} aoTocar={() => setMercado('dia')} />
        <Linha icone={Wallet} titulo="Limite do mercado" valor={limite ? `${brl(limite).replace(/,00$/, '')} nesta ida` : nomeVerba(dados.mercado)} aoTocar={() => setMercado('verba')} />
        <Linha icone={House} titulo="Em casa" valor={acabando ? `${acabando} acabando` : undefined} aoTocar={() => setEstoque(true)} />
        <Linha icone={ListOrdered} titulo="Ordem das seções" valor={nomeDaOrdem(dados.mercado.ordens, k)} aoTocar={() => setMercado('ordem')} />
      </Grupo>
      {dados.idas.length ? (
        <Grupo junto rotulo="Últimas compras">
          {dados.idas.slice(0, 4).map(c => (
            <Linha
              key={c.id}
              icone={Store}
              titulo={c.store || 'Mercado'}
              detalhe={`${diaFalado(c.purchased_on)} · ${n(c.item_count, 'item', 'itens')}`}
              valor={c.priced_count ? brl(Number(c.total)) : undefined}
              aoTocar={() => router.push({ pathname: '/compras/compra/[id]', params: { id: c.id, de: 'compras' } })}
            />
          ))}
          <Linha icone={ChartLine} titulo="Histórico e preços" aoTocar={() => router.navigate('/historico')} />
        </Grupo>
      ) : null}
      <JanelaMercado inicio={mercado} aoFechar={() => setMercado(null)} />
      <JanelaEmCasa aberta={estoque} aoFechar={() => setEstoque(false)} aoNota={() => (setEstoque(false), setNota(true))} />
      <JanelaNota aberta={nota} aoFechar={() => setNota(false)} />
    </Tela>
  );
}
