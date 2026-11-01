/* PROPOSTA (01/11): o anúncio nativo do Grátis, no fim da tela, no desenho de uma linha do app (pílula cinza, ícone à esquerda),
   com o selo "Anúncio" (o AdMob exige que fique claro) e o "Tirar anúncios" que abre o Homya Plus. Na versão de verdade, o
   conteúdo vem do NativeAd do react-native-google-mobile-ads; aqui é um exemplo para o print. */
import { Pressable, View } from 'react-native';
import { Store } from 'lucide-react-native';

import { useJanelaPlanos } from '@/components/eu/Plus';
import { Botao, CaixaDoIcone, Icone, Texto } from '@/components/ui';
import { lugarDaRota, type LugarDoAnuncio } from '@/dados/regras/anuncios';

const EXEMPLO: Record<LugarDoAnuncio, { titulo: string; texto: string; botao: string }> = {
  hoje: { titulo: 'Entrega Já', texto: 'Seu almoço em 30 minutos, frete grátis hoje.', botao: 'Pedir' },
  compras: { titulo: 'Mercado do Bairro', texto: 'Frete grátis na primeira compra pelo app.', botao: 'Ver oferta' },
  casa: { titulo: 'Limpa Fácil', texto: 'Diarista avaliada, a partir de R$ 120.', botao: 'Saber mais' },
  dinheiro: { titulo: 'Banco Exemplo', texto: 'Conta sem tarifa e Pix com cashback.', botao: 'Abrir conta' },
  metas: { titulo: 'Curso Exemplo', texto: 'Inglês em 15 minutos por dia.', botao: 'Testar grátis' },
};

/* o anúncio no fim de toda Tela (Gus, 01/11), pelo nome da rota; nas rotas de ajuste, nada */
export function AnuncioDaTela({ rota }: { rota: string }) {
  const lugar = lugarDaRota(rota);
  return lugar ? <Anuncio lugar={lugar} /> : null;
}

export function Anuncio({ lugar }: { lugar: LugarDoAnuncio }) {
  const { abrir, janela } = useJanelaPlanos();
  const a = EXEMPLO[lugar];
  return (
    <View className="mb-6 mt-2">
      <View className="mb-1 flex-row items-center justify-between pl-4 pr-2">
        <View className="rounded-full border border-input px-2 py-0.5">
          <Texto estilo="rotulo" tom="suave">
            Anúncio
          </Texto>
        </View>
        <Pressable accessibilityRole="button" onPress={() => abrir('No Homya Plus, o app fica sem anúncios.')} className="min-h-toque justify-center px-2">
          <Texto estilo="detalhe" tom="destaque" className="font-media">
            Tirar anúncios
          </Texto>
        </Pressable>
      </View>
      <View className="flex-row items-center gap-3 rounded-[20px] bg-card px-4 py-3" accessible accessibilityLabel={`Anúncio: ${a.titulo}. ${a.texto}`}>
        <CaixaDoIcone>
          <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-secondary">
            <Icone icone={Store} tamanho={20} cor="muted-foreground" />
          </View>
        </CaixaDoIcone>
        <View className="flex-1">
          <Texto className="font-semi" numberOfLines={1}>
            {a.titulo}
          </Texto>
          <Texto estilo="detalhe" tom="suave" numberOfLines={2}>
            {a.texto}
          </Texto>
        </View>
        <Botao titulo={a.botao} pequeno tipo="contorno" onPress={() => {}} />
      </View>
      {janela}
    </View>
  );
}
