/* Seu perfil › Perfil: você, o que já fez na casa, o Título e as Bordas; Editar (foto e apelido) no alto, numa janela */
import { useState } from 'react';
import { Pressable } from 'react-native';

import { Texto } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { JanelaEditarPerfil, PaginaPerfil } from '@/components/eu/Perfil';
import { useSessao } from '@/dados/sessao';

export default function Pagina() {
  const { casa } = useSessao();
  const [editar, setEditar] = useState(false);
  return (
    <Tela titulo={casa?.display_name ?? 'Perfil'} voltar={['Seu perfil', '/voce']} direita={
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
