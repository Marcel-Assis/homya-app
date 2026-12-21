/* Faixa no alto enquanto falta internet (texto do print 21, Gus 10/12/2026: "sem susto", a fila já guarda tudo) ou o login venceu: diz quantas mudanças estão guardadas no aparelho
   (status à vista, heurística 1). Some sozinho quando tudo chega ao banco. Fica sempre logo abaixo do título, nas abas e nas páginas, com o canto e o
   contorno dos cartões da Seda e numa linha só (Marcel 21/12/2026, DEC-M-221: "Sem internet · 3 mudanças esperam a conexão"). */
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CloudOff, LogIn } from 'lucide-react-native';

import { ouvirFila, quandoConflitar, quandoRecusar, usarAMinha } from '@/dados/fila';
import { fraseDaRecusa, fraseDoConflito, fraseDoSelo } from '@/dados/fila-regras';
import { useAviso } from './ui/Aviso';
import { Icone } from './ui/Icone';
import { Texto } from './ui/Texto';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';

/* `noAlto`: nas abas (TelaSeda), colado embaixo do título; nas páginas (Tela), o título já tem o vão e o selo dá o dele embaixo */
export function SeloRede({ noAlto }: { noAlto?: boolean } = {}) {
  const { cores } = useSeda();
  const [e, setE] = useState({ pendentes: 0, semRede: false, semLogin: false, semArmazenamento: false });
  useEffect(() => ouvirFila(setE), []);
  if (!e.semRede && !e.semLogin && !e.semArmazenamento) return null;
  const n = e.pendentes;
  const texto = fraseDoSelo({ ...e, pendentes: n });
  return (
    <View style={[s.selo, noAlto ? s.noAlto : s.naPagina, { backgroundColor: cores.superficie, borderColor: cores.borda }]} accessibilityLiveRegion="polite">
      <Icone icone={e.semLogin ? LogIn : CloudOff} cor="muted-foreground" tamanho={16} />
      <Texto estilo="detalhe" tom="suave" className="flex-1" numberOfLines={e.semArmazenamento ? 2 : 1}>
        {texto}
      </Texto>
    </View>
  );
}

const s = StyleSheet.create({
  selo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], borderRadius: RAIO_SEDA.cartao, borderWidth: 1, paddingHorizontal: ESPACO_SEDA[4], paddingVertical: ESPACO_SEDA[3] },
  noAlto: { marginTop: ESPACO_SEDA[3] },
  naPagina: { marginBottom: ESPACO_SEDA[4] },
});

/* o banco recusou uma gravação (ou outra pessoa mudou a mesma coisa antes, F-027) (uma regra dele, como a borda que a casa ainda não ganhou): a tela volta ao que o banco tem
   (a leitura relê a tabela) e o aviso diz por quê, em vez de a mudança sumir calada. Uma vez, na raiz (app/_layout.tsx). */
export function AvisoDaRecusa() {
  const aviso = useAviso();
  useEffect(() => {
    quandoRecusar((_op, msg) => aviso(fraseDaRecusa(msg)));
    /* F-027: dois moradores mudaram a mesma coisa; a de quem gravou antes fica, e "Usar a minha" grava a sua por cima */
    quandoConflitar(op => aviso(fraseDoConflito(op), { alt: ['Usar a minha', () => usarAMinha(op)] }));
    return () => (quandoRecusar(() => {}), quandoConflitar(() => {}));
  }, [aviso]);
  return null;
}
