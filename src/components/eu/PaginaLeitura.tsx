/* A leitura na página do hábito (Goodreads, StoryGraph): a estante (Lendo, Quero ler, Lidos), cada livro abre a página dele, e a
   Evolução, com as páginas da semana e os livros em andamento (livres); os livros do ano, o mês, a meta e o ritmo de cada livro são do Plus. */
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { BookOpen, Plus } from 'lucide-react-native';

import { Barra, Bloco, Blocos, Botao, Campo, Fichas, Grupo, Linha, Segmentado, Texto, useAviso, Vazio } from '@/components/ui';
import { useHabitos } from '@/dados/habitos';
import { fmt, inicio, lerNumero, num, proximo, type Ctx, type Habito } from '@/dados/regras/habitos';
import {
  cfgDosLivros,
  estanteDe,
  leituraDoLivro,
  lidosNoAno,
  livroNovo,
  metaDoAno,
  naEstante,
  paginas,
  pctDoLivro,
  type Estante,
  type Livro,
} from '@/dados/regras/habitos/leitura';
import { curto } from '@/lib/datas';
import { PreviaPlus } from './Plus';

export const NOME_ESTANTE: Record<Estante, string> = { lendo: 'Lendo', quero: 'Quero ler', lidos: 'Lidos' };
export const notaTexto = (r?: number) => (r ? `nota ${r} de 5` : '');
export const detalheDoLivro = (b: Livro) => {
  const e = estanteDe(b);
  if (e === 'lidos') return [b.done ? `terminou em ${curto(b.done)}` : '', notaTexto(b.r)].filter(Boolean).join(' · ');
  if (e === 'quero') return b.n ? paginas(b.n) : 'quero ler';
  return `página ${fmt(b.at || 0)}${b.n ? ` de ${fmt(b.n)}` : ''}`;
};
const livrosDoAno = (n: number) => `${n} ${n === 1 ? 'livro' : 'livros'}`;

export function Livros({ g }: { g: Habito }) {
  const router = useRouter();
  const [novo, setNovo] = useState(false);
  const abrir = (b: Livro) => router.navigate({ pathname: '/habito/[id]/livro/[livro]', params: { id: g.id, livro: b.id } });
  const grupos = (['lendo', 'quero', 'lidos'] as Estante[]).map(e => [e, naEstante(g, e)] as const).filter(([, L]) => L.length);
  return (
    <View>
      {novo ? <NovoLivro g={g} aoFim={() => setNovo(false)} /> : null}
      {!grupos.length && !novo ? (
        <Vazio
          icone={BookOpen}
          titulo="Sua estante está vazia"
          texto="Adicione o livro que você está lendo ou um que quer ler: cada um ganha a página dele, com o quanto falta."
        />
      ) : null}
      {grupos.map(([e, L]) => (
        <Grupo key={e} rotulo={NOME_ESTANTE[e]}>
          {L.map(b => (
            <Linha
              key={b.id}
              titulo={b.t}
              detalhe={detalheDoLivro(b)}
              valor={e === 'lendo' && b.n ? `${Math.round(pctDoLivro(b) * 100)}%` : undefined}
              aoTocar={() => abrir(b)}
            />
          ))}
        </Grupo>
      ))}
      {novo ? null : <Botao titulo="Adicionar livro" tipo="contorno" icone={Plus} onPress={() => setNovo(true)} />}
    </View>
  );
}

function NovoLivro({ g, aoFim }: { g: Habito; aoFim: () => void }) {
  const { mudarCfg } = useHabitos();
  const aviso = useAviso();
  const [f, setF] = useState({ t: '', n: '', at: '', e: 'lendo' as 'lendo' | 'quero' });
  const [erro, setErro] = useState<string | null>(null);
  const salvar = () => {
    const t = f.t.trim(),
      n = Math.round(num(lerNumero(f.n))),
      at = f.e === 'quero' ? 0 : Math.round(num(lerNumero(f.at)));
    if (!t) return setErro('Escreva o nome do livro.');
    if (n && at > n) return setErro('A página atual passa do total do livro.');
    const { b, books } = livroNovo(g, t, n, at, f.e === 'quero');
    const cur = f.e === 'lendo' ? b.id : ((g.cfg?.cur as string) ?? null);
    const desfazer = mudarCfg(g, cfgDosLivros(g, books, cur));
    aviso(f.e === 'quero' ? `${b.t} em Quero ler` : `${b.t}: bom começo!`, { desfazer });
    aoFim();
  };
  return (
    <View className="mb-6">
      <Campo rotulo="Nome do livro" value={f.t} onChangeText={t => (setF({ ...f, t }), setErro(null))} placeholder="Ex.: Dom Casmurro" erro={erro} />
      <View className="mb-4">
        <Segmentado
          rotulo="Onde entra"
          opcoes={[
            ['lendo', 'Lendo agora'],
            ['quero', 'Quero ler'],
          ]}
          valor={f.e}
          aoMudar={e => setF({ ...f, e })}
        />
      </View>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Campo rotulo="Páginas do livro" value={f.n} onChangeText={n => setF({ ...f, n })} keyboardType="number-pad" placeholder="256" />
        </View>
        {f.e === 'lendo' ? (
          <View className="flex-1">
            <Campo rotulo="Está na página" value={f.at} onChangeText={at => setF({ ...f, at })} keyboardType="number-pad" placeholder="0" />
          </View>
        ) : null}
      </View>
      <View className="flex-row gap-2">
        <Botao titulo="Voltar" tipo="contorno" className="flex-1" onPress={aoFim} />
        <Botao titulo="Adicionar" className="flex-1" onPress={salvar} />
      </View>
    </View>
  );
}

