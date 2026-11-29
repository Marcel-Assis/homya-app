import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { type CoresLab, espacoLab, raioLab } from '../tema/tokens';

export function CartaoLab({ cores, children }: { cores: CoresLab; children: ReactNode }) {
  return <View style={{ padding: espacoLab.lg, gap: espacoLab.sm, backgroundColor: cores.superficie, borderColor: cores.borda, borderWidth: 1, borderRadius: raioLab.cartao }}>{children}</View>;
}
export function TextoLab({ cores, children, papel = 'corpo' }: { cores: CoresLab; children: ReactNode; papel?: 'titulo' | 'subtitulo' | 'corpo' | 'legenda' }) {
  const titulo = papel === 'titulo' || papel === 'subtitulo';
  return <Text accessibilityRole={titulo ? 'header' : undefined} style={{ color: papel === 'legenda' ? cores.suave : cores.texto, fontSize: papel === 'titulo' ? 32 : papel === 'subtitulo' ? 20 : papel === 'legenda' ? 14 : 17, fontWeight: titulo ? '600' : '400' }}>{children}</Text>;
}
export function BotaoLab({ cores, titulo, aoTocar }: { cores: CoresLab; titulo: string; aoTocar: () => void }) {
  return <Pressable accessibilityRole="button" onPress={aoTocar} style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: espacoLab.lg, paddingVertical: espacoLab.sm, borderRadius: raioLab.botao, borderWidth: 1, borderColor: cores.borda, justifyContent: 'center', backgroundColor: pressed ? cores.superficie : cores.destaque })}>
    {({ pressed }) => <Text style={{ textAlign: 'center', fontSize: 17, fontWeight: '600', color: pressed ? cores.texto : cores.sobreDestaque }}>{titulo}</Text>}
  </Pressable>;
}
