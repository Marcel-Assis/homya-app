/* Homya 2 — a tela onde a pessoa permite (ou não) que a IA dela use o Homya. O Supabase Auth manda para cá com ?authorization_id=…
   (OAuth 2.1, servidor de autorização do próprio Supabase); aqui mostramos quem pede e o que poderá fazer, e o Auth devolve a pessoa
   para a IA. Só com sessão (o Portão manda para Entrar e volta, src/dados/homya2.ts). Sem a flag homya_2, não deixa permitir. */
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Blocks } from 'lucide-react-native';

import { Botao, Grupo, Linha, Texto, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { esquecerConsentimento, useHomya2Liberado } from '@/dados/homya2';
import { supabase } from '@/dados/supabase';
import { FERRAMENTAS } from '../../../supabase/functions/homya-mcp/blocos';

type Pedido = { id: string; nome: string; destino: string };
const hostDe = (u: string) => {
  try { return new URL(u).host; } catch { return u; }
};
const ir = (url: string) => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(url);
};

export default function Consentimento() {
  const { authorization_id } = useLocalSearchParams<{ authorization_id?: string }>();
  const liberado = useHomya2Liberado();
  const router = useRouter();
  const [pedido, setPedido] = useState<Pedido | null | 'erro'>(null);
  const [enviando, setEnviando] = useState<'sim' | 'nao' | ''>('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    esquecerConsentimento(); // chegou: não precisa mais voltar para cá depois do login
    if (!authorization_id) { setPedido('erro'); return; }
    void (async () => {
      const { data, error } = await supabase.auth.oauth.getAuthorizationDetails(authorization_id);
      if (error || !data) { setPedido('erro'); return; }
      if (!('authorization_id' in data)) { ir(data.redirect_url); return; } // já permitido antes: segue direto
      setPedido({ id: data.authorization_id, nome: data.client.name || 'Uma IA', destino: hostDe(data.redirect_uri) });
    })();
  }, [authorization_id]);

  const responder = async (sim: boolean) => {
    if (!pedido || pedido === 'erro') return;
    setEnviando(sim ? 'sim' : 'nao'); setErro('');
    const r = sim
      ? await supabase.auth.oauth.approveAuthorization(pedido.id, { skipBrowserRedirect: true })
      : await supabase.auth.oauth.denyAuthorization(pedido.id, { skipBrowserRedirect: true });
    if (r.error || !r.data?.redirect_url) { setEnviando(''); setErro('Não deu para responder. Abra a conexão de novo pela sua IA.'); return; }
    ir(r.data.redirect_url);
  };

  return (
    <Tela titulo="Conectar ao Homya" direita={<></>}>
      {pedido === 'erro' ? (
        <Vazio icone={Blocks} titulo="Este pedido venceu" texto="Volte para a sua IA e comece a conexão de novo." botao={{ titulo: 'Abrir o Homya', aoTocar: () => router.replace('/') }} />
      ) : !pedido ? null : !liberado ? (
        <>
          <Vazio icone={Blocks} titulo="Ainda não liberado" texto="Conectar a sua IA ao Homya está em testes com poucas contas, e esta ainda não é uma delas." />
          <Botao titulo="Voltar para a IA" tipo="contorno" enviando={enviando === 'nao'} onPress={() => void responder(false)} />
        </>
      ) : (
        <>
          <Texto estilo="titulo" className="mb-2">{pedido.nome} quer usar o seu Homya</Texto>
          <Texto tom="suave" className="mb-6">
            Ela vai poder ler e mudar o que você vê no app, só com os blocos abaixo. Você desconecta quando quiser em Ajustes › Conectar a sua IA.
          </Texto>
          <Grupo rotulo="O que ela poderá fazer">
            {FERRAMENTAS.map(f => <Linha key={f.name} titulo={f.title} />)}
          </Grupo>
          <Texto estilo="detalhe" tom="suave" className="mb-6">Depois de responder, você volta para {pedido.destino}.</Texto>
          <View className="gap-3">
            <Botao titulo="Permitir" enviando={enviando === 'sim'} disabled={!!enviando} onPress={() => void responder(true)} />
            <Botao titulo="Agora não" tipo="contorno" enviando={enviando === 'nao'} disabled={!!enviando} onPress={() => void responder(false)} />
          </View>
          {erro ? <Texto estilo="detalhe" tom="atrasado" accessibilityLiveRegion="polite" className="mt-3">{erro}</Texto> : null}
        </>
      )}
    </Tela>
  );
}
