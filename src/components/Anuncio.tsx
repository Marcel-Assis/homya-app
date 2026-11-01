/* O anúncio do Grátis (Gus, 01/11): no alto de toda seção e página, logo abaixo do título, para sempre aparecer, numa linha só e
   numa altura fixa (ALTURA), para o layout nunca pular:
   - é um anúncio nativo do AdMob, desenhado por nós: o anunciante manda as peças (ícone, título, nome, botão) e o app monta sempre
     a mesma linha. Anúncio de outro tamanho não muda a tela: título e nome cortam em uma linha, sem ícone vai a letra do nome,
     a imagem grande e o vídeo não entram (o modelo "pequeno" do Google, só com o ícone);
   - o lugar fica reservado desde a abertura da tela (um esboço cinza enquanto carrega); sem anúncio para mostrar, a mesma linha
     mostra o Homya Plus, para nada se mexer;
   - 16 px até o primeiro bloco da tela, para ninguém tocar no anúncio sem querer (o AdMob também pune toque acidental);
   - o selo "Anúncio" no lugar do nome do assunto e o X que abre o Homya Plus ("Tirar anúncios").
   Na versão de verdade, o conteúdo vem do NativeAd do react-native-google-mobile-ads; aqui é um exemplo para o print. */
import { Pressable, View } from "react-native";
import { X } from "lucide-react-native";

import { AnuncioNativo } from "@/components/AnuncioNativo";
import { useJanelaPlanos } from "@/components/eu/Plus";
import { useAnuncios } from "@/dados/anuncios";
import { CaixaDoIcone, Icone, Texto } from "@/components/ui";
import { lugarDaRota, type LugarDoAnuncio } from "@/dados/regras/anuncios";

export const ALTURA_DO_ANUNCIO = 64;

const EXEMPLO: Record<
  LugarDoAnuncio,
  { titulo: string; quem: string; botao: string }
> = {
  hoje: {
    titulo: "Seu almoço em 30 minutos",
    quem: "Entrega Já",
    botao: "Pedir",
  },
  compras: {
    titulo: "Frete grátis na primeira compra",
    quem: "Mercado do Bairro",
    botao: "Ver",
  },
  casa: {
    titulo: "Diarista avaliada a partir de R$ 120",
    quem: "Limpa Fácil",
    botao: "Ver",
  },
  dinheiro: {
    titulo: "Conta sem tarifa e Pix com cashback",
    quem: "Banco Exemplo",
    botao: "Abrir",
  },
  metas: {
    titulo: "Inglês em 15 minutos por dia",
    quem: "Curso Exemplo",
    botao: "Testar",
  },
};

/* o anúncio no alto de toda Tela, pelo nome da rota; nas rotas de ajuste, nada */
export function AnuncioDaTela({ rota }: { rota: string }) {
  const { mostra, exemplo } = useAnuncios();
  const lugar = lugarDaRota(rota);
  if (!mostra || !lugar) return null;
  return exemplo ? (
    <Anuncio lugar={lugar} />
  ) : (
    <AnuncioDeVerdade lugar={lugar} />
  );
}

/* o X que tira os anúncios: abre o Homya Plus */
function Fechar() {
  const { abrir, janela } = useJanelaPlanos();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tirar anúncios"
        onPress={() => abrir("No Homya Plus, o app fica sem anúncios.")}
        hitSlop={4}
        className="min-h-toque min-w-toque items-center justify-center"
      >
        <Icone icone={X} tamanho={16} cor="muted-foreground" />
      </Pressable>
      {janela}
    </>
  );
}

/* sem anúncio para mostrar, a mesma linha mostra o Homya Plus, para nada se mexer */
function AnuncioDeVerdade({ lugar }: { lugar: LugarDoAnuncio }) {
  const { abrir, janela } = useJanelaPlanos();
  const reserva = (
    <View
      className="mb-4 flex-row items-center gap-3 rounded-[20px] bg-card pl-2 pr-1"
      style={{ height: ALTURA_DO_ANUNCIO }}
    >
      <Pressable
        accessibilityRole="button"
        onPress={() => abrir("No Homya Plus, o app fica sem anúncios.")}
        className="flex-1 flex-row items-center gap-3 active:opacity-80"
      >
        <CaixaDoIcone>
          <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-secondary">
            <Texto className="font-semi text-secondary-foreground">H</Texto>
          </View>
        </CaixaDoIcone>
        <View className="flex-1">
          <Texto numberOfLines={1} className="font-media">
            Homya sem anúncios
          </Texto>
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            No Plus, com gráficos e histórico
          </Texto>
        </View>
      </Pressable>
      {janela}
    </View>
  );
  return <AnuncioNativo lugar={lugar} reserva={reserva} fechar={<Fechar />} />;
}

export function Anuncio({ lugar }: { lugar: LugarDoAnuncio }) {
  const { abrir, janela } = useJanelaPlanos();
  const a = EXEMPLO[lugar];
  return (
    <View
      className="mb-4 flex-row items-center gap-3 rounded-[20px] bg-card pl-2 pr-1"
      style={{ height: ALTURA_DO_ANUNCIO }}
    >
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Anúncio de ${a.quem}: ${a.titulo}. ${a.botao}`}
        onPress={() => {}}
        className="flex-1 flex-row items-center gap-3 active:opacity-80"
      >
        <CaixaDoIcone>
          <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-secondary">
            <Texto className="font-semi text-secondary-foreground">
              {a.quem[0]}
            </Texto>
          </View>
        </CaixaDoIcone>
        <View className="flex-1">
          <Texto numberOfLines={1} className="font-media">
            {a.titulo}
          </Texto>
          <View className="flex-row items-center gap-1.5">
            <View className="rounded-[6px] border border-input px-1">
              <Texto estilo="detalhe" tom="suave" className="text-micro">
                Anúncio
              </Texto>
            </View>
            <Texto
              estilo="detalhe"
              tom="suave"
              numberOfLines={1}
              className="flex-1"
            >
              {a.quem}
            </Texto>
          </View>
        </View>
        <View className="rounded-full border border-input px-3 py-1.5">
          <Texto estilo="detalhe" className="font-semi">
            {a.botao}
          </Texto>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tirar anúncios"
        onPress={() => abrir("No Homya Plus, o app fica sem anúncios.")}
        hitSlop={4}
        className="min-h-toque min-w-toque items-center justify-center"
      >
        <Icone icone={X} tamanho={16} cor="muted-foreground" />
      </Pressable>
      {janela}
    </View>
  );
}
