/* Eu: como eu estou? (viewGoals e o perfil do PWA, num lugar só). No alto, o painel (components/eu/PainelEu): os três anéis
   (Hábitos, Mover, Dormir), um cartão por hábito com o toque do dia e a Constância.
   No fim, o raro: Sua semana, Seu mês, os pausados e conquistados, as ideias e Respirar; e você (perfil e bordas, Homya Plus, Minhas anotações,
   Ajustes, Aparência), a ajuda (Ajuda, Novidades, Fale com a gente e Mensagens da equipe) e a conta (Minhas casas, alterar a senha,
   privacidade, termos, sair e excluir o cadastro, como as lojas pedem). Hábitos desligado em Ajustes some com a parte de cima. */
import { useState } from 'react';
import { View } from 'react-native';
import { Calendar, ChartColumn, CircleHelp, Download, FileText, Gem, House, Inbox, KeyRound, Lightbulb, LogOut, MessageCircle, Megaphone, NotebookPen, Palette, Plus, Settings, Shield, Sparkles, Trash2, Trophy, Wind } from 'lucide-react-native';

import { Capa, Fichas, Grupo, Linha, Texto } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { JanelaAjuda, JanelaFale, JanelaMensagens, JanelaNovidades } from '@/components/eu/Ajuda';
import { JanelaSuporte } from '@/components/eu/Suporte';
import { JanelaCasas } from '@/components/eu/Casas';
import { JanelaAjustes, JanelaAparencia } from '@/components/eu/Ajustes';
import { JanelaExcluir, JanelaSenha, abrirPrivacidade, abrirTermos, useBaixarDados } from '@/components/eu/Conta';
import { CartaoPerfil, JanelaPerfil } from '@/components/eu/Perfil';
import { JanelaPlanos } from '@/components/eu/Planos';
import { JanelaNotas } from '@/components/casa/Notas';
import { JanelaHabito, type AlvoHabito } from '@/components/eu/JanelaHabito';
import { JanelaIdeias, formDe as formDaIdeia } from '@/components/eu/JanelaIdeias';
import { JanelaSemana, type Periodo } from '@/components/eu/JanelaSemana';
import { LinhaHabito } from '@/components/eu/LinhaHabito';
import { PainelEu } from '@/components/eu/PainelEu';
import { Luta } from '@/components/eu/Luta';
import { Respirar } from '@/components/eu/Respirar';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import type { Habito } from '@/dados/regras/habitos';
import { aba } from '@/dados/regras/habitos/progresso';
import { inicio } from '@/dados/regras/habitos';
import { ideias, type Ideia } from '@/dados/regras/habitos/ideias';
import { NOTAS_SEMANA, notaDa, resumoDoMes } from '@/dados/regras/habitos/mes';
import { useSessao } from '@/dados/sessao';
import { useSino } from '@/components/SinoCtx';
import { temSenha, versaoDoApp } from '@/dados/equipe';
import { naoVistas } from '@/dados/regras/ajuda';
import { usePerfil } from '@/dados/perfil';
import { bordaDe, nomeDaBorda } from '@/dados/regras/perfil';
import { PLAN_NAME } from '@/dados/regras/planos';

