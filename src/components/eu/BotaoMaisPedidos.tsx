/* "Mais Mya neste mês" (Gus 10/12/2026; sem o número de pedidos desde 13/12/2026, DEC-M-163: o uso da Mya aparece só em %): compra avulsa do pacote pedidos_50 pela loja, quando o uso da Mya passa de 80% no Plus pago.
   Só no celular e só quando a oferta do RevenueCat tem o pacote (sem ele, o botão não aparece). Quem soma os 50 é o servidor
   (webhook revenuecat): depois da compra, o uso é lido de novo em alguns segundos (aoComprar). */
import { useEffect, useState } from 'react';

import { useAviso } from '@/components/ui';
import { BotaoPilula } from '@/components/ui/SedaLista';
import { lojaComprar, lojaDisponivel, lojaPacotes, type Pacote } from '@/dados/loja';
import { pacoteDePedidos, precoDaLoja } from '@/dados/regras/loja';

export function BotaoMaisPedidos({ aoComprar }: { aoComprar?: () => void }) {
  const aviso = useAviso();
  const [pacote, setPacote] = useState<Pacote | null>(null);
  const [comprando, setComprando] = useState(false);
  useEffect(() => {
    if (!lojaDisponivel()) return;
    let vivo = true;
    lojaPacotes().then(l => vivo && setPacote(pacoteDePedidos(l)));
    return () => {
      vivo = false;
    };
  }, []);
  if (!pacote) return null;
  const preco = precoDaLoja(pacote, 'R$ 4,90');
  const comprar = async () => {
    if (comprando) return;
    setComprando(true);
    const r = await lojaComprar(pacote);
    setComprando(false);
    if (r.ok) {
      aviso('Pronto! Mais uso da Mya neste mês.');
      aoComprar?.();
    } else if (r.erro) aviso(r.erro);
  };
  return (
    <BotaoPilula
      titulo={comprando ? 'Abrindo a loja…' : `Mais Mya neste mês · ${preco}`}
      rotulo={`Comprar mais uso da Mya neste mês por ${preco}`}
      principal
      aoTocar={comprar}
    />
  );
}
