/* Hoje junto com o Nivo (DEC-M-241): o que a tela usa. Lê de dadosInteiros (o filtro soDaCasa tira da vista o que é só da pessoa) e
   grava pela fila, com a tela mudando na hora: marcar um passo do Nivo, mudar onde ver tudo e desligar (nos dois apps). */
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { useDados } from './dados';
import { chamarFuncao } from './fila';
import { CAMINHO_DE_LIGAR, doNivoHoje, type NivoItem, type OndeVer } from './regras/hojeJunto';
import { enderecoDoNivo } from './regras/soCasa';
import { hojeStr } from '@/lib/datas';

export function useHojeJunto() {
  const { dadosInteiros, mudar, casaId, recarregar } = useDados();
  // as tabelas do Nivo ficam fora do tempo real (quem grava é o Nivo): ao entrar na tela, relê só essa parte, para a ligação feita
  // lá ou o que a pessoa marcou no Nivo aparecerem mesmo voltando em menos de 30 s
  useFocusEffect(useCallback(() => recarregar(['nivo']), [recarregar]));
  const ligacao = dadosInteiros.nivoLigacao;
  const nivo = enderecoDoNivo(dadosInteiros.perfil.flags);

  const marcar = useCallback(
    (i: NivoItem, feito: boolean) => {
      mudar(d => ({ ...d, nivoHoje: d.nivoHoje.map(x => (x.id === i.id ? { ...x, feito } : x)) }));
      chamarFuncao('nivo_marcar', { p_id: i.id, p_feito: feito }, casaId);
      return () => {
        mudar(d => ({ ...d, nivoHoje: d.nivoHoje.map(x => (x.id === i.id ? { ...x, feito: !feito } : x)) }));
        chamarFuncao('nivo_marcar', { p_id: i.id, p_feito: !feito }, casaId);
      };
    },
    [mudar, casaId],
  );
  const escolher = useCallback(
    (onde: OndeVer) => {
      mudar(d => (d.nivoLigacao ? { ...d, nivoLigacao: { onde } } : d));
      chamarFuncao('nivo_escolher', { p_onde: onde }, casaId);
    },
    [mudar, casaId],
  );
  const desligar = useCallback(() => {
    mudar(d => ({ ...d, nivoHoje: [], nivoLigacao: null }));
    chamarFuncao('nivo_desligar', {}, casaId);
  }, [mudar, casaId]);

  return {
    ligacao,
    itens: doNivoHoje(dadosInteiros.nivoHoje, hojeStr()),
    marcar,
    escolher,
    desligar,
    nivo,
    /* sem ligar: o Nivo começa a ligação (Entrar com o Homya) */
    enderecoDeLigar: nivo.replace(/\/$/, '') + CAMINHO_DE_LIGAR,
  };
}