export default function Eu() {
  const { casa, casas, sessao, sair } = useSessao();
  /* a mesma equipe do sino: abrir as Novidades aqui apaga o ponto do sino também */
  const { equipe } = useSino();
  const { dados } = useDados();
  const baixar = useBaixarDados();
  const { ctx } = useHabitos();
  const { ctx: ctxP, jogo, ligados, plano, cheio, ocultos } = usePerfil();
  const [janela, setJanela] = useState<'' | 'casas' | 'ideias' | 'respirar' | 'ajustes' | 'aparencia' | 'excluir' | 'senha' | 'ajuda' | 'novidades' | 'fale' | 'mensagens' | 'suporte' | 'notas'>('');
  const [perfil, setPerfil] = useState<'editar' | 'bordas' | null>(null);
  const [planos, setPlanos] = useState<string | null>(null);
  const [habito, setHabito] = useState<AlvoHabito>(null);
  const [semana, setSemana] = useState<Periodo | null>(null);
  const [calma, setCalma] = useState<Habito | null>(null);
  const [luta, setLuta] = useState<Habito | null>(null);
  const [passado, setPassado] = useState(false);
  if (!casa) return null;

  const A = ctx && !ocultos.includes('goals') ? aba(ctx) : null;
  /* no limite do plano, criar abre o Homya Plus */
  const novo = (x: Exclude<AlvoHabito, null | { id: string }> = { novo: true }) =>
    cheio('goals') ? setPlanos(`Você chegou ao limite de hábitos do ${PLAN_NAME[plano]}. O que já existe continua igual.`) : setHabito(x);
  const abrir = (id: string) => setHabito({ id });
  const respirar = (g: Habito | null) => (setCalma(g), setJanela('respirar'));
  const ideia = (x: Ideia) => {
    const { kind, inicial } = formDaIdeia(x);
    setJanela('');
    novo({ novo: true, kind, inicial });
  };
  const ativos = A ? A.hoje.length + A.resto.length : 0;
  const sugestoes = ctx
    ? ideias(
        '',
        ctx.habitos.filter(g => g.status === 'active'),
        dados.membros.length <= 1,
        false,
      ).xs.slice(0, 4)
    : [];
  const w = ctx ? inicio('week', ctx.hoje) : '';
  const nota = ctx ? notaDa(dados.notasSemana, ctx.eu, w) : null;
  const mes = ctx ? resumoDoMes(ctx) : null;
  const passados = A ? A.pausados.length + A.conquistados.length : 0;

  return (
    <Tela titulo="Eu" contexto={casa.display_name}>
      {/* 1. o painel: os três anéis, um cartão por hábito (com o toque do dia) e a constância */}
      {A && ctx && A.aneis.length ? (
        <PainelEu ativos={A.aneis} c={ctx} aoAbrir={abrir} aoRespirar={respirar} aoLutar={setLuta} />
      ) : A ? (
        <Capa className="mb-6">
          <Texto estilo="rotulo" className="text-capa-texto opacity-75">
            Seus hábitos
          </Texto>
          <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto">
            Nenhum hábito ainda
          </Texto>
          <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
            Água, leitura, sono, treino: o Homya registra e mostra o seu desempenho.
          </Texto>
        </Capa>
      ) : null}
      {A ? (
        <Grupo>
          <Linha titulo="Novo hábito" icone={Plus} aoTocar={() => novo()} />
        </Grupo>
      ) : null}

      {/* sem hábito: as ideias de um toque */}
      {A && !ativos && sugestoes.length ? (
        <View className="mb-6">
          <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2">
            Para começar
          </Texto>
          <Fichas rotulo="Ideias para começar" opcoes={sugestoes.map((x, i) => [i, x.t] as [number, string])} valor={null} aoTocar={i => ideia(sugestoes[i])} />
        </View>
      ) : null}

      {/* 3. o raro, no fim: acompanhamento, pausados, ideias e Respirar (em crise, a um toque) */}
      {A ? (
        <Grupo rotulo="Acompanhar">
          <Linha titulo="Sua semana" icone={Calendar} valor={nota ? NOTAS_SEMANA[nota.rating]?.[1] : 'Como foi?'} aoTocar={() => setSemana('w')} />
          <Linha titulo="Seu mês" icone={ChartColumn} valor={mes ? mes.split(' · ')[0] : undefined} aoTocar={() => setSemana('m')} />
          {passados ? <Linha titulo="Pausados e conquistados" icone={Trophy} valor={String(passados)} aoTocar={() => setPassado(!passado)} /> : null}
          {ativos ? <Linha titulo="Ideias para você" icone={Lightbulb} aoTocar={() => setJanela('ideias')} /> : null}
          <Linha titulo="Respirar" icone={Wind} aoTocar={() => respirar(null)} />
        </Grupo>
      ) : null}
      {A && ctx && passado && A.pausados.length ? (
        <Grupo rotulo={`Pausados · ${A.pausados.length}`}>
          {A.pausados.map(g => (
            <LinhaHabito key={g.id} g={g} c={ctx} aoAbrir={() => abrir(g.id)} />
          ))}
        </Grupo>
      ) : null}
      {A && ctx && passado && A.conquistados.length ? (
        <Grupo rotulo={`Conquistados · ${A.conquistados.length}`}>
          {A.conquistados.map(g => (
            <LinhaHabito key={g.id} g={g} c={ctx} aoAbrir={() => abrir(g.id)} />
          ))}
        </Grupo>
      ) : null}

      {/* 4. você: o perfil, as bordas, o plano e os ajustes */}
      <CartaoPerfil aoAbrir={() => setPerfil('editar')} />
      <Grupo>
        {jogo ? <Linha titulo="Bordas e títulos" icone={Sparkles} valor={ctxP ? nomeDaBorda(bordaDe(ctxP, ctxP.eu)) : undefined} aoTocar={() => setPerfil('bordas')} /> : null}
        {ligados ? <Linha titulo="Homya Plus" icone={Gem} valor={plano === 'plus' ? 'Ativo' : PLAN_NAME.free} aoTocar={() => setPlanos('')} /> : null}
        <Linha titulo="Minhas anotações" icone={NotebookPen} aoTocar={() => setJanela('notas')} />
        <Linha titulo="Ajustes" icone={Settings} aoTocar={() => setJanela('ajustes')} />
        <Linha titulo="Aparência" icone={Palette} aoTocar={() => setJanela('aparencia')} />
      </Grupo>

      {/* 5. ajuda: as perguntas, o que é novo e a conversa com a equipe */}
      <Grupo>
        <Linha titulo="Ajuda" icone={CircleHelp} aoTocar={() => setJanela('ajuda')} />
        <Linha
          titulo="Novidades"
          icone={Megaphone}
          direita={equipe.novidade ? <View accessibilityLabel="tem novidade" className="h-2 w-2 rounded-full bg-primary" /> : null}
          aoTocar={() => (equipe.verNovidades(), setJanela('novidades'))}
        />
        <Linha titulo="Fale com a gente" icone={MessageCircle} aoTocar={() => setJanela('fale')} />
        {equipe.respostas.length ? (
          <Linha
            titulo="Mensagens da equipe"
            icone={Inbox}
            valor={naoVistas(equipe.respostas).length ? String(naoVistas(equipe.respostas).length) : undefined}
            aoTocar={() => (equipe.verRespostas(), setJanela('mensagens'))}
          />
        ) : null}
      </Grupo>

      <Grupo rotulo="Sua conta">
        <Linha icone={House} titulo="Minhas casas" valor={casas.length > 1 ? String(casas.length) : undefined} aoTocar={() => setJanela('casas')} />
        {temSenha(sessao?.user) ? <Linha icone={KeyRound} titulo="Alterar senha" aoTocar={() => setJanela('senha')} /> : null}
        <Linha icone={Download} titulo="Baixar meus dados" aoTocar={() => void baixar()} />
        <Linha icone={Shield} titulo="Privacidade" aoTocar={abrirPrivacidade} />
        <Linha icone={FileText} titulo="Termos de uso" aoTocar={abrirTermos} />
        <Linha icone={LogOut} titulo="Sair" perigo aoTocar={sair} />
      </Grupo>
      <Grupo>
        <Linha icone={Trash2} titulo="Excluir cadastro" perigo aoTocar={() => setJanela('excluir')} />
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

      <JanelaHabito alvo={habito} aoFechar={() => setHabito(null)} aoRespirar={g => (setHabito(null), respirar(g))} aoLutar={g => (setHabito(null), setLuta(g))} />
      <JanelaSemana aberta={!!semana} inicial={semana ?? 'w'} key={semana ?? 'x'} aoFechar={() => setSemana(null)} aoAbrir={id => (setSemana(null), abrir(id))} />
      <JanelaIdeias aberta={janela === 'ideias'} aoFechar={() => setJanela('')} aoEscolher={ideia} />
      <Respirar aberta={janela === 'respirar'} g={calma} aoFechar={() => (setJanela(''), setCalma(null))} />
      <Luta g={luta} aoFechar={() => setLuta(null)} />

      {perfil ? <JanelaPerfil aberta inicial={perfil} aoFechar={() => setPerfil(null)} /> : null}
      <JanelaAjustes aberta={janela === 'ajustes'} aoFechar={() => setJanela('')} />
      <JanelaAparencia aberta={janela === 'aparencia'} aoFechar={() => setJanela('')} />
      <JanelaExcluir aberta={janela === 'excluir'} aoFechar={() => setJanela('')} />
      <JanelaPlanos aberta={planos != null} motivo={planos || undefined} aoFechar={() => setPlanos(null)} />

      <JanelaNotas aberta={janela === 'notas'} inicio="mine" aoFechar={() => setJanela('')} />
      <JanelaCasas aberta={janela === 'casas'} aoFechar={() => setJanela('')} />
      <JanelaSenha aberta={janela === 'senha'} aoFechar={() => setJanela('')} />
      <JanelaAjuda aberta={janela === 'ajuda'} aoFechar={() => setJanela('')} aoFalar={() => setJanela('fale')} aoSuporte={() => setJanela('suporte')} />
      <JanelaNovidades aberta={janela === 'novidades'} avisos={equipe.avisos} aoFechar={() => setJanela('')} />
      <JanelaFale aberta={janela === 'fale'} aoFechar={() => setJanela('')} />
      <JanelaSuporte aberta={janela === 'suporte'} aoFechar={() => setJanela('')} />
      <JanelaMensagens aberta={janela === 'mensagens'} respostas={equipe.respostas} aoFechar={() => setJanela('')} />
    </Tela>
  );
}
