/* Selo de uma linha enquanto falta internet ou o login venceu: diz quantas mudanças estão guardadas no aparelho
   (status à vista, heurística 1). Some sozinho quando tudo chega ao banco. */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { CloudOff, LogIn } from 'lucide-react-native';

import { ouvirFila } from '@/dados/fila';
import { Icone } from './ui/Icone';
import { Texto } from './ui/Texto';

export function SeloRede() {
  const [e, setE] = useState({ pendentes: 0, semRede: false, semLogin: false });
  useEffect(() => ouvirFila(setE), []);
  if (!e.semRede && !e.semLogin) return null;
  const n = e.pendentes;
  const guardadas = n ? `${n} ${n === 1 ? 'mudança guardada' : 'mudanças guardadas'}` : '';
  const texto = e.semLogin ? `Entre de novo para enviar ${guardadas || 'o que mudou'}` : `Sem internet${guardadas ? ` · ${guardadas}` : ''}`;
  return (
    <View className="mb-4 flex-row items-center gap-2 self-start rounded-full bg-muted px-3 py-2" accessibilityLiveRegion="polite">
      <Icone icone={e.semLogin ? LogIn : CloudOff} cor="muted-foreground" tamanho={16} />
      <Texto estilo="detalhe" tom="suave">
        {texto}
      </Texto>
    </View>
  );
}
