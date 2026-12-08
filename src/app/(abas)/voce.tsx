/* Seu perfil (o SHEETS.settings do PWA): abre pela sua foto, no alto de toda aba (VoceTopo), e não mora no Pessoal (Gus, 30/10).
   Na Homya Seda (Gus, 04/12/2026, lote 2): uma página só, sem o degrau dos Ajustes. O cartão do perfil no alto; Você (casas,
   aparência, avisos, o que aparece em cada tela, pausar, bordas, Plus e a IA), Ajuda e contato, Privacidade e dados (preços das
   notas, valores no widget, baixar, privacidade e termos) e a Conta (senha, sair e excluir o cadastro, no fim, longe do resto).
   As linhas abrem as páginas de app/(abas)/eu; o que é um passo só (Fale com a gente, alterar a senha, excluir) continua janela. */
import { useCallback, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Bell, Blocks, CircleHelp, Download, EyeOff, FileText, House, Inbox, KeyRound, LayoutDashboard, LogOut, MessageCircle, Megaphone,
  Palette, Pause, Receipt, Shield, SlidersHorizontal, Sparkles, Star, Trash2,
} from 'lucide-react-native';

import { CartaoVidro } from '@/components/ui/Seda';
import { ChaveSeda, DivisorSeda, LinhaSeda, SecaoSeda } from '@/components/ui/SedaLista';
import { useAviso } from '@/components/ui/Aviso';
import { abrirAvaliacao } from '@/dados/avaliar';
import { useAdminDoApp } from '@/dados/adminDoApp';
import { useHomya2Liberado, useIALiberada } from '@/dados/homya2';
import { useDados } from '@/dados/dados';
import { lerConsentimentoIA, retirarConsentimentoIA } from '@/dados/consentimentoIA';
import { useLiberarTudo } from '@/dados/chavesDoAdmin';
import { Tela } from '@/components/ui/Tela';
import { JanelaFale } from '@/components/eu/Ajuda';
import { JanelaExcluir, JanelaSenha, abrirPainel, abrirPrivacidade, abrirTermos, useBaixarDados } from '@/components/eu/Conta';
import { CartaoPerfil } from '@/components/eu/Perfil';
import { CartaoSeuPlano } from '@/components/eu/SeuPlano';
import { AvisoLigarNotificacoes } from '@/components/hoje/LigarAvisos';
import { useSino } from '@/components/SinoCtx';
import { temSenha, useCompartilharPrecos, versaoDoApp } from '@/dados/equipe';
import { naoVistas } from '@/dados/regras/ajuda';
import { usePerfil } from '@/dados/perfil';
import { bordaDe } from '@/dados/regras/perfil';
import { nomeDoAnel } from '@/components/bordas/Borda';
import { pausaDeAgora } from '@/dados/regras/pontos';
import { useSessao } from '@/dados/sessao';
import { curto, hojeStr } from '@/lib/datas';
import { useSeda, useTema } from '@/tema/TemaProvider';
import { CORES_DA_CASA, ESPACO_SEDA } from '@/tema/seda';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';
import { useValoresNoWidget } from '@/widgets/preferencia';

const TEMA: Record<string, string> = { auto: 'Automático', claro: 'Claro', escuro: 'Escuro' };

