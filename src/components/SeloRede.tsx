/* Selo de uma linha enquanto falta internet ou o login venceu: diz quantas mudanças estão guardadas no aparelho
   (status à vista, heurística 1). Some sozinho quando tudo chega ao banco. */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { CloudOff, LogIn } from 'lucide-react-native';

import { ouvirFila, quandoRecusar } from '@/dados/fila';
import { fraseDaRecusa } from '@/dados/fila-regras';
import { useAviso } from './ui/Aviso';
import { Icone } from './ui/Icone';
import { Texto } from './ui/Texto';

export function SeloRede() {
  const [e, setE] = useState({ pendentes: 0, semRede: false, semLogin: false, semArmazenamento: false });
  useEffect(() => ouvirFila(setE), []);
  if (!e.semRede && !e.semLogin && !e.semArmazenamento) return null;
  const n = e.pendentes;
  const guardadas = n ? `${n} ${n === 1 ? 'mudança guardada' : 'mudanças guardadas'}` : '';
  const texto = e.semArmazenamento ? 'Não foi possível guardar as mudanças neste aparelho. Mantenha o app aberto.' : e.semLogin ? `Entre de novo para enviar ${guardadas || 'o que mudou'}` : `Sem internet${guardadas ? ` · ${guardadas}` : ''}`;
  return (
    <View className="mb-4 flex-row items-center gap-2 self-start rounded-full bg-muted px-3 py-2" accessibilityLiveRegion="polite">
      <Icone icone={e.semLogin ? LogIn : CloudOff} cor="muted-foreground" tamanho={16} />
      <Texto estilo="detalhe" tom="suave">
        {texto}
      </Texto>
    </View>
  );
}

/* o banco recusou uma gravação (uma regra dele, como a borda que a casa ainda não ganhou): a tela volta ao que o banco tem
   (a leitura relê a tabela) e o aviso diz por quê, em vez de a mudança sumir calada. Uma vez, na raiz (app/_layout.tsx). */
export function AvisoDaRecusa() {
  const aviso = useAviso();
  useEffect(() => {
    quandoRecusar((_op, msg) => aviso(fraseDaRecusa(msg)));
    return () => quandoRecusar(() => {});
  }, [aviso]);
  return null;
}
