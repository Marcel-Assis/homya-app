/* A janela de um benefício (só admin): o quê (nome e tipo) → quanto (moedas e estoque do mês) → se aparece em Recompensas →
   os códigos do parceiro, colados um por linha (só cupom e vale). Salvar grava o item e, se houver, os códigos novos; o aviso
   diz quantos entraram e quantos já existiam. */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Tag } from 'lucide-react-native';

import { Botao, Campo, Escolha, Grupo, Janela, LinhaChave, Texto, useAberta } from '@/components/ui';
import { useAviso } from '@/components/ui/Aviso';
import { ICONE_DO_ITEM } from './Moedas';
import {
  MAX_CODIGOS,
  TIPOS_DO_BENEFICIO,
  conferirBeneficio,
  formDe,
  fraseDoPreco,
  idDoNome,
  precisaDeCodigo,
  separarCodigos,
  type Beneficio,
  type FormBeneficio,
} from '@/dados/regras/beneficios';
import { milhar } from '@/dados/regras/moedas';

export function JanelaBeneficio({
  aberta,
  item,
  ids,
  aoFechar,
  salvar,
  colar,
}: {
  aberta: boolean;
  item: Beneficio | null;
  ids: string[];
  aoFechar: () => void;
  salvar: (f: FormBeneficio, id: string) => Promise<true | { erro: string }>;
  colar: (id: string, codigos: string[]) => Promise<{ novos: number; repetidos: number } | { erro: string }>;
}) {
  const aviso = useAviso();
  const { aberta: escolha, abrir } = useAberta();
  const [f, setF] = useState<FormBeneficio>(formDe(item));
  const [codigos, setCodigos] = useState('');
  const [erro, setErro] = useState<[keyof FormBeneficio | 'codigos' | 'geral', string] | null>(null);
  const [enviando, setEnviando] = useState(false);
  useEffect(() => {
    if (aberta) {
      setF(formDe(item));
      setCodigos('');
      setErro(null);
    }
  }, [aberta, item]);
  const mudar = (p: Partial<FormBeneficio>) => (setF(x => ({ ...x, ...p })), setErro(null));
  const lista = separarCodigos(codigos);
  const comCodigo = precisaDeCodigo(f.kind);
  const moedas = Number(f.coins.replace(/\D/g, ''));

  const enviar = async () => {
    const e = conferirBeneficio(f);
    if (e) return setErro(e);
    if (comCodigo && lista.length > MAX_CODIGOS) return setErro(['codigos', `Cole até ${MAX_CODIGOS} códigos por vez.`]);
    setEnviando(true);
    const id = item?.id ?? idDoNome(f.name, ids);
    const r = await salvar(f, id);
    if (r !== true) return (setEnviando(false), setErro(['geral', r.erro]));
    let frase = item ? 'Benefício salvo.' : 'Benefício criado.';
    if (comCodigo && lista.length) {
      const c = await colar(id, lista);
      if ('erro' in c) return (setEnviando(false), setErro(['codigos', c.erro]));
      frase += ` ${c.novos === 1 ? '1 código novo' : `${milhar(c.novos)} códigos novos`}${c.repetidos ? `, ${c.repetidos} já existiam` : ''}.`;
    }
    setEnviando(false);
    aviso(frase);
    aoFechar();
  };

  const err = (k: keyof FormBeneficio | 'codigos') => (erro && erro[0] === k ? erro[1] : null);
  return (
    <Janela aberta={aberta} titulo={item ? 'Benefício' : 'Novo benefício'} aoFechar={aoFechar}>
      <Campo rotulo="Nome" value={f.name} onChangeText={t => mudar({ name: t })} placeholder="Cupom de R$ 15 no mercado" maxLength={60} erro={err('name')} />
      <Grupo junto>
        <Escolha
          titulo="Tipo"
          icone={Tag}
          opcoes={TIPOS_DO_BENEFICIO}
          icones={v => ICONE_DO_ITEM[v]}
          valor={f.kind}
          aoEscolher={v => (mudar({ kind: v }), abrir('tipo'))}
          aberta={escolha === 'tipo'}
          aoAbrir={() => abrir('tipo')}
        />
      </Grupo>
      <Campo
        rotulo="Preço em moedas"
        value={f.coins}
        onChangeText={t => mudar({ coins: t.replace(/\D/g, '') })}
        keyboardType="number-pad"
        placeholder="1500"
        erro={err('coins')}
        aviso={fraseDoPreco(moedas)}
      />
      <Campo
        rotulo="Limite por mês"
        value={f.estoque}
        onChangeText={t => mudar({ estoque: t.replace(/\D/g, '') })}
        keyboardType="number-pad"
        placeholder="Sem limite"
        erro={err('estoque')}
      />
      <Grupo junto nota={comCodigo ? 'Ligado e sem código livre, o item aparece como esgotado.' : undefined}>
        <LinhaChave titulo="Aparece em Recompensas" ligado={f.active} aoMudar={v => mudar({ active: v })} />
      </Grupo>
      {comCodigo ? (
        <View className="mb-2">
          <Campo
            rotulo={item ? `Códigos do parceiro (${milhar(item.livres)} livres, ${milhar(item.usados)} usados)` : 'Códigos do parceiro'}
            value={codigos}
            onChangeText={t => (setCodigos(t), setErro(null))}
            multiline
            placeholder={'Um por linha\nHOMYA-7K2P\nHOMYA-Q9XM'}
            className="min-h-[120px] rounded-[20px]"
            erro={err('codigos')}
            aviso={lista.length ? `${milhar(lista.length)} ${lista.length === 1 ? 'código' : 'códigos'} para adicionar` : null}
          />
        </View>
      ) : null}
      <Botao titulo={item ? 'Salvar' : 'Criar benefício'} enviando={enviando} disabled={enviando} onPress={() => void enviar()} />
      {erro && erro[0] === 'geral' ? (
        <Texto estilo="detalhe" tom="atrasado" className="mt-2">
          {erro[1]}
        </Texto>
      ) : null}
    </Janela>
  );
}
