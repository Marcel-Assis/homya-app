/* A página de um livro (Goodreads, StoryGraph): onde você está, quando começou, as páginas e os dias de leitura; o ritmo neste livro
   é do Plus. Daqui se começa o livro, se marca como lido, se dá a nota e se tira da estante (com Desfazer). Voltar leva para a leitura. */
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BookCheck, BookOpen, Play, Star, Trash2 } from 'lucide-react-native';

import { Barra, Bloco, Blocos, Capa, Grupo, Icone, Linha, Texto, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { PreviaPlus, useTravas } from '@/components/eu/Plus';
import { NOME_ESTANTE } from '@/components/eu/PaginaLeitura';
import { useHabitos } from '@/dados/habitos';
import { fmt } from '@/dados/regras/habitos';
import {
  cfgDosLivros,
  comecarLivro,
  darNota,
  estanteDe,
  leituraDoLivro,
  livroAtual,
  livros,
  paginas,
  pctDoLivro,
  ritmoLeitura,
  terminarLivro,
  tirarLivro,
} from '@/dados/regras/habitos/leitura';
import { curto } from '@/lib/datas';
import { porItem } from '@/lib/porItem';

function PaginaLivro() {
  const { id, livro } = useLocalSearchParams<{ id: string; livro: string }>();
  const router = useRouter();
  const { ctx, mudarCfg } = useHabitos();
  const travas = useTravas();
  const aviso = useAviso();
  const g = ctx?.habitos.find(x => x.id === id);
  if (!ctx || !g) return null;
  const voltar: [string, never] = [g.title, `/habito/${g.id}` as never];
  const b = livros(g).find(x => x.id === livro);
  if (!b)
    return (
      <Tela titulo="Livro" voltar={voltar} aba="eu">
        <Texto tom="suave">Este livro saiu da estante.</Texto>
      </Tela>
    );
  const e = estanteDe(b),
    l = leituraDoLivro(g, ctx, b.id),
    agora = livroAtual(g)?.id === b.id,
    cur = (g.cfg?.cur as string) ?? null,
    falta = b.n ? Math.max(0, b.n - (b.at || 0)) : 0,
    ritmo = l.porDia || ritmoLeitura(g, ctx),
    dias = e === 'lendo' && falta && ritmo ? Math.ceil(falta / ritmo) : 0;
  const mudar = (books: typeof b[], c: string | null, frase: string) => aviso(frase, { desfazer: mudarCfg(g, cfgDosLivros(g, books, c)) });
  const tirar = () => {
    mudar(tirarLivro(g, b.id), cur === b.id ? null : cur, `${b.t} saiu da estante`);
    router.canGoBack() ? router.back() : router.navigate(voltar[1]);
  };
  return (
    <Tela titulo={b.t} voltar={voltar} aba="eu">
      <Capa className="mb-5">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          {e === 'lidos' && b.done ? `Lido em ${curto(b.done)}` : agora ? 'Lendo agora' : NOME_ESTANTE[e]}
        </Texto>
        <Texto estilo="tituloGrande" className="mt-2 text-capa-texto">
          {e === 'quero' ? (b.n ? paginas(b.n) : 'Na lista') : e === 'lidos' ? (b.n ? paginas(b.n) : 'Terminado') : `Página ${fmt(b.at || 0)}`}
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
          {e === 'lendo'
            ? [b.n ? `de ${fmt(b.n)} · ${Math.round(pctDoLivro(b) * 100)}%` : 'sem o total de páginas', dias ? `no seu ritmo, termina em uns ${dias} dia${dias === 1 ? '' : 's'}` : '']
                .filter(Boolean)
                .join(' · ')
            : e === 'quero'
              ? 'Comece quando quiser: ele vira o livro de agora.'
              : l.de
                ? `de ${curto(l.de)} a ${curto(b.done || l.ate || l.de)}`
                : ' '}
        </Texto>
        {e === 'lendo' && b.n ? (
          <View className="mt-4">
            <Barra pct={pctDoLivro(b)} rotulo={`${Math.round(pctDoLivro(b) * 100)}% do livro`} sobreCapa />
          </View>
        ) : null}
      </Capa>

      {e !== 'quero' ? (
        <View className="mb-6">
          <Blocos>
            <Bloco className="w-[48.25%]" rotulo="Começou" valor={l.de ? curto(l.de) : '—'} detalhe={l.de ? 'primeira leitura' : 'nada anotado'} />
            <Bloco className="w-[48.25%]" rotulo="Páginas lidas" valor={fmt(Math.round(l.pags))} detalhe={`em ${l.dias} ${l.dias === 1 ? 'dia' : 'dias'}`} quente />
          </Blocos>
        </View>
      ) : null}
      {e !== 'quero' && l.dias ? (
        (<View className="mb-6">
          <PreviaPlus titulo="Seu ritmo neste livro" motivo="O ritmo de cada livro é do Homya Plus.">
          <View className="min-h-[150px]">
          <Grupo>
            <Linha titulo="Ritmo neste livro" valor={`${fmt(Math.round(l.porDia))} pág./dia`} />
          </Grupo>
          </View>
        </PreviaPlus>
        </View>)
      ) : null}

      {e === 'lidos' ? (
        <Grupo rotulo="Sua nota" nota={b.r ? undefined : 'Toque nas estrelas para lembrar do que achou.'}>
          <View accessibilityRole="radiogroup" accessibilityLabel="Sua nota" className="flex-row justify-center gap-1 py-2">
            {[1, 2, 3, 4, 5].map(n => (
              <Pressable
                key={n}
                accessibilityRole="radio"
                accessibilityLabel={`${n} de 5`}
                accessibilityState={{ selected: b.r === n }}
                onPress={() => mudar(darNota(g, b.id, b.r === n ? 0 : n), cur, b.r === n ? 'Nota tirada' : `Nota ${n} de 5`)}
                className="min-h-toque min-w-toque items-center justify-center">
                <Icone icone={Star} cor={(b.r || 0) >= n ? 'primary' : 'muted-foreground'} tamanho={30} />
              </Pressable>
            ))}
          </View>
        </Grupo>
      ) : null}

      <Grupo>
        {e === 'quero' ? (
          <Linha titulo="Começar a ler" icone={Play} aoTocar={() => mudar(comecarLivro(g, b.id), b.id, `${b.t}: bom começo!`)} />
        ) : null}
        {e === 'lendo' && !agora ? <Linha titulo="Ler este agora" icone={BookOpen} aoTocar={() => mudar(livros(g), b.id, `Agora: ${b.t}`)} /> : null}
        {e === 'lendo' ? (
          <Linha titulo="Marcar como lido" icone={BookCheck} aoTocar={() => mudar(terminarLivro(g, b.id, ctx.hoje), cur === b.id ? null : cur, `Você terminou ${b.t}!`)} />
        ) : null}
        <Linha titulo="Tirar da estante" icone={Trash2} perigo aoTocar={tirar} />
      </Grupo>
    </Tela>
  );
}

export default porItem(PaginaLivro, 'id', 'livro');
