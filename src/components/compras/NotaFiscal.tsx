/* Nota fiscal pelo QR (SHEETS.nfce do PWA): a câmera lê o QR no pé da nota (ou a pessoa cola o link do QR ou o texto da página da nota), a função nfce do
   servidor lê os itens no site da Sefaz e a compra entra com o nome, o peso e o valor de cada um, como saíram no caixa.
   O nome que a casa já usa vale (o mesmo código de barras, ou o mesmo código no mesmo mercado). A mesma nota lida de novo
   não vira outra compra. O que estava no carrinho sai da lista (a nota é o registro), com Desfazer. */
import { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { useCameraPermissions } from 'expo-camera';
import { Receipt } from 'lucide-react-native';

import { Botao, Campo, Grupo, Janela, Linha, Texto, Vazio, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useCompartilharPrecos, versaoDoApp } from '@/dados/equipe';
import { useIdas } from '@/dados/idas';
import { avisoDaNota, lerColado, lerValor, lojaDaNota, nomeConhecido, nomeDaNota, pagoNaNota, qtdDaNota, TOTAL_DA_COMPRA, type LidaNota, type Nota } from '@/dados/regras/compras';
import { notaPeloCelular, type ResultadoDaPagina } from '@/dados/regras/paginaDaNota';
import { supabase } from '@/dados/supabase';
import { brl, curto } from '@/lib/datas';

import { CameraLeitora } from './CameraLeitora';
import { NotaNaPagina } from './NotaNaPagina';
import { CampoDinheiro } from './pecas';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
const p2 = (x: number) => String(x).padStart(2, '0');

/* aoSalvo: quem abriu a leitura de dentro de outra janela (o Novo gasto) fecha as duas só quando a compra entrou; desistir fecha só a leitura */
export function JanelaNota({ aberta, aoFechar, loja, aoSalvo }: { aberta: boolean; aoFechar: () => void; loja?: string; aoSalvo?: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Nota fiscal" aoFechar={aoFechar}>
      {aberta ? <Leitor aoFechar={aoSalvo ?? aoFechar} loja={loja} /> : null}
    </Janela>
  );
}

function Leitor({ aoFechar, loja }: { aoFechar: () => void; loja?: string }) {
  const { dados } = useDados();
  const { registrarNota } = useIdas();
  const aviso = useAviso();
  const precos = useCompartilharPrecos();
  const [permissao, pedir] = useCameraPermissions();
  const [link, setLink] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [lida, setLida] = useState<LidaNota | null>(null);
  const [nota, setNota] = useState<Nota | null>(null);
  const [falha, setFalha] = useState<string | null>(null);
  const [lendo, setLendo] = useState(false);
  const [total, setTotal] = useState('');
  const [erroTotal, setErroTotal] = useState<string | null>(null);
  const ocupado = useRef(false);
  const [pagina, setPagina] = useState<string | null>(null);
  const fimDaPagina = useRef<((r: ResultadoDaPagina) => void) | null>(null);
  // abre a página da nota escondida (NotaNaPagina) e espera a leitura dela
  const pelaPagina = (url: string) =>
    new Promise<ResultadoDaPagina>(res => {
      fimDaPagina.current = res;
      setPagina(url);
    });
  const paginaLida = (r: ResultadoDaPagina) => {
    setPagina(null);
    const f = fimDaPagina.current;
    fimDaPagina.current = null;
    f?.(r);
  };

  /* os itens: primeiro pelo próprio celular (a Sefaz de SP e a do RJ recusam o servidor desde 30/10/2026, mas abrem para a pessoa,
     como no navegador): a página aberta no app, escondida, como no Safari (NotaNaPagina); depois o pedido simples; por fim a função
     nfce do servidor, na região de São Paulo (vale para os estados que não bloqueiam). Na web o navegador não deixa ler outro site.
     Se a Sefaz mostrou a página de bloqueio, o aviso diz isso (o servidor também é bloqueado, então não adianta tentar). */
  const buscar = async (r: LidaNota) => {
    setFalha(null);
    if (!r.url) return setFalha('Não deu para ler os itens desta nota. Escreva o total para anotar a compra.');
    setLendo(true);
    if (Platform.OS !== 'web') {
      const pg = await pelaPagina(r.url);
      if (pg && 'nota' in pg) {
        setLendo(false);
        return setNota(pg.nota);
      }
      const daqui = await notaPeloCelular(r.url);
      if (daqui) {
        setLendo(false);
        return setNota(daqui);
      }
      if (pg && 'motivo' in pg) {
        setLendo(false);
        return setFalha(avisoDaNota(pg.motivo));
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
    setTotal(c.lida.total ? c.lida.total.toFixed(2).replace('.', ',') : ''); // o QR em contingência já traz o total
    if (c.nota) return setNota(c.nota); // o texto da página já trouxe os itens
    void buscar(c.lida);
  };
  const outra = () => {
    ocupado.current = false;
    setLida(null);
    setNota(null);
    setFalha(null);
    setLink('');
    setTotal('');
    setErroTotal(null);
  };
  const registrar = (nt: Nota, ld: LidaNota) => {
    const r = registrarNota(nt, ld, loja);
    if (!r) return;
    aoFechar();
    if (r.repetida) return aviso('Essa nota já está no Histórico');
    aviso(r.carrinho ? `Compra salva: ${brl(r.ida.total)}. ${r.carrinho === 1 ? 'O item do carrinho saiu' : `Os ${r.carrinho} itens do carrinho saíram`} da lista` : `Compra salva: ${brl(r.ida.total)}, no Histórico`, { desfazer: r.desfazer });
  };
  /* sem os itens (a Sefaz do RJ e a de SP recusam o servidor, e na web o navegador não deixa ler o site dela): a compra entra com o
     total que a pessoa digita, com o mercado e o dia do QR, num toque (sem a página dos itens). Os itens vêm pelo app no celular, que abre a página da Sefaz do aparelho. */
  const soTotal = () => {
    if (!lida) return;
    const v = lerValor(total);
    if (!v) return setErroTotal('Digite o total da nota, como está no pé dela.');
    setErroTotal(null);
    const dia = lida.dia ? `${lida.ano}-${p2(lida.mes)}-${p2(lida.dia)}` : null;
    const doCnpj = dados.idas.find(c => c.cnpj === lida.cnpj.replace(/\D/g, '') && c.store)?.store;
    registrar({ store: doCnpj ?? null, date: dia, items: [{ name: TOTAL_DA_COMPRA, code: null, ean: null, qty: 1, unit: 'un', total: v, unit_price: null }], discount: 0, paid: v }, lida);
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
        {precos.perguntar ? (
          /* a pergunta vem uma vez, na primeira nota (F-022, DEC-M-002): o "sim" também compartilha os preços desta nota */
          <>
            <Grupo
              rotulo="Compartilhar os preços?"
              nota="Ajudam quem compra na sua cidade a achar o mercado mais barato. Só aparecem quando 2 casas ou mais compraram o mesmo item. A pergunta vem uma vez; dá para mudar em Ajustes › Privacidade e dados.">
              <Linha titulo="Os preços desta e das próximas notas" detalhe="Sem o seu nome e sem o da casa" icone={Receipt} />
            </Grupo>
            <Botao
              titulo="Compartilhar e registrar"
              onPress={() => {
                precos.mudar(true);
                if (lida.url) supabase.functions.invoke('nfce', { body: { url: lida.url, v: versaoDoApp(), compartilhar: true }, headers: { 'x-region': 'sa-east-1' } }).catch(() => {});
                registrar(nota, lida);
              }}
            />
            <Botao
              titulo="Registrar sem compartilhar"
              tipo="contorno"
              className="mt-2"
              onPress={() => {
                precos.mudar(false);
                registrar(nota, lida);
              }}
            />
          </>
        ) : (
          <Botao
            titulo="Registrar compra"
            onPress={() => registrar(nota, lida)}
          />
        )}
      </>
    );
  }

  const mercadoDaNota = lida ? dados.idas.find(c => c.cnpj === lida.cnpj.replace(/\D/g, '') && c.store)?.store : null;
  if (lida)
    return (
      <>
        <Grupo>
          {/* o nome do mercado, não o CNPJ (pente fino de UX, Gus 13/12/2026); sem nome conhecido, a linha não aparece */}
          {mercadoDaNota ? <Linha titulo="Mercado" valor={mercadoDaNota} /> : null}
          <Linha titulo="Quando" valor={`${lida.dia ? `${p2(lida.dia)}/` : ''}${p2(lida.mes)}/${lida.ano}${lida.uf ? ` · ${lida.uf}` : ''}`} />
          <Linha titulo="Nota" valor={`nº ${lida.num}`} />
          {lida.total ? <Linha titulo="Total da nota" valor={brl(lida.total)} /> : null}
        </Grupo>
        <Texto tom="suave" className="mb-5 px-2" accessibilityLiveRegion="polite">
          {lendo ? 'Lendo os itens da nota…' : (falha ?? '')}
        </Texto>
        {pagina ? <NotaNaPagina key={pagina} url={pagina} aoTerminar={paginaLida} /> : null}
        {!lendo && falha ? (
          <>
            <CampoDinheiro rotulo="Total da nota" valor={total} aoMudar={v => (setTotal(v), setErroTotal(null))} erro={erroTotal} aoEnviar={soTotal} />
            {Platform.OS === 'web' ? (
              <Texto estilo="detalhe" tom="suave" className="mb-3 px-2">
                Para a compra entrar com cada item, leia esta nota pelo app do Homya no celular.
              </Texto>
            ) : null}
            <Botao titulo={lerValor(total) ? `Registrar ${brl(lerValor(total)!)}` : 'Registrar compra'} onPress={soTotal} />
            {lida.url ? <Botao titulo="Tentar de novo" tipo="contorno" className="mt-2" onPress={() => void buscar(lida)} /> : null}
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
            <CameraLeitora tipos={['qr']} aoLer={ler} />
          </View>
          <Texto estilo="detalhe" tom="suave" className="mb-5 px-2">
            Aponte para o QR no pé da nota. Não pegou? Afaste um pouco o celular, com luz.
          </Texto>
        </>
      ) : (
        <Grupo>
          <Vazio
            icone={Receipt}
            titulo="Ler o QR da nota"
            texto={permissao && !permissao.canAskAgain ? 'A câmera está bloqueada para o Homya. Libere nos ajustes do celular, ou cole o link abaixo.' : Platform.OS === 'web' ? 'No site, a compra entra pelo total da nota. Para entrar com cada item, leia a nota pelo app do Homya no celular.' : 'A compra entra com os itens, o peso e o valor de cada um, como saíram no caixa.'}
            botao={permissao && !permissao.canAskAgain ? undefined : { titulo: 'Usar a câmera', aoTocar: () => void pedir() }}
          />
        </Grupo>
      )}
      <Campo
        rotulo="Ou cole o link do QR"
        value={link}
        onChangeText={v => (setLink(v), setErro(null))}
        placeholder="https://…"
        autoCapitalize="none"
        multiline
        maxLength={60000}
        className="min-h-[88px] rounded-lg"
        textAlignVertical="top"
        erro={erro}
      />
      <Botao titulo="Ler" onPress={() => ler(link)} disabled={!link.trim()} />
    </>
  );
}
