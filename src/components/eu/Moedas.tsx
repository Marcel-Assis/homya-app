/* As peças das moedas do Plus: a janela do item do catálogo (trocar ou escolher como objetivo; depois de trocar, o código do cupom
   ou do vale fica à vista para copiar) e o ícone de cada tipo de item. A troca espera o banco: o saldo e o código vêm de lá. */
import { useState } from 'react';
import { View } from 'react-native';
import { Gift, HeartHandshake, Sparkles, Ticket, type LucideIcon } from 'lucide-react-native';

import { Botao, Janela, Texto } from '@/components/ui';
import { detalheDoItem, milhar, type ItemDoCatalogo, type TipoDoItem } from '@/dados/regras/moedas';

export const ICONE_DO_ITEM: Record<TipoDoItem, LucideIcon> = { cupom: Ticket, enfeite: Sparkles, doacao: HeartHandshake, vale: Gift };

const DEPOIS: Record<TipoDoItem, string> = {
  cupom: 'Use o código no app ou na loja do parceiro. Ele também fica guardado nas suas trocas.',
  vale: 'Use o código no app ou na loja do vale. Ele também fica guardado nas suas trocas.',
  doacao: 'A doação entra no repasse do mês para a ONG. Obrigado!',
  enfeite: 'O enfeite já está liberado em Bordas e títulos.',
};

export function JanelaDoItem({
  item,
  saldo,
  objetivo,
  aoFechar,
  aoTrocar,
  aoEscolher,
}: {
  item: ItemDoCatalogo | null;
  saldo: number;
  objetivo: boolean;
  aoFechar: () => void;
  aoTrocar: (id: string) => Promise<{ code: string | null } | { erro: string }>;
  aoEscolher: (id: string | null) => void;
}) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [feito, setFeito] = useState<{ code: string | null } | null>(null);
  const fechar = () => {
    setErro('');
    setFeito(null);
    aoFechar();
  };
  if (!item) return null;
  const falta = item.coins - saldo;
  const esgotou = item.restam === 0;
  const trocar = async () => {
    setEnviando(true);
    setErro('');
    const r = await aoTrocar(item.id);
    setEnviando(false);
    if ('erro' in r) setErro(r.erro);
    else setFeito(r);
  };
  return (
    <Janela aberta titulo={feito ? 'Trocado' : 'Trocar moedas'} aoFechar={fechar}>
      <Texto estilo="titulo" className="mb-1">
        {item.name}
      </Texto>
      <Texto tom="suave" className="mb-6">
        {milhar(item.coins)} moedas{feito ? '' : ` · você tem ${milhar(saldo)}`}
      </Texto>
      {feito ? (
        <>
          {feito.code ? (
            <View className="mb-4 items-center rounded-[20px] bg-card px-4 py-5">
              <Texto estilo="rotulo" tom="suave" className="mb-2">
                Seu código
              </Texto>
              <Texto estilo="numero" selectable accessibilityLabel={`Código ${feito.code}`}>
                {feito.code}
              </Texto>
              <Texto estilo="detalhe" tom="suave" className="mt-2">
                Toque e segure para copiar
              </Texto>
            </View>
          ) : null}
          <Texto estilo="detalhe" tom="suave" className="mb-6">
            {DEPOIS[item.kind]}
          </Texto>
          <Botao titulo="Concluir" onPress={fechar} />
        </>
      ) : (
        <>
          {detalheDoItem(item, saldo) ? (
            <Texto estilo="detalhe" tom={esgotou ? 'atencao' : 'suave'} className="mb-4">
              {detalheDoItem(item, saldo)}
            </Texto>
          ) : null}
          <Botao
            titulo={falta > 0 ? `Faltam ${milhar(falta)} moedas` : `Trocar por ${milhar(item.coins)} moedas`}
            disabled={falta > 0 || esgotou || enviando}
            enviando={enviando}
            onPress={() => void trocar()}
          />
          {erro ? (
            <Texto estilo="detalhe" tom="atrasado" className="mt-2">
              {erro}
            </Texto>
          ) : null}
          <Botao
            tipo="texto"
            className="mt-3"
            titulo={objetivo ? 'Tirar do objetivo' : 'Escolher como objetivo'}
            onPress={() => {
              aoEscolher(objetivo ? null : item.id);
              fechar();
            }}
          />
        </>
      )}
    </Janela>
  );
}
