/* O convite para a casa: o link (homya.app/?convite=CÓDIGO, que o PWA e o app abrem direto na casa) pela folha de compartilhar do
   aparelho, ou copiado. Logo depois de criar a casa, a janela "Casa criada!" pede o convite uma vez (SHEETS.invitenow do PWA).
   A mesma janela abre quando a pessoa pede (o "Me mostre" do Próximo passo, a busca e a Ajuda: /casa?abrir=convite).
   Convite com motivo (Gus 12/12/2026, print c1): abrirConvite('a luz') diz por que chamar ("para dividir a luz"); a mensagem
   nunca leva nada das contas (Gus: "no compartilhar não coloque a conta"), só quem chama, o código e o link (mensagemDoConvite). */
import { useCallback, useEffect, useState } from 'react';
import { Linking, Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

import { useAviso } from '@/components/ui';
import { gravar, ler } from '@/lib/guardado';
import { useDados } from './dados';
import { useSessao } from './sessao';
import { mensagemDoConvite } from './regras/boasvindas';
import { casaEsperaAlguem, NUNCA_OFERECIDO, podeOferecerDeNovo, type JaOferecido, type OfertaDoConvite } from './regras/convite';
import { medir } from './uso';

const PEDIR = 'homya-convidar';
let ouvir: ((id: string | null) => void) | null = null;
let ouvirPedido: ((v: string | boolean) => void) | null = null;
/* a casa acabou de ser criada (e não é de quem mora sozinho): a janela abre uma vez */
export function pedirConvite(casaId: string) {
  gravar(PEDIR, casaId);
  ouvir?.(casaId);
}

/* a pessoa pediu para convidar: a janela abre por cima da tela onde ela está (fica só na memória) */
export function abrirConvite(motivo?: string) {
  ouvirPedido?.(motivo || true);
}

/* ao criar uma conta ou uma tarefa que se repete: oferece o convite a quem ainda está sozinho(a) na casa (regras/convite.ts) */
const OFERECIDO = 'homya-convite-oferecido';
let ouvirOferta: ((o: OfertaDoConvite) => boolean) | null = null;
export function oferecerConvite(o: OfertaDoConvite) {
  void ler<JaOferecido>(OFERECIDO, NUNCA_OFERECIDO).then(x => {
    if (!podeOferecerDeNovo(x, Date.now())) return;
    /* depois de a janela do + fechar, para uma não abrir por cima da outra */
    setTimeout(() => {
      if (ouvirOferta?.(o)) void gravar(OFERECIDO, { n: x.n + 1, em: Date.now() });
    }, 1200);
  });
}

export function useConvite() {
  const { casa } = useSessao();
  const { dados, eu } = useDados();
  const aviso = useAviso();
  const codigo = dados.casa.convite || casa?.invite_code || null;
  const link = codigo ? `https://homya.app/?convite=${encodeURIComponent(codigo)}` : null;
  const quem = dados.membros.find(m => m.user_id === eu)?.display_name ?? '';
  const mensagem = codigo && link ? mensagemDoConvite(quem, codigo, link) : null;
  const copiar = useCallback(async () => {
    if (!mensagem) return;
    await Clipboard.setStringAsync(mensagem);
    medir('invite', { de: 'copiar' }); // o painel conta as casas que mandaram convite (aba Funil)
    aviso('Convite copiado');
  }, [mensagem, aviso]);
  const mandar = useCallback(async () => {
    if (!mensagem || !link) return;
    try {
      const r = await Share.share({ message: mensagem, url: link, title: 'Convite para o Homya' });
      if (r.action !== Share.dismissedAction) medir('invite', { de: 'link' });
    } catch {
      await copiar();
    }
  }, [mensagem, link, copiar]);
  /* "Mandar pelo WhatsApp" (print c1): abre o WhatsApp com a mensagem pronta; sem ele, a folha de compartilhar do aparelho */
  const whatsapp = useCallback(async () => {
    if (!mensagem) return;
    try {
      await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(mensagem)}`);
      medir('invite', { de: 'whatsapp' });
    } catch {
      await mandar();
    }
  }, [mensagem, mandar]);
  return { codigo, link, mensagem, mandar, copiar, whatsapp };
}

/* a janela "Casa criada!": aberta enquanto a casa aberta é a que pediu o convite e ainda não tem mais ninguém;
   ou "Convidar para a casa", quando a pessoa pediu (abrirConvite) */
export function useConvidarAgora() {
  const { casa } = useSessao();
  const { dados, eu } = useDados();
  const [oferta, setOferta] = useState<OfertaDoConvite | null>(null);
  const [pedida, setPedida] = useState<string | null>(null);
  const [pedido, setPedido] = useState<string | boolean>(false);
  useEffect(() => {
    ler<string | null>(PEDIR, null).then(setPedida);
    ouvir = setPedida;
    ouvirPedido = setPedido;
    return () => void ((ouvir = null), (ouvirPedido = null));
  }, []);
  const espera = !!casa && casaEsperaAlguem(dados.membros, dados.casa.sozinho, eu);
  useEffect(() => {
    ouvirOferta = o => {
      if (espera) setOferta(o);
      return espera;
    };
    return () => void (ouvirOferta = null);
  }, [espera]);
  const fechar = useCallback(() => {
    setPedida(null);
    setPedido(false);
    setOferta(null);
    gravar(PEDIR, null);
  }, []);
  const criada = !!casa && pedida === casa.id && dados.membros.length < 2;
  const aOferta = espera ? oferta : null;
  return { aberta: criada || (!!casa && !!pedido) || !!aOferta, oferta: aOferta, criada, fechar, motivo: typeof pedido === 'string' ? pedido : null };
}
