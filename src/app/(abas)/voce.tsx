/* Seu perfil (o SHEETS.settings do PWA): abre pela sua foto, no alto de toda aba (VoceTopo), e não mora no Eu, que fica só com o
   que é seu no dia a dia (Gus, 30/10). Como os Ajustes do iPhone: o cartão do perfil no alto; você (bordas, Homya Plus, Ajustes,
   Aparência), a ajuda (Ajuda, Novidades, Fale com a gente e Mensagens da equipe) e a conta (Minhas casas, alterar a senha,
   privacidade, termos e sair; excluir o cadastro mora no fim dos Ajustes, Gus 02/11). As linhas abrem as páginas de app/(abas)/eu; o que é um
   passo só (Fale com a gente, alterar a senha, excluir) continua janela. */
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Blocks, CircleHelp, Coins, Download, FileText, Gem, Gift, House, Inbox, KeyRound, LayoutDashboard, LogOut, MessageCircle, Megaphone, Settings, Shield, Sparkles, Star } from 'lucide-react-native';

import { Grupo, Linha, LinhaChave, Texto } from '@/components/ui';
import { useAviso } from '@/components/ui/Aviso';
import { abrirAvaliacao } from '@/dados/avaliar';
import { MOEDAS_LIGADAS } from '@/dados/moedas';
import { useAdminDoApp } from '@/dados/beneficios';
import { useHomya2Liberado } from '@/dados/homya2';
import { useLiberarTudo, useTesteDeAnuncios } from '@/dados/chavesDoAdmin';
import { Tela } from '@/components/ui/Tela';
import { JanelaFale } from '@/components/eu/Ajuda';
import { JanelaSenha, abrirPainel, abrirPrivacidade, abrirTermos, useBaixarDados } from '@/components/eu/Conta';
import { CartaoPerfil } from '@/components/eu/Perfil';
import { AvisoLigarNotificacoes } from '@/components/hoje/LigarAvisos';
import { useSino } from '@/components/SinoCtx';
import { temSenha, versaoDoApp } from '@/dados/equipe';
import { naoVistas } from '@/dados/regras/ajuda';
import { usePerfil } from '@/dados/perfil';
import { bordaDe, nomeDaBorda } from '@/dados/regras/perfil';
import { PLAN_NAME } from '@/dados/regras/planos';
import { useSessao } from '@/dados/sessao';

