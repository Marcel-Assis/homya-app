/* Uma compra do Histórico: o que veio, com o preço, e "Repetir na lista" (o que dela não está na lista volta para ela).
   Abre em Compras (Últimas compras) e no Histórico. */
import { Plus } from 'lucide-react-native';

import { Botao, Grupo, Janela, Linha, Texto, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import type { Compra } from '@/dados/regras/compras';
import { brl, curto, diaFalado } from '@/lib/datas';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export function JanelaCompra({ ida, aoFechar }: { ida: Compra | null; aoFechar: () => void }) {
  const { dados } = useDados();
  const { repetir } = useCompras();
  const aviso = useAviso();
  const itens = ida ? dados.itensIdas.filter(i => i.purchase_id === ida.id) : [];
  return (
    <Janela aberta={!!ida} titulo={ida ? `${ida.store || 'Mercado'}, ${curto(ida.purchased_on)}` : ''} aoFechar={aoFechar}>
      {ida ? (
        <>
          <Texto tom="suave" className="mb-4 px-4">
            {[diaFalado(ida.purchased_on), n(ida.item_count, 'item', 'itens'), ida.priced_count ? brl(Number(ida.total)) : ''].filter(Boolean).join(' · ')}
          </Texto>
          <Grupo>
            {itens.map(i => (
              <Linha key={i.id} titulo={i.title} detalhe={i.quantity ?? undefined} valor={i.price != null ? brl(Number(i.price)) : '—'} />
            ))}
          </Grupo>
          <Botao
            titulo="Repetir na lista"
            icone={Plus}
            onPress={() => {
              const q = repetir(ida);
              aoFechar();
              aviso(q ? `${n(q, 'item voltou', 'itens voltaram')} para a lista` : 'Tudo dessa compra já está na lista');
            }}
          />
        </>
      ) : null}
    </Janela>
  );
}
