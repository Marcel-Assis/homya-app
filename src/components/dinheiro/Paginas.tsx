/* Peças das páginas dedicadas de Dinheiro (Gus, 25/10): a capa com o número que decide, o mês (‹ outubro ›) e a evolução dos
   gastos (★ Homya Plus). Sem peça nova: Capa, Segmentado, Barras, Blocos e as travas do Plus (LinhaPlus, VazioPlus). */
import { Pressable, TextInput, View } from 'react-native';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react-native';

import { Barras, Bloco, Blocos, Capa, Grupo, Icone, Texto } from '@/components/ui';
import { LinhaPlus, useTravas, VazioPlus } from '@/components/eu/Plus';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import type { Vista } from '@/dados/regras/dinheiro';
import { evolucaoDosGastos } from '@/dados/regras/paginasDinheiro';
import { useTema } from '@/tema/TemaProvider';
import { brl, hojeStr, mesChave, nomeMes, semEmoji, somarMeses } from '@/lib/datas';

export const Maiuscula = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const mesCurto = (k: string) => Maiuscula(nomeMes(k).slice(0, 3));
/* os gastos chegam dos últimos 4 meses (dados.tsx); no Grátis, só o mês atual */
export const MESES_DOS_GASTOS = 4;

/* a capa: o rótulo, o número grande e uma frase */
export function CapaNumero({ rotulo, numero, frase }: { rotulo: string; numero: string; frase?: string }) {
  return (
    <Capa className="mb-4">
      <Texto estilo="rotulo" className="text-capa-texto opacity-75">
        {rotulo}
      </Texto>
      <Texto estilo="tituloGrande" className="mt-2 text-capa-texto" accessibilityLiveRegion="polite" numberOfLines={1}>
        {numero}
      </Texto>
      {frase ? (
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
          {frase}
        </Texto>
      ) : null}
    </Capa>
  );
}

/* o mês aberto, com o anterior e o próximo; desde: o primeiro mês que dá para abrir. No Grátis, os de antes ficam no Plus (a linha) */
export function MesDaPagina({ k, aoMudar, desde }: { k: string; aoMudar: (k: string) => void; desde: string }) {
  const { histDesde } = useTravas();
  const agora = mesChave();
  const antes = k > desde,
    depois = k < agora;
  return (
    <>
      <View className="mb-3 flex-row items-center justify-between">
        <Pressable accessibilityRole="button" accessibilityLabel="Mês anterior" disabled={!antes} onPress={() => aoMudar(somarMeses(k, -1))} className="min-h-toque min-w-toque items-center justify-center">
          <Icone icone={ChevronLeft} tamanho={22} cor={antes ? undefined : 'muted-foreground'} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Voltar ao mês de hoje" disabled={k === agora} onPress={() => aoMudar(agora)} className="min-h-toque justify-center px-3">
          <Texto className="font-semi">{`${Maiuscula(nomeMes(k))} ${k.slice(0, 4)}`}</Texto>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Próximo mês" disabled={!depois} onPress={() => aoMudar(somarMeses(k, 1))} className="min-h-toque min-w-toque items-center justify-center">
          <Icone icone={ChevronRight} tamanho={22} cor={depois ? undefined : 'muted-foreground'} />
        </Pressable>
      </View>
      {histDesde && k <= histDesde ? <LinhaPlus titulo="Meses anteriores no Homya Plus" motivo={FRASE_HISTORICO} /> : null}
    </>
  );
}

/* o primeiro mês dos gastos que a pessoa abre: os que o app guarda e, no Grátis, só o atual */
export function useDesdeDosGastos() {
  const { histDesde } = useTravas();
  const guardados = somarMeses(mesChave(), -MESES_DOS_GASTOS);
  return histDesde && histDesde > guardados ? histDesde : guardados;
}

/* a evolução (★ Plus): o que saiu mês a mês, a comparação com o mês passado, onde mais subiu e a média por dia.
   cat: só uma categoria (a página dela). No Grátis, a linha "Ver com o Plus" no lugar. */
export function EvolucaoDosGastos({ k, vista, cat }: { k: string; vista: Vista; cat?: string }) {
  const d = useDadosDinheiro();
  const { eu } = useDados();
  const { graficos } = useTravas();
  if (graficos)
    return (
      <VazioPlus
        titulo="A evolução no Homya Plus"
        texto={`Veja ${cat ? semEmoji(cat) : 'o que saiu'} mês a mês, a comparação com o mês passado, onde mais subiu e a média por dia.`}
        motivo="A evolução dos gastos é do Homya Plus."
      />
    );
  const X = evolucaoDosGastos(d, k, eu ?? '', hojeStr(), vista, MESES_DOS_GASTOS + 1, cat);
  const mesPassado = nomeMes(somarMeses(k, -1));
  return (
    <>
      <Grupo brilho rotulo="Mês a mês" nota={X.media ? `A linha tracejada é a média dos meses antes de ${nomeMes(k)}.` : undefined}>
        <View className="px-4 py-4">
          <Barras
            rotulo={cat ? `${semEmoji(cat)} nos últimos meses` : 'O que saiu nos últimos meses'}
            aviso="Toque numa barra para ver o mês."
            media={X.media || undefined}
            itens={X.barras.map(x => ({ rotulo: mesCurto(x.k), v: x.v, dica: `${Maiuscula(nomeMes(x.k))}: ${brl(x.v)}` }))}
          />
        </View>
      </Grupo>
      <Blocos>
        <Bloco className="w-[48.5%]" rotulo={`Comparado a ${mesPassado}`} valor={`${X.dif > 0 ? '+' : X.dif < 0 ? '−' : ''}${brl(Math.abs(X.dif))}`} detalhe={X.dif > 0 ? 'a mais' : X.dif < 0 ? 'a menos' : 'igual'} />
        <Bloco className="w-[48.5%]" rotulo="Por dia" valor={brl(X.porDia)} detalhe={`em ${nomeMes(k)}`} />
      </Blocos>
      {X.subiu ? (
        <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
          {`O que mais subiu: ${semEmoji(X.subiu.c)}, ${brl(X.subiu.mais)} a mais que em ${mesPassado}.`}
        </Texto>
      ) : null}
    </>
  );
}

/* buscar pelo nome, como a busca da Ajuda (a pílula com a lupa) */
export function CampoBusca({ valor, aoMudar, dica, rotulo }: { valor: string; aoMudar: (t: string) => void; dica: string; rotulo: string }) {
  const { cores } = useTema();
  return (
    <View className="mb-4 min-h-[48px] flex-row items-center gap-2 rounded-full border border-input bg-card px-4">
      <Icone icone={Search} cor="muted-foreground" tamanho={18} />
      <TextInput
        value={valor}
        onChangeText={aoMudar}
        placeholder={dica}
        placeholderTextColor={cores['muted-foreground']}
        accessibilityLabel={rotulo}
        returnKeyType="search"
        autoCorrect={false}
        className="min-w-0 flex-1 py-3 font-regular text-corpo text-foreground"
      />
    </View>
  );
}
