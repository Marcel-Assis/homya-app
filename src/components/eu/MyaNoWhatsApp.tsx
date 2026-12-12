/* Sua Mya › WhatsApp (piloto, 12/12/2026; só com a flag homya_2): conectar o WhatsApp da pessoa à Mya, conferir quem mandou o código,
   confirmar na tela de permissão, escolher a casa de sempre e desconectar. Peças da Seda, cores só por token. Layout aguardando o ok
   do Gus (prints no PR do piloto): por isso fica atrás da flag do piloto. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MessageCircle } from 'lucide-react-native';

import { BotaoSeda, CartaoVidro, Pilula, PilulasEscolha, useAviso } from '@/components/ui';
import { useHomya2Liberado } from '@/dados/homya2';
import { useSessao } from '@/dados/sessao';
import { abrirWhatsApp, confirmar, criarCodigo, desconectar, ehFalha, escolherCasaDeSempre, estadoDoCodigo, lerConexoes, usadoHa, type Codigo, type Conexao, type FalhaWhatsApp } from '@/dados/whatsapp';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const FALHA: Record<FalhaWhatsApp, string> = {
  piloto: 'A Mya no WhatsApp ainda não foi liberada para a sua conta.',
  pausado: 'A Mya no WhatsApp está pausada agora. Tente mais tarde.',
  limite: 'Muitos códigos em pouco tempo. Espere uma hora e tente de novo.',
  rede: 'Não deu para falar com o Homya. Confira a internet.',
};

export function MyaNoWhatsApp() {
  const liberado = useHomya2Liberado();
  if (!liberado) return null;
  return <Conteudo />;
}

function Conteudo() {
  const { cores } = useSeda();
  const aviso = useAviso();
  const { casas } = useSessao();
  const [conexoes, setConexoes] = useState<Conexao[] | null>(null);
  const [falha, setFalha] = useState<FalhaWhatsApp | null>(null);
  const [codigo, setCodigo] = useState<Codigo | null>(null);
  const [rotulo, setRotulo] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const espera = useRef<ReturnType<typeof setInterval> | null>(null);

  const reler = useCallback(async () => {
    const r = await lerConexoes();
    if (ehFalha(r)) { setFalha(r); return; }
    setFalha(null);
    setConexoes(r);
  }, []);
  useEffect(() => { void reler(); }, [reler]);

  /* depois de abrir o WhatsApp, confere a cada 3 s se o código chegou (até o prazo de 10 minutos) */
  useEffect(() => {
    if (!codigo || rotulo) return;
    espera.current = setInterval(async () => {
      if (Date.now() > new Date(codigo.expira).getTime()) { setCodigo(null); return; }
      const e = await estadoDoCodigo(codigo.id);
      if (!ehFalha(e) && e.estado === 'recebido') setRotulo(e.rotulo ?? 'WhatsApp');
    }, 3000);
    return () => { if (espera.current) clearInterval(espera.current); };
  }, [codigo, rotulo]);

  const comecar = async () => {
    setOcupado(true);
    const r = await criarCodigo();
    setOcupado(false);
    if (ehFalha(r)) { aviso(FALHA[r]); return; }
    setCodigo(r); setRotulo(null);
    await abrirWhatsApp(r.link);
  };
  const terminar = async () => {
    if (!codigo) return;
    setOcupado(true);
    const r = await confirmar(codigo.id);
    setOcupado(false);
    if (r === 'ok') { aviso('WhatsApp conectado'); setCodigo(null); setRotulo(null); void reler(); return; }
    if (r === 'fechou') { void reler(); return; }
    aviso(r === 'erro' ? 'Não deu para conectar. Gere um código novo e tente de novo.' : FALHA[r]);
  };
  const tirar = async (c: Conexao) => {
    setOcupado(true);
    const ok = await desconectar(c.id);
    setOcupado(false);
    aviso(ok ? 'WhatsApp desconectado' : 'Não deu para desconectar. Confira a internet.');
    void reler();
  };
  const padrao = async (c: Conexao, casa: string) => {
    setConexoes(l => l?.map(x => (x.id === c.id ? { ...x, casa_padrao: casa } : x)) ?? l);
    if (!(await escolherCasaDeSempre(c.id, casa))) { aviso('Não deu para salvar. Confira a internet.'); void reler(); }
  };

  const titulo = (
    <View style={s.titulo}>
      <MessageCircle color={cores.texto} size={tam(18)} strokeWidth={2} />
      <Text style={[s.tituloTexto, { color: cores.texto }]} accessibilityRole="header">Mya no WhatsApp</Text>
      <Pilula tom="alerta">teste</Pilula>
    </View>
  );

  if (falha === 'piloto') return null;
  const ligada = conexoes?.[0];
  return (
    <CartaoVidro estilo={s.cartao}>
      {titulo}
      {falha ? <Text style={[s.texto, { color: cores['texto-suave'] }]}>{FALHA[falha]}</Text> : null}
      {ligada ? (
        <>
          <Text style={[s.texto, { color: cores['texto-suave'] }]}>
            {`Conectado, ${usadoHa(ligada.ultimo_uso)}. Mande uma mensagem para a Mya e ela responde por lá. Antes de criar algo, ela mostra o que vai fazer e você toca em Confirmar.`}
          </Text>
          {casas.length > 1 ? (
            <PilulasEscolha
              rotulo="Casa de sempre"
              opcoes={casas.map(c => ({ v: c.id, titulo: c.name }))}
              valor={ligada.casa_padrao}
              aoEscolher={v => void padrao(ligada, v)}
              nota="Para mudar só numa conversa, mande casa no WhatsApp."
            />
          ) : null}
          <BotaoSeda titulo="Desconectar" contorno enviando={ocupado} onPress={() => void tirar(ligada)} />
        </>
      ) : rotulo ? (
        <>
          <Text style={[s.texto, { color: cores.texto }]}>{`Chegou o código de: ${rotulo}.`}</Text>
          <Text style={[s.texto, { color: cores['texto-suave'] }]}>É você? Toque em Confirmar e permita o acesso na tela que abrir.</Text>
          <BotaoSeda titulo="Confirmar" enviando={ocupado} onPress={() => void terminar()} />
          <BotaoSeda titulo="Não sou eu" contorno onPress={() => { setCodigo(null); setRotulo(null); }} />
        </>
      ) : codigo ? (
        <>
          <Text style={[s.texto, { color: cores.texto }]}>{`Mande a mensagem pronta no WhatsApp (código ${codigo.codigo}). Depois volte aqui.`}</Text>
          <Text style={[s.texto, { color: cores['texto-suave'] }]}>O código vale por 10 minutos e só uma vez.</Text>
          <BotaoSeda titulo="Abrir o WhatsApp de novo" contorno onPress={() => void abrirWhatsApp(codigo.link)} />
        </>
      ) : (
        <>
          <Text style={[s.texto, { color: cores['texto-suave'] }]}>
            Converse com a Mya pelo WhatsApp: veja o que tem hoje e amanhã, compromissos e compras, e crie tarefa, compromisso, anotação ou item de compra, sempre com Confirmar antes. Finanças ficam no app.
          </Text>
          <BotaoSeda titulo="Conectar WhatsApp" enviando={ocupado} onPress={() => void comecar()} />
        </>
      )}
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  cartao: { gap: ESPACO_SEDA[3] },
  titulo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  tituloTexto: { flex: 1, fontSize: tam(17), fontFamily: FONTE.media },
  texto: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
});
