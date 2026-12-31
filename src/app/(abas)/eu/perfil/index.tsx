/* Ajustes › Perfil: a foto, o apelido e as tarefas feitas (DEC-M-249) */
import { useState } from 'react';
import { Pressable } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { Texto } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { JanelaEditarPerfil, PaginaPerfil } from '@/components/eu/Perfil';

export default function Pagina() {
  const [editar, setEditar] = useState(false);
  /* o voltar leva para onde a pessoa estava: Você, Quem mora ou Ajustes (DEC-M-258) */
  const { de } = useLocalSearchParams<{ de?: string }>();
  const voltar: [string, '/eu' | '/casa/moradores' | '/voce'] = de === 'eu' ? ['Você', '/eu'] : de === 'moradores' ? ['Quem mora', '/casa/moradores'] : ['Ajustes', '/voce'];
  return (
    <Tela titulo="Seu perfil" voltar={voltar} direita={
        <Pressable accessibilityRole="button" onPress={() => setEditar(true)} className="min-h-toque justify-center px-2 active:opacity-70">
          <Texto tom="destaque" className="font-media">
            Editar
          </Texto>
        </Pressable>
      }>
      <PaginaPerfil aoEditar={() => setEditar(true)} />
      {editar ? <JanelaEditarPerfil aberta aoFechar={() => setEditar(false)} /> : null}
    </Tela>
  );
}
