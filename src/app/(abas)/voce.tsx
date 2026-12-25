/* Seu perfil (o SHEETS.settings do PWA): abre pelo cartão Você no alto do Pessoal (Gus 21/12/2026, print 2-perfil: a sua foto saiu do
   alto das abas e a Mya ficou no lugar; antes abria pela foto e não morava no Pessoal, Gus 30/10).
   Na Homya Seda (Gus, 04/12/2026, lote 2): uma página só, sem o degrau dos Ajustes. O cartão do perfil no alto; Você (casas,
   aparência, avisos, o que aparece em cada tela, pausar, bordas, Plus e a IA), Ajuda e contato, Privacidade e dados (preços das
   notas, valores no widget, baixar, privacidade e termos) e a Conta (senha, sair e excluir o cadastro, no fim, longe do resto).
   As linhas abrem as páginas de app/(abas)/eu; o que é um passo só (Fale com a gente, alterar a senha, excluir) continua janela.
   Redesenho etapa 2 (Gus, 10/12/2026, print 17-perfil): quem você é no alto (foto, nome, casa e o selo do plano); o nível e os pontos
   foram para a Liga (Bordas e títulos seguem em Você); o cartão Sua Mya (Plus) ou Seu plano (Grátis); quatro grupos: Sua casa (com
   "Chamar alguém para a casa"), Você, Ajuda e Privacidade e conta. O aviso de notificações bloqueadas saiu daqui (é o ponto no sino) e
   a chave "IA do Homya" virou "A Mya pode ler seus dados". Nenhuma função saiu.
   Ajustes à mão (Gus 25/12/2026, DEC-M-245): abre pela sua foto no alto de toda aba; a ordem passa a ser Você (aparência e avisos),
   Sua casa, Plano e Mya (duas linhas no lugar dos cartões), Nivo, Ajuda e, no fim, Privacidade e conta. */
import { useCallback, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  Bell, Blocks, CircleHelp, Download, EyeOff, FileText, Gift, House, Inbox, KeyRound, LayoutDashboard, ListChecks, LogOut, MessageCircle,
  Link2, Palette, Pause, Receipt, Send, Shield, Sparkles, Star, Trash2, Unlink, UserPlus, Users,
  HeartPulse,
} from 'lucide-react-native';

import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { JanelaSeda } from '@/components/ui/JanelaSeda';
import { Texto } from '@/components/ui/Texto';
import { ChaveSeda, DivisorSeda, LinhaSeda, SecaoSeda } from '@/components/ui/SedaLista';
import { useAviso } from '@/components/ui/Aviso';
import { abrirAvaliacao } from '@/dados/avaliar';
import { useAdminDoApp } from '@/dados/adminDoApp';
import { useHomya2Liberado, useIALiberada } from '@/dados/homya2';
import { useDados } from '@/dados/dados';
import { useHojeJunto } from '@/dados/hojeJunto';
import { abrirLink } from '@/lib/abrirLink';
import { OPCOES_ONDE, TEXTO_O_QUE_VAI } from '@/dados/regras/hojeJunto';
import { PilulasEscolha } from '@/components/ui/PilulasEscolha';
import { lerConsentimentoIA, retirarConsentimentoIA } from '@/dados/consentimentoIA';
import { useLiberarTudo } from '@/dados/chavesDoAdmin';
import { Tela } from '@/components/ui/Tela';
import { JanelaFale } from '@/components/eu/Ajuda';
import { JanelaExcluir, JanelaSenha, abrirPainel, abrirPrivacidade, useBaixarDados } from '@/components/eu/Conta';
import { useAceiteSaude } from '@/dados/aceiteSaude';
import { Avatar } from '@/components/Avatar';
import { MarcaIA } from '@/components/ui/MarcaIA';
import { abrirConvite } from '@/dados/convite';
import { usePrefsAvisos } from '@/dados/equipe';
import { versaoComBuild } from '@/dados/atualizar';
import { nomeDoLimite, quemMora } from '@/dados/regras/perfilSeda';
import { escolhaDoAnelDe } from '@/dados/regras/perfil';
import { emojiDe, fotoDe } from '@/components/eu/Perfil';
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

/* quem você é, no alto e no meio: a foto (abre o seu perfil, com o Editar), o nome e a casa. O selo do plano saiu (Gus 13/12/2026,
   perfil compacto): o cartão do plano logo abaixo já diz o plano e abre o Plus */
