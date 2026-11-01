/* Nota fiscal pelo QR (SHEETS.nfce do PWA): a câmera lê o QR no pé da nota (ou a pessoa cola o link do QR ou o texto da página da nota), a função nfce do
   servidor lê os itens no site da Sefaz e a compra entra com o nome, o peso e o valor de cada um, como saíram no caixa.
   O nome que a casa já usa vale (o mesmo código de barras, ou o mesmo código no mesmo mercado). A mesma nota lida de novo
   não vira outra compra. O que estava no carrinho sai da lista (a nota é o registro), com Desfazer. */
import { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Linking from 'expo-linking';
import { Receipt } from 'lucide-react-native';

import { Botao, Campo, Grupo, Janela, Linha, Texto, Vazio, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { versaoDoApp } from '@/dados/equipe';
import { useIdas } from '@/dados/idas';
import { avisoDaNota, lerColado, lerTextoDaNota, lojaDaNota, nomeConhecido, nomeDaNota, pagoNaNota, qtdDaNota, type LidaNota, type Nota } from '@/dados/regras/compras';
import { notaPeloCelular } from '@/dados/regras/paginaDaNota';
import { supabase } from '@/dados/supabase';
import { brl, curto } from '@/lib/datas';
import { prepararLeitorDeCodigos } from '@/lib/leitorDeCodigos';

/* na web, o leitor do QR e do código de barras vem do próprio site (sem ele a câmera não reconhecia nada no iPhone) */
prepararLeitorDeCodigos();

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
const p2 = (x: number) => String(x).padStart(2, '0');

export function JanelaNota({ aberta, aoFechar, loja }: { aberta: boolean; aoFechar: () => void; loja?: string }) {
  return (
    <Janela aberta={aberta} titulo="Nota fiscal" aoFechar={aoFechar}>
      {aberta ? <Leitor aoFechar={aoFechar} loja={loja} /> : null}
    </Janela>
  );
}

function Leitor({ aoFechar, loja }: { aoFechar: () => void; loja?: string }) {
  const { dados } = useDados();
  const { registrarNota } = useIdas();
  const aviso = useAviso();
  const [permissao, pedir] = useCameraPermissions();
  const [link, setLink] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [lida, setLida] = useState<LidaNota | null>(null);
  const [nota, setNota] = useState<Nota | null>(null);
  const [falha, setFalha] = useState<string | null>(null);
  const [lendo, setLendo] = useState(false);
  const [texto, setTexto] = useState('');
  const [erroTexto, setErroTexto] = useState<string | null>(null);
  const ocupado = useRef(false);

  /* os itens: primeiro pelo próprio celular (a Sefaz de SP e a do RJ recusam o servidor desde 30/10/2026, mas abrem para a pessoa,
     como no navegador); se não der, pela função nfce do servidor, na região de São Paulo. Na web o navegador não deixa ler outro site. */
  const buscar = async (r: LidaNota) => {
    setFalha(null);
    if (!r.url) return setFalha('Não deu para ler os itens desta nota.');
    setLendo(true);
    if (Platform.OS !== 'web') {
      const daqui = await notaPeloCelular(r.url);
      if (daqui) {
        setLendo(false);
        return setNota(daqui);
      }
    }
    let motivo: string | null = null, nt: Nota | null = null;
    try {
      const res = await supabase.functions.invoke('nfce', { body: { url: r.url, v: versaoDoApp() }, headers: { 'x-region': 'sa-east-1' } });
      nt = (res.data as { nota?: Nota } | null)?.nota ?? null;
      if (res.error) {
        try {
          motivo = ((await (res.error as { context?: Response }).context?.json?.()) as { motivo?: string } | undefined)?.motivo ?? null;
        } catch {
          motivo = null;
        }
      }
    } catch {
      motivo = 'rede';
    }
    setLendo(false);
    if (nt && Array.isArray(nt.items) && nt.items.length) return setNota(nt);
    setFalha(avisoDaNota(motivo));
  };
  const ler = (txt: string) => {
    if (ocupado.current) return;
    const c = lerColado(txt);
    if ('erro' in c) {
      setLink(String(txt || '').slice(0, 60000));
      return setErro(c.erro);
    }
    ocupado.current = true;
    setErro(null);
    setLida(c.lida);
    if (c.nota) return setNota(c.nota); // o texto da página já trouxe os itens
    void buscar(c.lida);
  };
  const outra = () => {
    ocupado.current = false;
    setLida(null);
    setNota(null);
    setFalha(null);
    setLink('');
    setTexto('');
    setErroTexto(null);
  };
  /* plano B: o texto copiado da página da nota vira os itens */
  const lerTexto = () => {
    const nt = lerTextoDaNota(texto);
    if (!nt) return setErroTexto(texto.trim() ? 'Não achei os itens nesse texto. Na página da nota, use Selecionar tudo antes de Copiar e cole tudo aqui.' : 'Cole aqui o texto da página da nota.');
    setErroTexto(null);
    setNota(nt);
  };

  if (nota && lida) {
    const conhecido = nomeConhecido(lida.chave.slice(6, 20), dados.itensIdas, dados.idas);
    const carrinho = dados.compras.filter(i => i.checked).length;
    return (
      <>
        <Texto estilo="numero" className="px-2">
          {brl(pagoNaNota(nota))}
        </Texto>
        <Texto tom="suave" className="mb-5 px-2">
          {[n(nota.items.length, 'item', 'itens'), lojaDaNota(nota.store), nota.date ? curto(nota.date.slice(0, 10)) : '', Number(nota.discount) > 0 ? `${brl(Number(nota.discount))} de desconto` : '']
            .filter(Boolean)
            .join(' · ')}
        </Texto>
        <Grupo
          rotulo="Itens da nota"
          nota={`${carrinho ? `A compra fica com os itens da nota, e ${carrinho === 1 ? 'o item do carrinho sai' : `os ${carrinho} itens do carrinho saem`} da lista.` : 'A compra entra no Histórico com estes itens.'} Depois, na compra, toque num item para trocar o nome: as próximas notas já vêm com ele.`}>
          {nota.items.map((i, k) => (
            <Linha
              key={k}
              titulo={conhecido(i)?.title || nomeDaNota(i.name)}
              detalhe={`${qtdDaNota(i)}${i.unit_price != null && Number(i.qty) !== 1 ? ` × ${brl(Number(i.unit_price))}` : ''}`}
              valor={brl(Number(i.total))}
            />
          ))}
        </Grupo>
        <Botao
          titulo="Registrar compra"
          onPress={() => {
            const r = registrarNota(nota, lida, loja);
            if (!r) return;
            aoFechar();
            if (r.repetida) return aviso('Essa nota já está no Histórico');
            aviso(r.carrinho ? `Compra salva: ${brl(r.ida.total)}. ${r.carrinho === 1 ? 'O item do carrinho saiu' : `Os ${r.carrinho} itens do carrinho saíram`} da lista` : `Compra salva: ${brl(r.ida.total)}, no Histórico`, { desfazer: r.desfazer });
          }}
        />
      </>
    );
  }

  if (lida)
    return (
      <>
        <Grupo>
          <Linha titulo="Mercado" valor={`CNPJ ${lida.cnpj}`} />
          <Linha titulo="Quando" valor={`${lida.dia ? `${p2(lida.dia)}/` : ''}${p2(lida.mes)}/${lida.ano}${lida.uf ? ` · ${lida.uf}` : ''}`} />
          <Linha titulo="Nota" valor={`nº ${lida.num}`} />
          {lida.total ? <Linha titulo="Total da nota" valor={brl(lida.total)} /> : null}
        </Grupo>
        <Texto tom="suave" className="mb-5 px-2" accessibilityLiveRegion="polite">
          {lendo ? 'Lendo os itens da nota…' : (falha ?? '')}
        </Texto>
        {!lendo && lida.url ? (
          <>
            <Grupo rotulo="Ler pelo site da Sefaz">
              <Linha titulo="Abrir a nota" icone={Receipt} aoTocar={() => void Linking.openURL(lida.url!)} />
            </Grupo>
            <Campo
              rotulo="Cole aqui o texto da nota"
              value={texto}
              onChangeText={v => (setTexto(v), setErroTexto(null))}
              placeholder="Na página da nota: toque e segure, Selecionar tudo, Copiar"
              multiline
              maxLength={60000}
              className="min-h-[120px] rounded-lg"
              textAlignVertical="top"
              erro={erroTexto}
            />
            <Botao titulo="Ler o texto" onPress={lerTexto} />
            <Botao titulo="Tentar de novo" tipo="contorno" className="mt-2" onPress={() => void buscar(lida)} />
          </>
        ) : null}
        {!lendo ? <Botao titulo="Ler outra" tipo="texto" className="mt-2" onPress={outra} /> : null}
      </>
    );

  return (
    <>
      {permissao?.granted ? (
        <>
          <View className="mb-3 aspect-square overflow-hidden rounded-lg border border-border bg-capa">
            <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={r => ler(r.data)} />
          </View>
          <Texto estilo="detalhe" tom="suave" className="mb-5 px-2">
            Aponte para o QR no pé da nota. Não pegou? Afaste um pouco o celular, com luz, ou cole o link abaixo.
          </Texto>
        </>
      ) : (
        <Grupo>
          <Vazio
            icone={Receipt}
            titulo="Ler o QR da nota"
            texto={permissao && !permissao.canAskAgain ? 'A câmera está bloqueada para o Homya. Libere nos ajustes do celular, ou cole o link abaixo.' : 'A compra entra com os itens, o peso e o valor de cada um, como saíram no caixa.'}
            botao={permissao && !permissao.canAskAgain ? undefined : { titulo: 'Usar a câmera', aoTocar: () => void pedir() }}
          />
        </Grupo>
      )}
      <Campo
        rotulo="Ou cole o link do QR ou o texto da nota"
        value={link}
        onChangeText={v => (setLink(v), setErro(null))}
        placeholder="https://… ou o texto da página da nota"
        autoCapitalize="none"
        multiline
        maxLength={60000}
        className="min-h-[88px] rounded-lg"
        textAlignVertical="top"
        erro={erro}
      />
      <Texto estilo="detalhe" tom="suave" className="mb-3 px-2">
        Os itens não vieram? Abra a nota, toque e segure na página, Selecionar tudo, Copiar, e cole aqui.
      </Texto>
      <Botao titulo="Ler" onPress={() => ler(link)} disabled={!link.trim()} />
    </>
  );
}