export function EvolucaoLeitura({ g, c }: { g: Habito; c: Ctx }) {
  const { mudarCfg } = useHabitos();
  const ano = c.hoje.slice(0, 4),
    lidos = lidosNoAno(g, ano),
    meta = metaDoAno(g),
    m0 = inicio('month', c.hoje),
    m1 = proximo('month', m0);
  const noMes = c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day >= m0 && e.on_day < m1);
  const pags = noMes.reduce((a, e) => a + num(e.amount), 0);
  const comRitmo = [...naEstante(g, 'lendo'), ...naEstante(g, 'lidos')]
    .map(b => ({ b, l: leituraDoLivro(g, c, b.id) }))
    .filter(x => x.l.dias)
    .slice(0, 8);
  const s0 = inicio('week', c.hoje),
    naSemana = c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day >= s0 && e.on_day < proximo('week', s0));
  return (
    <View>
      <View className="mb-6">
        <Blocos>
          <Bloco
            className="w-[48.25%]"
            rotulo="Na semana"
            valor={`${fmt(Math.round(naSemana.reduce((a, e) => a + num(e.amount), 0)))} pág.`}
            detalhe={`${new Set(naSemana.map(e => e.on_day)).size} dias de leitura`}
          />
          <Bloco
            className="w-[48.25%]"
            rotulo="Lendo"
            valor={livrosDoAno(naEstante(g, 'lendo').length)}
            detalhe={`${naEstante(g, 'quero').length} em Quero ler`}
          />
        </Blocos>
      </View>
      {(<PreviaPlus titulo="Os livros do ano, o alvo e o ritmo de cada livro" motivo="As análises da leitura (o ano, o alvo e o ritmo de cada livro) são do Homya Plus.">
        <>
          <View className="mb-6">
            <Blocos>
              <Bloco className="w-[48.25%]" rotulo={`Lidos em ${ano}`} valor={livrosDoAno(lidos)} detalhe={meta ? `alvo: ${meta}` : 'terminados'} quente />
              <Bloco
                className="w-[48.25%]"
                rotulo="No mês"
                valor={`${fmt(Math.round(pags))} pág.`}
                detalhe={`${new Set(noMes.map(e => e.on_day)).size} dias de leitura`}
              />
            </Blocos>
          </View>
          <Grupo rotulo={`Alvo de ${ano}`} brilho nota={meta ? undefined : 'Escolha quantos livros quer ler no ano, como no desafio de leitura.'}>
            <View className="px-4 py-4">
              {meta ? (
                <>
                  <Texto className="mb-2">{`${livrosDoAno(lidos)} de ${meta}`}</Texto>
                  <Barra pct={Math.min(1, lidos / meta)} rotulo={`${lidos} de ${meta} livros no ano`} cor={lidos >= meta ? 'success' : 'grafico-1'} />
                </>
              ) : null}
              <Fichas
                rotulo="Livros no ano"
                className={meta ? 'mt-4' : undefined}
                opcoes={[6, 12, 24, 52].map(n => [n, String(n)] as [number, string])}
                valor={meta || undefined}
                aoTocar={n => mudarCfg(g, { ano: n === meta ? 0 : n })}
              />
            </View>
          </Grupo>
          {comRitmo.length ? (
            <Grupo rotulo="Ritmo de cada livro" nota="Páginas por dia de leitura: o dia sem leitura não conta.">
              {comRitmo.map(({ b, l }) => (
                <Linha
                  key={b.id}
                  titulo={b.t}
                  detalhe={`${l.dias} ${l.dias === 1 ? 'dia' : 'dias'} de leitura`}
                  valor={`${fmt(Math.round(l.porDia))} pág./dia`}
                />
              ))}
            </Grupo>
          ) : null}
        </>
      </PreviaPlus>)}
    </View>
  );
}