export default function SeuPerfil() {
  const router = useRouter();
  const { casa, casas, sessao, sair } = useSessao();
  /* a mesma equipe do sino: abrir as Novidades aqui apaga o ponto do sino também */
  const { equipe } = useSino();
  const baixar = useBaixarDados();
  const aviso = useAviso();
  const teste = useTesteDeAnuncios();
  const tudo = useLiberarTudo();
  /* admin do app (app_admins): os benefícios das moedas */
  const adminDoApp = useAdminDoApp();
  /* a IA do Homya (conector e chat), só para as contas com a flag homya_2 enquanto está em testes */
  const homya2 = useHomya2Liberado();
  const { ctx: ctxP, jogo, ligados, plano } = usePerfil();
  const [janela, setJanela] = useState<'' | 'senha' | 'fale'>('');
  if (!casa) return null;

  return (
    <Tela titulo="Seu perfil" voltar={['Hoje', '/']}>
      {/* você: o perfil, as bordas, o plano e os ajustes */}
      <CartaoPerfil aoAbrir={() => router.push('/eu/perfil')} />
      {/* notificações desligadas neste aparelho: ligar num toque, logo abaixo do cartão (Gus, 12/11) */}
      <AvisoLigarNotificacoes lugar="perfil" />
      {/* Gus 01/11: Minhas casas no alto do perfil, com a casa aberta à vista */}
      <Grupo junto>
        <Linha icone={House} titulo="Minhas casas" valor={casas.length > 1 ? String(casas.length) : undefined} aoTocar={() => router.push('/eu/casas')} />
      </Grupo>
      <Grupo junto>
        {jogo ? <Linha titulo="Bordas e títulos" icone={Sparkles} valor={ctxP ? nomeDaBorda(bordaDe(ctxP, ctxP.eu)) : undefined} aoTocar={() => router.push('/eu/perfil/bordas')} /> : null}
        {ligados ? <Linha titulo="Homya Plus" icone={Gem} valor={plano === 'plus' ? 'Ativo' : PLAN_NAME.free} aoTocar={() => router.push('/eu/plus')} /> : null}
        {/* as moedas do Plus (proposta 01/11): no Grátis a página abre com a prévia e o convite */}
        {ligados && MOEDAS_LIGADAS ? <Linha titulo="Recompensas" icone={Coins} aoTocar={() => router.push('/eu/recompensas')} /> : null}
        <Linha titulo="Ajustes" icone={Settings} aoTocar={() => router.push('/eu/ajustes')} />
        {homya2 ? <Linha titulo="Conectar a sua IA" icone={Blocks} valor="Em testes" aoTocar={() => router.push('/eu/homya2')} /> : null}
      </Grupo>

      {/* a ajuda: as perguntas, o que é novo e a conversa com a equipe */}
      <Grupo junto>
        <Linha titulo="Ajuda" icone={CircleHelp} aoTocar={() => router.push('/eu/ajuda')} />
        <Linha
          titulo="Novidades"
          icone={Megaphone}
          direita={equipe.novidade ? <View accessibilityLabel="tem novidade" className="h-2 w-2 rounded-full bg-primary" /> : null}
          aoTocar={() => router.push('/eu/novidades')}
        />
        <Linha titulo="Fale com a gente" icone={MessageCircle} aoTocar={() => setJanela('fale')} />
        {/* Gus 01/11: avaliar o app rápido, na loja (no celular; a janela de estrelas sozinha aparece depois de tarefas feitas, dados/avaliar.ts) */}
        {Platform.OS !== 'web' ? (
          <Linha
            titulo="Avaliar o Homya"
            icone={Star}
            aoTocar={() => void abrirAvaliacao().then(ok => (ok ? null : aviso('Avaliar fica disponível quando o Homya estiver na loja.')))}
          />
        ) : null}
        {equipe.respostas.length ? (
          <Linha
            titulo="Mensagens da equipe"
            icone={Inbox}
            valor={naoVistas(equipe.respostas).length ? String(naoVistas(equipe.respostas).length) : undefined}
            aoTocar={() => router.push('/eu/mensagens')}
          />
        ) : null}
      </Grupo>

      {teste.admin || adminDoApp ? (
        <Grupo
          junto
          rotulo="Só para o admin"
          nota={teste.admin ? 'Os anúncios de teste do Google aparecem neste aparelho, em qualquer plano. Liberar tudo deixa você usar todas as bordas, títulos e enfeites da casa.' : undefined}>
          {adminDoApp ? <Linha titulo="Painel do admin" icone={LayoutDashboard} aoTocar={() => void abrirPainel()} /> : null}
          {adminDoApp ? <Linha titulo="Benefícios" icone={Gift} aoTocar={() => router.push('/eu/beneficios')} /> : null}
          {teste.admin ? <LinhaChave titulo="Ver anúncios neste aparelho" icone={Megaphone} ligado={teste.ligado} aoMudar={teste.mudar} /> : null}
          {teste.admin ? <LinhaChave titulo="Liberar tudo" icone={Sparkles} ligado={tudo.ligado} aoMudar={tudo.mudar} /> : null}
        </Grupo>
      ) : null}
      <Grupo junto rotulo="Sua conta">
        {temSenha(sessao?.user) ? <Linha icone={KeyRound} titulo="Alterar senha" aoTocar={() => setJanela('senha')} /> : null}
        <Linha icone={Download} titulo="Baixar meus dados" aoTocar={() => void baixar()} />
        <Linha icone={Shield} titulo="Privacidade" aoTocar={abrirPrivacidade} />
        <Linha icone={FileText} titulo="Termos de uso" aoTocar={abrirTermos} />
        <Linha icone={LogOut} titulo="Sair" perigo aoTocar={sair} />
      </Grupo>
      {/* com que cadastro entrou e qual versão está usando (o que o suporte pergunta primeiro) */}
      <View className="mb-6 items-center gap-1">
        {sessao?.user?.email ? (
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {sessao.user.email}
          </Texto>
        ) : null}
        <Texto estilo="detalhe" tom="suave">{`Homya · versão ${versaoDoApp()}`}</Texto>
      </View>

      <JanelaSenha aberta={janela === 'senha'} aoFechar={() => setJanela('')} />
      <JanelaFale aberta={janela === 'fale'} aoFechar={() => setJanela('')} />
    </Tela>
  );
}
