/* Seu perfil (o SHEETS.settings do PWA): abre pela sua foto, no alto de toda aba (VoceTopo), e não mora no Eu, que fica só com o
   que é seu no dia a dia (Gus, 30/10). Como os Ajustes do iPhone: o cartão do perfil no alto; você (bordas, Homya Plus, Ajustes,
   Aparência), a ajuda (Ajuda, Novidades, Fale com a gente e Mensagens da equipe) e a conta (Minhas casas, alterar a senha,
   privacidade, termos, sair e excluir o cadastro, como as lojas pedem). As linhas abrem as páginas de app/(abas)/eu; o que é um
   passo só (Fale com a gente, alterar a senha, excluir) continua janela. */
import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import {
  CircleHelp,
  Download,
  FileText,
  Gem,
  House,
  Inbox,
  KeyRound,
  LogOut,
  MessageCircle,
  Megaphone,
  Palette,
  Settings,
  Shield,
  Sparkles,
  Trash2,
} from "lucide-react-native";

import { Grupo, Linha, LinhaChave, Texto } from "@/components/ui";
import { useTesteDeAnuncios } from "@/dados/anuncios";
import { Tela } from "@/components/ui/Tela";
import { JanelaFale } from "@/components/eu/Ajuda";
import {
  JanelaExcluir,
  JanelaSenha,
  abrirPrivacidade,
  abrirTermos,
  useBaixarDados,
} from "@/components/eu/Conta";
import { CartaoPerfil } from "@/components/eu/Perfil";
import { useSino } from "@/components/SinoCtx";
import { temSenha, versaoDoApp } from "@/dados/equipe";
import { naoVistas } from "@/dados/regras/ajuda";
import { usePerfil } from "@/dados/perfil";
import { bordaDe, nomeDaBorda } from "@/dados/regras/perfil";
import { PLAN_NAME } from "@/dados/regras/planos";
import { useSessao } from "@/dados/sessao";

export default function SeuPerfil() {
  const router = useRouter();
  const { casa, casas, sessao, sair } = useSessao();
  /* a mesma equipe do sino: abrir as Novidades aqui apaga o ponto do sino também */
  const { equipe } = useSino();
  const baixar = useBaixarDados();
  const teste = useTesteDeAnuncios();
  const { ctx: ctxP, jogo, ligados, plano } = usePerfil();
  const [janela, setJanela] = useState<"" | "excluir" | "senha" | "fale">("");
  if (!casa) return null;

  return (
    <Tela titulo="Seu perfil" voltar={["Hoje", "/"]}>
      {/* você: o perfil, as bordas, o plano e os ajustes */}
      <CartaoPerfil aoAbrir={() => router.push("/eu/perfil")} />
      <Grupo>
        {jogo ? (
          <Linha
            titulo="Bordas e títulos"
            icone={Sparkles}
            valor={ctxP ? nomeDaBorda(bordaDe(ctxP, ctxP.eu)) : undefined}
            aoTocar={() => router.push("/eu/perfil/bordas")}
          />
        ) : null}
        {ligados ? (
          <Linha
            titulo="Homya Plus"
            icone={Gem}
            valor={plano === "plus" ? "Ativo" : PLAN_NAME.free}
            aoTocar={() => router.push("/eu/plus")}
          />
        ) : null}
        <Linha
          titulo="Ajustes"
          icone={Settings}
          aoTocar={() => router.push("/eu/ajustes")}
        />
        <Linha
          titulo="Aparência"
          icone={Palette}
          aoTocar={() => router.push("/eu/aparencia")}
        />
      </Grupo>

      {/* a ajuda: as perguntas, o que é novo e a conversa com a equipe */}
      <Grupo>
        <Linha
          titulo="Ajuda"
          icone={CircleHelp}
          aoTocar={() => router.push("/eu/ajuda")}
        />
        <Linha
          titulo="Novidades"
          icone={Megaphone}
          direita={
            equipe.novidade ? (
              <View
                accessibilityLabel="tem novidade"
                className="h-2 w-2 rounded-full bg-primary"
              />
            ) : null
          }
          aoTocar={() => router.push("/eu/novidades")}
        />
        <Linha
          titulo="Fale com a gente"
          icone={MessageCircle}
          aoTocar={() => setJanela("fale")}
        />
        {equipe.respostas.length ? (
          <Linha
            titulo="Mensagens da equipe"
            icone={Inbox}
            valor={
              naoVistas(equipe.respostas).length
                ? String(naoVistas(equipe.respostas).length)
                : undefined
            }
            aoTocar={() => router.push("/eu/mensagens")}
          />
        ) : null}
      </Grupo>

      {teste.admin ? (
        <Grupo
          rotulo="Só para o admin"
          nota="Mostra o anúncio do alto das telas neste aparelho, em qualquer plano, para testar nos builds. No build de teste vem o anúncio de exemplo do Google; nos outros, o de verdade: não toque nele."
        >
          <LinhaChave
            titulo="Ver anúncios neste aparelho"
            icone={Megaphone}
            ligado={teste.ligado}
            aoMudar={teste.mudar}
          />
        </Grupo>
      ) : null}
      <Grupo rotulo="Sua conta">
        <Linha
          icone={House}
          titulo="Minhas casas"
          valor={casas.length > 1 ? String(casas.length) : undefined}
          aoTocar={() => router.push("/eu/casas")}
        />
        {temSenha(sessao?.user) ? (
          <Linha
            icone={KeyRound}
            titulo="Alterar senha"
            aoTocar={() => setJanela("senha")}
          />
        ) : null}
        <Linha
          icone={Download}
          titulo="Baixar meus dados"
          aoTocar={() => void baixar()}
        />
        <Linha icone={Shield} titulo="Privacidade" aoTocar={abrirPrivacidade} />
        <Linha icone={FileText} titulo="Termos de uso" aoTocar={abrirTermos} />
        <Linha icone={LogOut} titulo="Sair" perigo aoTocar={sair} />
      </Grupo>
      <Grupo>
        <Linha
          icone={Trash2}
          titulo="Excluir cadastro"
          perigo
          aoTocar={() => setJanela("excluir")}
        />
      </Grupo>
      {/* com que cadastro entrou e qual versão está usando (o que o suporte pergunta primeiro) */}
      <View className="mb-6 items-center gap-1">
        {sessao?.user?.email ? (
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {sessao.user.email}
          </Texto>
        ) : null}
        <Texto
          estilo="detalhe"
          tom="suave"
        >{`Homya · versão ${versaoDoApp()}`}</Texto>
      </View>

      <JanelaExcluir
        aberta={janela === "excluir"}
        aoFechar={() => setJanela("")}
      />
      <JanelaSenha aberta={janela === "senha"} aoFechar={() => setJanela("")} />
      <JanelaFale aberta={janela === "fale"} aoFechar={() => setJanela("")} />
    </Tela>
  );
}
