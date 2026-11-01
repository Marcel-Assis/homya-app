/* Adicionar pelo código de barras (como no PWA, shop-mercado.js): a câmera lê o código e o item entra na lista com o nome
   que a casa já deu a ele (ou que veio numa nota). Código que ninguém leu: o nome que saiu nas notas de outras casas; sem ele,
   a pessoa escreve uma vez e a casa toda passa a achar. A câmera continua lendo o próximo; "Na lista agora" mostra o que entrou. */
import { useRef, useState } from 'react';
import { View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Check, ScanBarcode } from 'lucide-react-native';

import { Botao, Campo, Grupo, Icone, Janela, Linha, Texto, Vazio, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { eanNorm, nomeDoEan } from '@/dados/regras/compras';
import { prepararLeitorDeCodigos } from '@/lib/leitorDeCodigos';

/* na web, o leitor do QR e do código de barras vem do próprio site (sem ele a câmera não reconhecia nada no iPhone) */
prepararLeitorDeCodigos();

export function JanelaCodigo({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Código de barras" aoFechar={aoFechar}>
      {aberta ? <Leitor aoFechar={aoFechar} /> : null}
    </Janela>
  );
}

function Leitor({ aoFechar }: { aoFechar: () => void }) {
  const { dados } = useDados();
  const { anotarItem, lembrarEan, buscarEan } = useCompras();
  const aviso = useAviso();
  const [permissao, pedir] = useCameraPermissions();
  const [buscando, setBuscando] = useState(false);
  const [perguntar, setPerguntar] = useState<string | null>(null); // o código sem nome
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [pos, setPos] = useState<string[]>([]);
  const ultimo = useRef({ c: '', em: 0 });

  const por = (t: string) => {
    const r = anotarItem(t, dados.frequentes.find(f => f.title === t)?.quantity ?? null);
    if (r.ja) return aviso(`${r.ja.title} já está na lista`);
    if (!r.titulo) return;
    setPos(xs => [r.titulo!, ...xs.filter(x => x !== r.titulo)].slice(0, 6));
    aviso(`Na lista: ${r.titulo}`, { desfazer: r.desfazer });
  };
  const leu = async (bruto: string) => {
    const c = eanNorm(bruto);
    if (!c || buscando || perguntar || (c === ultimo.current.c && Date.now() - ultimo.current.em < 3000)) return;
    ultimo.current = { c, em: Date.now() };
    let t: string | null = nomeDoEan(c, dados.eans, dados.itensIdas);
    if (!t) {
      setBuscando(true);
      t = await buscarEan(c);
      setBuscando(false);
    }
    if (t) por(t);
    else {
      setPerguntar(c);
      setNome('');
    }
  };
  const salvarNome = () => {
    const t = nome.replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!t) return setErro('Escreva o nome do produto, como Leite integral.');
    lembrarEan(perguntar!, t);
    setPerguntar(null);
    por(t);
  };

  if (perguntar)
    return (
      <>
        <Texto tom="suave" className="mb-4 px-2">
          Ninguém da casa leu este código ainda. Como se chama o produto?
        </Texto>
        <Campo
          rotulo="Nome do produto"
          value={nome}
          onChangeText={v => {
            setNome(v);
            setErro(null);
          }}
          placeholder="Leite integral 1 L"
          returnKeyType="done"
          onSubmitEditing={salvarNome}
          erro={erro}
        />
        <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
          {`Código ${perguntar}. Da próxima vez, a casa toda já acha o nome pelo código.`}
        </Texto>
        <Botao titulo="Pôr na lista" onPress={salvarNome} />
        <Botao titulo="Ler outro" tipo="texto" className="mt-2" onPress={() => setPerguntar(null)} />
      </>
    );

  return (
    <>
      {permissao?.granted ? (
        <View className="mb-3 aspect-[4/3] overflow-hidden rounded-lg border border-border bg-capa">
          <CameraView
            style={{ flex: 1 }}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
            onBarcodeScanned={r => void leu(r.data)}
          />
        </View>
      ) : (
        <Grupo>
          <Vazio
            icone={ScanBarcode}
            titulo="Ler o código de barras"
            texto={permissao && !permissao.canAskAgain ? 'A câmera está bloqueada para o Homya. Libere nos ajustes do celular.' : 'O Homya usa a câmera só para ler o código e pôr o produto na lista.'}
            botao={permissao && !permissao.canAskAgain ? undefined : { titulo: 'Usar a câmera', aoTocar: () => void pedir() }}
          />
        </Grupo>
      )}
      {permissao?.granted ? (
        <Texto estilo="detalhe" tom="suave" className="mb-5 px-2" accessibilityLiveRegion="polite">
          {buscando ? 'Procurando o nome…' : 'Aponte para o código de barras do produto.'}
        </Texto>
      ) : null}
      {pos.length ? (
        <Grupo rotulo="Na lista agora">
          {pos.map(t => (
            <Linha key={t} titulo={t} direita={<Icone icone={Check} tamanho={18} cor="success" />} />
          ))}
        </Grupo>
      ) : null}
      <Botao titulo="Pronto" tipo="contorno" onPress={aoFechar} />
    </>
  );
}
