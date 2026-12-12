/* "Meio a meio" escolhido na 3ª tela da entrada (Gus 12/12/2026, print e3): a conta ainda não pode ser dividida com uma pessoa só
   na casa (o banco pede 2 partes). A escolha fica guardada neste aparelho e, quando alguém entra na casa, a conta passa a ser
   dividida igual entre todos, pela fila. A regra da divisão mora em regras/boasvindas.ts (divisaoIgual). */
import { useEffect, useRef } from 'react';

import { gravar, ler } from '@/lib/guardado';
import { useDados } from './dados';
import { gravarLinha } from './fila';
import { divisaoIgual } from './regras/boasvindas';

const chave = (casa: string) => `homya-meio-a-meio-${casa}`;

export async function guardarMeioAMeio(casa: string, conta: string) {
  const l = await ler<string[]>(chave(casa), []);
  await gravar(chave(casa), [...new Set([...l, conta])]);
}

/* no Hoje: quando a casa passa a ter 2 pessoas, as contas guardadas como "meio a meio" ganham a divisão igual */
export function useMeioAMeioPendente() {
  const { dados, casaId, mudar } = useDados();
  const membros = dados.membros.map(m => m.user_id).join(',');
  const contas = useRef(dados.contas);
  contas.current = dados.contas;
  useEffect(() => {
    if (!casaId || !membros.includes(',')) return;
    let vivo = true;
    void ler<string[]>(chave(casaId), []).then(ids => {
      if (!vivo || !ids.length) return;
      const split = divisaoIgual(membros.split(','));
      if (!split) return;
      /* só a conta que ainda existe e que ninguém dividiu de outro jeito */
      for (const id of ids.filter(x => contas.current.some(c => c.id === x && !c.split))) {
        mudar(d => ({ ...d, contas: d.contas.map(c => (c.id === id ? { ...c, split } : c)) }));
        gravarLinha('bills', { id }, { patch: { split } }, casaId);
      }
      void gravar(chave(casaId), []);
    });
    return () => void (vivo = false);
  }, [casaId, membros, mudar]);
}