function Cabecalho() {
  const router = useRouter();
  const { casa } = useSessao();
  const { cores } = useSeda();
  const { ctx, jogo } = usePerfil();
  if (!casa) return null;
  return (
    <View style={s.cabecalho}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${casa.display_name}. Abrir o seu perfil`} onPress={() => router.push('/eu/perfil')} hitSlop={8}>
        <Avatar
          nome={casa.display_name}
          tamanho={72}
          borda={jogo && ctx ? bordaDe(ctx, ctx.eu) : null}
          escolha={jogo && ctx ? escolhaDoAnelDe(ctx, ctx.eu) : null}
          foto={ctx ? fotoDe(ctx) : null}
          emoji={ctx ? emojiDe(ctx) : null}
        />
      </Pressable>
      <Text style={[s.nome, { color: cores.texto }]} accessibilityRole="header" numberOfLines={1}>
        {casa.display_name}
      </Text>
      <Text style={[s.casa, { color: cores['texto-suave'] }]} numberOfLines={1}>
        {casa.name}
      </Text>
    </View>
  );
}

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
  const { ctx: ctxP, jogo, pausas, plano, ligados } = usePerfil();
  const prefs = usePrefsAvisos();
  const precos = useCompartilharPrecos();
  const [valores, setValores] = useValoresNoWidget();
  const { eu, dados } = useDados();
  const [okIA, setOkIA] = useState<boolean | null>(null);
  useFocusEffect(useCallback(() => { if (eu) void lerConsentimentoIA(eu).then(setOkIA); }, [eu]));
  const [janela, setJanela] = useState<'' | 'senha' | 'fale' | 'excluir' | 'saude' | 'nivo'>('');
  const junto = useHojeJunto(); // o Hoje junto com o Nivo (DEC-M-241)
  const saude = useAceiteSaude(); // o aceite de dados de saúde (v220, DEC-M-104)
  if (!casa) return null;
  const pausa = pausaDeAgora(pausas, hojeStr());
  const cor = CORES_DA_CASA.find(c => c.id === corDaCasa)?.nome;
  const mensagens = naoVistas(equipe.respostas).length;

  return (
    <Tela titulo="Ajustes" voltar={['Hoje', '/']} cabecalho={<Cabecalho />}>
      <View style={s.secoes}>
      {/* o que mais se usa primeiro (Gus 25/12/2026, DEC-M-245: os Ajustes estavam longe): aparência e avisos no alto, sem rolar */}
      <SecaoSeda titulo="Você">
        <CartaoVidro>
        <LinhaSeda icone={Palette} titulo="Aparência" valor={[TEMA[prefModo], cor].filter(Boolean).join(' · ')} aoTocar={() => router.push('/eu/aparencia')} />
        <DivisorSeda />
        <LinhaSeda icone={Bell} titulo="Avisos" valor={prefs.p ? nomeDoLimite(prefs.p.cap) : undefined} aoTocar={() => router.push('/eu/ajustes/avisos')} />
        <DivisorSeda />
        <LinhaSeda icone={ListChecks} titulo="O que aparece nas telas" aoTocar={() => router.push('/eu/personalizar')} />
        <DivisorSeda />
        <LinhaSeda icone={Pause} titulo="Pausar por uns dias" valor={pausa ? `Até ${curto(pausa[1])}` : undefined} aoTocar={() => router.push('/eu/ajustes/pausa')} />
        {jogo ? (
          <>
            <DivisorSeda />
            <LinhaSeda icone={Shield} titulo="Bordas e títulos" valor={ctxP ? nomeDoAnel(bordaDe(ctxP, ctxP.eu)) : undefined} aoTocar={() => router.push('/eu/perfil/bordas')} />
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

      {/* a casa logo depois, com o convite à vista (o que faz o Homya crescer, antes escondido na Casa) */}
      <SecaoSeda titulo="Sua casa">
        <CartaoVidro>
        <LinhaSeda icone={House} titulo="Minhas casas" valor={casas.length > 1 ? String(casas.length) : casa.name} aoTocar={() => router.push('/eu/casas')} />
        <DivisorSeda />
        <LinhaSeda icone={Users} titulo="Quem mora aqui" valor={eu ? quemMora(eu, dados.membros) : undefined} aoTocar={() => router.push('/casa/moradores')} />
        <DivisorSeda />
        <LinhaSeda icone={UserPlus} titulo="Chamar alguém para a casa" detalhe="Manda um convite por mensagem" aoTocar={abrirConvite} />
        </CartaoVidro>
      </SecaoSeda>

      {/* o plano e a Mya viraram duas linhas (Gus 25/12/2026, DEC-M-245): os cartões grandes empurravam os ajustes para baixo; as páginas
          do Plus e da Mya mostram o resto (no Grátis, a página do Plus segue com a prévia do que a pessoa está perdendo) */}
      <SecaoSeda titulo="Plano e Mya">
        <CartaoVidro>
        {/* com os planos desligados (a web, o painel) a página do Plus volta para cá: a linha some, como sumiam os cartões */}
        {ligados ? (
          <>
            <LinhaSeda icone={Sparkles} titulo="Seu plano" valor={plano === 'plus' ? 'Plus' : 'Grátis'} aoTocar={() => router.push('/eu/plus')} />
            <DivisorSeda />
          </>
        ) : null}
        <LinhaSeda marca={<MarcaIA tamanho={tam(20)} />} titulo="Sua Mya" detalhe="como ela está e a aparência" aoTocar={() => router.push('/eu/mya')} />
        </CartaoVidro>
      </SecaoSeda>

      {/* o Hoje junto com o Nivo (DEC-M-241, print hoje-junto/1-hoje-do-homya): sem ligar, a linha que começa pelo Nivo (o Entrar com o
          Homya); ligado, a chave, onde ver tudo (uma escolha só para os dois apps), o que vai para o Nivo e desligar */}
      <SecaoSeda titulo="Nivo">
        <CartaoVidro>
          {junto.ligacao ? (
            <>
              <LinhaSeda icone={Link2} titulo="Juntar o Hoje com o Nivo" detalhe="ligado" fim={<ChaveSeda ligado aoMudar={v => (v ? null : setJanela('nivo'))} rotulo="Juntar o Hoje com o Nivo" />} />
              <DivisorSeda />
              <View style={s.pilulas}>
                <PilulasEscolha rotulo="Onde você quer ver tudo?" opcoes={OPCOES_ONDE} valor={junto.ligacao.onde} aoEscolher={junto.escolher} nota="O outro app mostra só o que é dele e uma linha para abrir este." />
              </View>
              <DivisorSeda />
              <LinhaSeda icone={Send} titulo="O que vai para o Nivo" detalhe={TEXTO_O_QUE_VAI} />
              <DivisorSeda />
              <LinhaSeda icone={Unlink} titulo="Desligar" detalhe="desliga nos dois apps" aoTocar={() => setJanela('nivo')} />
            </>
          ) : (
            <LinhaSeda icone={Link2} titulo="Juntar o Hoje com o Nivo" detalhe="veja no Hoje o que tem para fazer nos dois apps; liga pelo Nivo" aoTocar={() => void abrirLink(junto.enderecoDeLigar)} />
          )}
        </CartaoVidro>
      </SecaoSeda>

      <SecaoSeda titulo="Ajuda">
        <CartaoVidro>
        <LinhaSeda icone={CircleHelp} titulo="Ajuda e dúvidas" aoTocar={() => router.push('/eu/ajuda')} />
        <DivisorSeda />
        <LinhaSeda icone={Gift} titulo="Novidades" valor={equipe.novidade ? '1 nova' : undefined} tomValor="ok" aoTocar={() => router.push('/eu/novidades')} />
        <DivisorSeda />
        <LinhaSeda icone={MessageCircle} titulo="Fale com a gente" detalhe="Uma dúvida, uma ideia ou um problema" aoTocar={() => setJanela('fale')} />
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

      <SecaoSeda titulo="Privacidade e conta">
        <CartaoVidro>
        {/* o ok para a IA (regra 5.1.2 da Apple), com o nome que diz o que a chave faz: desligar retira; ligar abre o Peça ao Homya,
            que mostra o que vai para a IA antes */}
        {comIA && eu ? (
          <>
            <LinhaSeda
              icone={Shield}
              titulo="A Mya pode ler seus dados"
              detalhe="Para montar e responder"
              fim={<ChaveSeda ligado={!!okIA} aoMudar={l => (l ? router.push('/pedir') : void retirarConsentimentoIA(eu).then(() => (setOkIA(false), aviso('A Mya vai pedir o seu ok de novo.'))))} rotulo="A Mya pode ler seus dados" />}
            />
            <DivisorSeda />
          </>
        ) : null}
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
        {/* os widgets da tela inicial (só no app da loja): quem não quer que se veja na tela inicial esconde aqui (Gus 08/12/2026) */}
        {Platform.OS !== 'web' ? (
          <>
            <LinhaSeda icone={EyeOff} titulo="Esconder valores no widget" fim={<ChaveSeda ligado={!valores} aoMudar={v => setValores(!v)} rotulo="Esconder valores no widget" />} />
            <DivisorSeda />
          </>
        ) : null}
        {/* o aceite de dados de saúde (print s1): só aparece para quem aceitou; desligar tira o aceite e apaga ciclo e remédios (e o humor de antes da DEC-M-200, se houver) */}
        {saude.aceito ? (
          <>
            <LinhaSeda
              icone={HeartPulse}
              titulo="Dados de saúde"
              detalhe="Ciclo e remédios"
              fim={<ChaveSeda ligado aoMudar={() => setJanela('saude')} rotulo="Dados de saúde" />}
            />
            <DivisorSeda />
          </>
        ) : null}
        <LinhaSeda icone={Download} titulo="Baixar meus dados" aoTocar={() => void baixar()} />
        <DivisorSeda />
        {/* a página da privacidade leva aos termos de uso (link no fim dela) */}
        <LinhaSeda icone={FileText} titulo="Privacidade e termos" aoTocar={abrirPrivacidade} />
        <DivisorSeda />
        {temSenha(sessao?.user) ? (
          <>
            <LinhaSeda icone={KeyRound} titulo="Alterar senha" aoTocar={() => setJanela('senha')} />
            <DivisorSeda />
          </>
        ) : null}
        <LinhaSeda icone={LogOut} titulo="Sair deste aparelho" aoTocar={sair} />
        <DivisorSeda />
        {/* excluir o cadastro: no fim, longe do resto (Gus 02/11); as lojas pedem que exista dentro do app */}
        <LinhaSeda icone={Trash2} titulo="Excluir meu cadastro" aoTocar={() => setJanela('excluir')} />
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
        <Text style={[s.rodapeTexto, { color: cores['texto-suave'] }]}>{`Homya · versão ${versaoComBuild(versaoDoApp())}`}</Text>
      </View>

      <JanelaSenha aberta={janela === 'senha'} aoFechar={() => setJanela('')} />
      <JanelaFale aberta={janela === 'fale'} aoFechar={() => setJanela('')} />
      <JanelaExcluir aberta={janela === 'excluir'} aoFechar={() => setJanela('')} />
      {/* desligar não tem desfazer daqui (ligar de novo é pelo Nivo): por isso pergunta antes */}
      <JanelaSeda aberta={janela === 'nivo'} titulo="Desligar o Hoje junto?" aoFechar={() => setJanela('')}>
        <Texto tom="suave">O Hoje do Homya deixa de mostrar o que é do Nivo, e o Nivo deixa de mostrar o que é da casa. Nada é apagado nos dois apps. Para ligar de novo, é pelo Nivo.</Texto>
        <BotaoSeda titulo="Desligar" onPress={() => (junto.desligar(), setJanela(''), aviso('Hoje junto desligado'))} />
        <BotaoSeda titulo="Manter ligado" contorno onPress={() => setJanela('')} />
      </JanelaSeda>
      {/* apagar não tem volta: por isso aqui pergunta antes (o resto do app desfaz) */}
      <JanelaSeda aberta={janela === 'saude'} titulo="Tirar o aceite dos dados de saúde?" aoFechar={() => setJanela('')}>
        <Texto tom="suave">O Homya apaga o ciclo e os remédios que você anotou (e o humor de antes, se houver), em todos os aparelhos. Não dá para desfazer.</Texto>
        <BotaoSeda titulo="Tirar o aceite e apagar" onPress={() => void saude.tirar().then(() => (setJanela(''), aviso('Dados de saúde apagados')))} />
        <BotaoSeda titulo="Manter como está" contorno onPress={() => setJanela('')} />
      </JanelaSeda>
    </Tela>
  );
}

const s = StyleSheet.create({
  /* compacto (Gus 13/12/2026): sem vão sobrando entre a foto, o plano, a Mya e os grupos; a régua 4-8-12-16 */
  cabecalho: { alignItems: 'center' },
  nome: { fontFamily: FONTE.semi, fontSize: tam(22), lineHeight: tam(28), marginTop: ESPACO_SEDA[2] },
  casa: { fontFamily: FONTE.regular, fontSize: tam(14), marginTop: 2 },
  secoes: { gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[3] },
  rodape: { alignItems: 'center', gap: ESPACO_SEDA[1], marginTop: ESPACO_SEDA[6], marginBottom: ESPACO_SEDA[6] },
  rodapeTexto: { fontSize: tam(13), fontFamily: FONTE.regular },
  pilulas: { paddingTop: ESPACO_SEDA[3] },
});