export default function SeuPerfil() {
  const router = useRouter();
  const { casa, casas, sessao, sair } = useSessao();
  const { cores } = useSeda();
  const { prefModo, corDaCasa } = useTema();
  /* a mesma equipe do sino: abrir as Novidades aqui apaga o ponto do sino também */
  const { equipe } = useSino();
  const baixar = useBaixarDados();
  const aviso = useAviso();
  const tudo = useLiberarTudo();
  /* admin do app (app_admins): o painel */
  const adminDoApp = useAdminDoApp();
  /* a IA do Homya (conector e chat), só para as contas com a flag homya_2 enquanto está em testes */
  const homya2 = useHomya2Liberado();
  const comIA = useIALiberada();
  const { ctx: ctxP, jogo, pausas } = usePerfil();
  const precos = useCompartilharPrecos();
  const [valores, setValores] = useValoresNoWidget();
  const { eu } = useDados();
  const [okIA, setOkIA] = useState<boolean | null>(null);
  useFocusEffect(useCallback(() => { if (eu) void lerConsentimentoIA(eu).then(setOkIA); }, [eu]));
  const [janela, setJanela] = useState<'' | 'senha' | 'fale' | 'excluir'>('');
  if (!casa) return null;
  const pausa = pausaDeAgora(pausas, hojeStr());
  const cor = CORES_DA_CASA.find(c => c.id === corDaCasa)?.nome;
  const mensagens = naoVistas(equipe.respostas).length;

  return (
    <Tela titulo="Seu perfil" voltar={['Hoje', '/']}>
      <CartaoPerfil aoAbrir={() => router.push('/eu/perfil')} />
      {/* notificações desligadas neste aparelho: ligar num toque, logo abaixo do cartão (Gus, 12/11) */}
      <AvisoLigarNotificacoes lugar="perfil" />
      {/* o plano em que você está, no alto (Gus, 06/12/2026, plano de vender o Plus): no lugar da linha "Homya Plus" */}
      <View style={s.plano}>
        <CartaoSeuPlano />
      </View>

      <View style={s.secoes}>
      <SecaoSeda titulo="Você">
        <CartaoVidro>
        <LinhaSeda icone={House} titulo="Minhas casas" valor={casas.length > 1 ? String(casas.length) : casa.name} aoTocar={() => router.push('/eu/casas')} />
        <DivisorSeda />
        <LinhaSeda icone={Palette} titulo="Aparência" valor={[TEMA[prefModo], cor].filter(Boolean).join(' · ')} aoTocar={() => router.push('/eu/aparencia')} />
        <DivisorSeda />
        <LinhaSeda icone={Bell} titulo="Avisos" aoTocar={() => router.push('/eu/ajustes/avisos')} />
        <DivisorSeda />
        <LinhaSeda icone={SlidersHorizontal} titulo="O que aparece nas telas" aoTocar={() => router.push('/eu/personalizar')} />
        <DivisorSeda />
        <LinhaSeda icone={Pause} titulo="Pausar por uns dias" valor={pausa ? `Até ${curto(pausa[1])}` : undefined} aoTocar={() => router.push('/eu/ajustes/pausa')} />
        {jogo ? (
          <>
            <DivisorSeda />
            <LinhaSeda icone={Sparkles} titulo="Bordas e títulos" valor={ctxP ? nomeDoAnel(bordaDe(ctxP, ctxP.eu)) : undefined} aoTocar={() => router.push('/eu/perfil/bordas')} />
          </>
        ) : null}
        {homya2 ? (
          <>
            <DivisorSeda />
            <LinhaSeda icone={Blocks} titulo="Conectar a sua IA" valor="Em testes" aoTocar={() => router.push('/eu/homya2')} />
          </>
        ) : null}
        </CartaoVidro>
      </SecaoSeda>

      <SecaoSeda titulo="Ajuda e contato">
        <CartaoVidro>
        <LinhaSeda icone={CircleHelp} titulo="Ajuda" aoTocar={() => router.push('/eu/ajuda')} />
        <DivisorSeda />
        <LinhaSeda icone={Megaphone} titulo="Novidades" valor={equipe.novidade ? 'Nova' : undefined} tomValor="ok" aoTocar={() => router.push('/eu/novidades')} />
        <DivisorSeda />
        <LinhaSeda icone={MessageCircle} titulo="Fale com a gente" aoTocar={() => setJanela('fale')} />
        {equipe.respostas.length ? (
          <>
            <DivisorSeda />
            <LinhaSeda icone={Inbox} titulo="Mensagens da equipe" valor={mensagens ? String(mensagens) : undefined} aoTocar={() => router.push('/eu/mensagens')} />
          </>
        ) : null}
        {/* Gus 01/11: avaliar o app rápido, na loja (no celular; a janela de estrelas sozinha aparece depois de tarefas feitas, dados/avaliar.ts) */}
        {Platform.OS !== 'web' ? (
          <>
            <DivisorSeda />
            <LinhaSeda
              icone={Star}
              titulo="Avaliar o Homya"
              aoTocar={() => void abrirAvaliacao().then(ok => (ok ? null : aviso('Avaliar fica disponível quando o Homya estiver na loja.')))}
            />
          </>
        ) : null}
        </CartaoVidro>
      </SecaoSeda>

      {tudo.admin || adminDoApp ? (
        <SecaoSeda titulo="Só para o admin" nota={tudo.admin ? 'Liberar tudo deixa você usar todas as bordas, títulos e enfeites da casa.' : undefined}>
        <CartaoVidro>
          {adminDoApp ? <LinhaSeda icone={LayoutDashboard} titulo="Painel do admin" aoTocar={() => void abrirPainel()} /> : null}
          {tudo.admin ? <LinhaSeda icone={Sparkles} titulo="Liberar tudo" fim={<ChaveSeda ligado={tudo.ligado} aoMudar={tudo.mudar} rotulo="Liberar tudo" />} /> : null}
          </CartaoVidro>
      </SecaoSeda>
      ) : null}

      <SecaoSeda titulo="Privacidade e dados">
        <CartaoVidro>
        {precos.on != null ? (
          <>
            <LinhaSeda
              icone={Receipt}
              titulo="Compartilhar os preços das notas"
              detalhe="Sem o seu nome nem o da casa, para comparar preços na cidade"
              fim={<ChaveSeda ligado={precos.on} aoMudar={precos.mudar} rotulo="Compartilhar os preços das notas" />}
            />
            <DivisorSeda />
          </>
        ) : null}
        {/* os widgets da tela inicial (só no app da loja): os valores aparecem; quem não quer que se veja na tela inicial esconde aqui (Gus 08/12/2026) */}
        {Platform.OS !== 'web' ? (
          <>
            <LinhaSeda icone={EyeOff} titulo="Esconder valores no widget" fim={<ChaveSeda ligado={!valores} aoMudar={v => setValores(!v)} rotulo="Esconder valores no widget" />} />
            <DivisorSeda />
          </>
        ) : null}
        {/* o ok para a IA do Homya (regra 5.1.2 da Apple): desligar retira; ligar abre o Peça ao Homya, que mostra o que vai para a IA antes */}
        {comIA && eu ? (
          <>
            <LinhaSeda
              icone={MessageCircle}
              titulo="IA do Homya"
              fim={<ChaveSeda ligado={!!okIA} aoMudar={l => (l ? router.push('/pedir') : void retirarConsentimentoIA(eu).then(() => (setOkIA(false), aviso('A IA do Homya vai pedir o seu ok de novo.'))))} rotulo="Usar a IA do Homya" />}
            />
            <DivisorSeda />
          </>
        ) : null}
        <LinhaSeda icone={Download} titulo="Baixar meus dados" aoTocar={() => void baixar()} />
        <DivisorSeda />
        <LinhaSeda icone={Shield} titulo="Privacidade" aoTocar={abrirPrivacidade} />
        <DivisorSeda />
        <LinhaSeda icone={FileText} titulo="Termos de uso" aoTocar={abrirTermos} />
        </CartaoVidro>
      </SecaoSeda>

      <SecaoSeda titulo="Conta">
        <CartaoVidro>
        {temSenha(sessao?.user) ? (
          <>
            <LinhaSeda icone={KeyRound} titulo="Alterar senha" aoTocar={() => setJanela('senha')} />
            <DivisorSeda />
          </>
        ) : null}
        <LinhaSeda icone={LogOut} titulo="Sair deste aparelho" aoTocar={sair} />
        <DivisorSeda />
        {/* excluir o cadastro: no fim, longe do resto (Gus 02/11); as lojas pedem que exista dentro do app */}
        <LinhaSeda icone={Trash2} titulo="Excluir cadastro" aoTocar={() => setJanela('excluir')} />
        </CartaoVidro>
      </SecaoSeda>

      </View>

      {/* com que cadastro entrou e qual versão está usando (o que o suporte pergunta primeiro) */}
      <View style={s.rodape}>
        {sessao?.user?.email ? (
          <Text style={[s.rodapeTexto, { color: cores['texto-suave'] }]} numberOfLines={1}>
            {sessao.user.email}
          </Text>
        ) : null}
        <Text style={[s.rodapeTexto, { color: cores['texto-suave'] }]}>{`Homya · versão ${versaoDoApp()}`}</Text>
      </View>

      <JanelaSenha aberta={janela === 'senha'} aoFechar={() => setJanela('')} />
      <JanelaFale aberta={janela === 'fale'} aoFechar={() => setJanela('')} />
      <JanelaExcluir aberta={janela === 'excluir'} aoFechar={() => setJanela('')} />
    </Tela>
  );
}

const s = StyleSheet.create({
  plano: { marginTop: ESPACO_SEDA[4] },
  secoes: { gap: ESPACO_SEDA[7], marginTop: ESPACO_SEDA[4] },
  rodape: { alignItems: 'center', gap: ESPACO_SEDA[1], marginTop: ESPACO_SEDA[6], marginBottom: ESPACO_SEDA[6] },
  rodapeTexto: { fontSize: tam(13), fontFamily: FONTE.regular },
});
