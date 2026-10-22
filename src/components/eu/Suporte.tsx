/* Código de suporte (SHEETS.supportcode do PWA): se a equipe pedir, a pessoa gera um código que vale 24 horas e deixa a equipe ver
   só dados técnicos da casa (versão, erros, quantidades). Precisa de internet: o código vem do banco (create_support_code). */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import * as Clipboard from 'expo-clipboard';

import { Botao, Grupo, Janela, Texto, useAviso } from '@/components/ui';
import { supabase } from '@/dados/supabase';

type Codigo = { code: string; expires_at: string } | null;
const FN = { ver: 'my_support_code', novo: 'create_support_code', cancelar: 'cancel_support_code' } as const;

export function JanelaSuporte({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const aviso = useAviso();
  const [codigo, setCodigo] = useState<Codigo>(null);
  const [enviando, setEnviando] = useState(false);
  const pedir = async (a: keyof typeof FN) => {
    if (a !== 'ver') setEnviando(true);
    const r = await supabase.rpc(FN[a]).then(
      x => x,
      () => ({ data: null, error: { message: '' } }),
    );
    setEnviando(false);
    if (r.error) return void (a !== 'ver' && aviso('Não deu para falar com o Homya. Confira a internet e tente de novo.'));
    setCodigo(a === 'cancelar' ? null : ((r.data as Codigo) ?? null));
    if (a === 'cancelar') aviso('Código cancelado');
  };
  useEffect(() => {
    if (aberta) void pedir('ver');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberta]);
  const vale = codigo && new Date(codigo.expires_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  return (
    <Janela aberta={aberta} titulo="Código de suporte" aoFechar={aoFechar}>
      <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
        Se a equipe do Homya pedir, gere um código e mande para ela. Com ele, a equipe vê só dados técnicos da sua casa por 24 horas.
      </Texto>
      <Grupo rotulo="A equipe vê">
        <Texto className="px-4 py-3">Versão do app e aparelho de cada pessoa</Texto>
        <Texto className="px-4 py-3">Erros do app e mudanças esperando internet</Texto>
        <Texto className="px-4 py-3">Quantas tarefas, itens, compras e contas a casa tem</Texto>
      </Grupo>
      <Grupo rotulo="A equipe não vê">
        <Texto className="px-4 py-3">Nomes, tarefas, itens da lista, contas, valores e o mural</Texto>
      </Grupo>
      {codigo ? (
        <View className="mb-6 items-center">
          <Texto estilo="numero" accessibilityLabel={`Código ${codigo.code.split('').join(' ')}`} className="tracking-widest" selectable>
            {codigo.code}
          </Texto>
          <Texto estilo="detalhe" tom="suave" className="mb-4">{`Vale até ${vale}`}</Texto>
          <Botao titulo="Copiar" tipo="contorno" className="mb-2 self-stretch" onPress={() => void Clipboard.setStringAsync(codigo.code).then(() => aviso('Código copiado'))} />
          <Botao titulo="Cancelar código" tipo="perigo" className="self-stretch" enviando={enviando} onPress={() => void pedir('cancelar')} />
        </View>
      ) : (
        <Botao titulo="Gerar código" enviando={enviando} onPress={() => void pedir('novo')} />
      )}
    </Janela>
  );
}
