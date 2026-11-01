/* Seu perfil › Minhas casas (SHEETS.houses e addhouse do PWA): trocar a casa aberta neste aparelho, criar outra ou entrar com um
   código (até 3 casas) e sair da casa aberta. É uma página (app/(abas)/eu/casas.tsx); criar, entrar e sair abrem numa janela,
   porque são um passo só. Tocar na casa aberta abre o Editar casa (Gus 01/11), para quem pode mudar a casa. Sair não tem volta: a janela pede confirmação e diz o que acontece (a casa onde só tem você é apagada). */
import { useState } from "react";
import { View } from "react-native";
import { Check, House, KeyRound, LogOut, Plus } from "lucide-react-native";

import {
  Botao,
  Grupo,
  Icone,
  Janela,
  Linha,
  Texto,
  useAviso,
} from "@/components/ui";
import { JanelaEditarCasa } from "@/components/casa/EditarCasa";
import { NovaCasa, type Modo } from "@/components/eu/NovaCasa";
import { sairDaCasa } from "@/dados/equipe";
import { usePode } from "@/dados/pontos";
import { MAX_CASAS } from "@/dados/regras/ajuda";
import { useSessao } from "@/dados/sessao";

type Pagina = "lista" | Modo | "sair";
const TITULO: Record<Pagina, string> = {
  lista: "Minhas casas",
  criar: "Criar casa",
  entrar: "Entrar com código",
  sair: "Sair da casa",
};

export function MinhasCasas() {
  const { casa, casas, escolherCasa, recarregar } = useSessao();
  const aviso = useAviso();
  const [pag, setPag] = useState<Pagina>("lista");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [editar, setEditar] = useState(false);
  const { pode } = usePode();
  if (!casa) return null;
  const fechar = () => (setPag("lista"), setErro(null));
  const sozinho = casa.member_count <= 1;
  const sair = async () => {
    setEnviando(true);
    const e = await sairDaCasa(casa.id);
    setEnviando(false);
    if (e) return setErro(e);
    fechar();
    await recarregar();
    aviso(sozinho ? "Casa apagada" : "Você saiu da casa");
  };

  return (
    <>
      <Grupo
        nota={
          pode("house")
            ? "Toque na casa aberta para mudar o nome, o emoji e a borda. A casa aberta vale só neste aparelho."
            : "A casa aberta vale só neste aparelho: no outro celular, continua a mesma."
        }
      >
        {casas.map((c) => (
          <Linha
            key={c.id}
            icone={House}
            titulo={c.name}
            detalhe={`${c.member_count === 1 ? "1 pessoa" : `${c.member_count} pessoas`} · você é ${c.display_name}`}
            direita={
              c.id === casa.id ? <Icone icone={Check} cor="primary" /> : null
            }
            rotuloAcessivel={c.id === casa.id && pode("house") ? `Editar ${c.name}` : undefined}
            aoTocar={
              c.id === casa.id
                ? pode("house")
                  ? () => setEditar(true)
                  : undefined
                : () => {
                    escolherCasa(c.id);
                    aviso(`Casa: ${c.name}`);
                  }
            }
          />
        ))}
      </Grupo>
      {casas.length < MAX_CASAS ? (
        <Grupo
          nota={`Você usa o mesmo cadastro em até ${MAX_CASAS} casas. Cada casa tem as suas tarefas, compras e contas.`}
        >
          <Linha
            icone={Plus}
            titulo="Criar casa"
            aoTocar={() => setPag("criar")}
          />
          <Linha
            icone={KeyRound}
            titulo="Entrar com código"
            aoTocar={() => setPag("entrar")}
          />
        </Grupo>
      ) : (
        <Texto estilo="detalhe" tom="suave" className="mb-6 px-4">
          {`Você já está em ${MAX_CASAS} casas, o máximo. Para criar ou entrar em outra, saia de uma delas.`}
        </Texto>
      )}
      <Grupo>
        <Linha
          icone={LogOut}
          titulo={`Sair de ${casa.name}`}
          perigo
          aoTocar={() => setPag("sair")}
        />
      </Grupo>
      <JanelaEditarCasa aberta={editar} aoFechar={() => setEditar(false)} />
      <Janela aberta={pag !== "lista"} titulo={TITULO[pag]} aoFechar={fechar}>
        {pag === "lista" ? null : pag === "sair" ? (
          <>
            <Grupo rotulo="Isso não pode ser desfeito">
              <View className="px-4 py-3">
                <Texto estilo="detalhe">
                  {sozinho
                    ? `Você é a única pessoa em ${casa.name}. Ao sair, a casa e tudo dela (tarefas, compras e contas) são apagados.`
                    : `Você deixa de ver as tarefas, compras e contas de ${casa.name}. Para voltar, vai precisar de um novo convite.`}
                </Texto>
              </View>
            </Grupo>
            {erro ? (
              <Texto
                estilo="detalhe"
                tom="atrasado"
                className="mb-3 px-2"
                accessibilityLiveRegion="polite"
              >
                {erro}
              </Texto>
            ) : null}
            <Botao
              titulo={sozinho ? "Sair e apagar a casa" : "Sair da casa"}
              tipo="perigo"
              enviando={enviando}
              onPress={sair}
            />
          </>
        ) : (
          <NovaCasa
            key={pag}
            inicial={pag}
            fixo
            apelidoInicial={casa.display_name}
            aoEntrar={(m) => {
              fechar();
              aviso(m === "criar" ? "Casa criada" : "Você entrou na casa");
            }}
          />
        )}
      </Janela>
    </>
  );
}
