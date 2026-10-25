/* Sua semana e Seu mês (js/mes.js do PWA), as partes da página /eu/semana: as setas para o período anterior.
   A semana: como foi (Produtiva, Mais ou menos, Procrastinei), o que atrapalhou, uma dica, as tarefas feitas, no prazo e o
   tempo, e cada hábito comparado com a semana anterior. O mês: tarefas, dias com registro, o destaque e os hábitos.
   No Grátis (Gus, 25/10), a semana é livre e as semanas dos meses anteriores, o gráfico das semanas, a comparação com a semana
   anterior e o Seu mês são do Plus. */
import { Pressable, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { Barras, Bloco, Blocos, Fichas, Grupo, Icone, Linha, Texto } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import { anterior, inicio, proximo, type Ctx } from '@/dados/regras/habitos';
import { ATRAPALHOU, faixaDaSemana, minutosTexto, NOTAS_SEMANA, seuMes, suaSemana, type LinhaHabito, variacaoTexto } from '@/dados/regras/habitos/mes';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { iconeDo } from './IconeHabito';
import { LinhaPlus, PreviaPlus, useTravas } from './Plus';

export type Periodo = 'w' | 'm';

/* o período e as setas (a seta da frente some no período atual) */
function Trocar({ nome, aoAntes, aoDepois }: { nome: string; aoAntes: (() => void) | null; aoDepois: (() => void) | null }) {
  const seta = (ic: typeof ChevronLeft, rot: string, fn: (() => void) | null) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rot}
      disabled={!fn}
      onPress={fn ?? undefined}
      className={`min-h-toque min-w-toque items-center justify-center ${fn ? '' : 'opacity-0'}`}>
      <Icone icone={ic} tamanho={22} />
    </Pressable>
  );
  return (
    <View className="mb-5 flex-row items-center justify-between">
      {seta(ChevronLeft, 'Período anterior', aoAntes)}
      <Texto estilo="botao" className="flex-1 text-center" accessibilityLiveRegion="polite">
        {nome}
      </Texto>
      {seta(ChevronRight, 'Próximo período', aoDepois)}
    </View>
  );
}

function Habitos({ linhas, aoAbrir }: { linhas: LinhaHabito[]; aoAbrir: (id: string) => void }) {
  if (!linhas.length) return null;
  return (
    <Grupo rotulo="Hábitos">
      {linhas.map(r => (
        <Linha key={r.g.id} titulo={r.g.title} icone={iconeDo(r.g.kind)} detalhe={r.detalhe} valor={r.valor} aoTocar={() => aoAbrir(r.g.id)} />
      ))}
    </Grupo>
  );
}

export function Semana({ w, c, atual, aoTrocar, aoAbrir }: { w: string; c: Ctx; atual: string; aoTrocar: (k: string) => void; aoAbrir: (id: string) => void }) {
  const { dados } = useDados();
  const { notaDaSemana, etiquetaDaSemana } = useHabitos();
  const travas = useTravas();
  const S = suaSemana(w, c, dados.notasSemana);
  /* no Grátis, a comparação com a semana anterior vai para a prévia borrada; a semana mostra o que foi feito */
  const comparar = !travas.graficos,
    linhas = comparar ? S.linhas : S.linhas.map(r => ({ ...r, detalhe: r.livre })),
    frase = comparar ? S.frase : S.fraseLivre;
  /* no Grátis, a seta para antes do mês atual (a semana que começou no mês anterior ainda abre) */
  const travada = !S.primeira && !!travas.histDesde && proximo('week', anterior('week', w)) <= travas.histDesde;
  return (
    <View>
      <Trocar
        nome={S.cur ? 'Esta semana' : faixaDaSemana(w)}
        aoAntes={S.primeira || travada ? null : () => aoTrocar(anterior('week', w))}
        aoDepois={w < atual ? () => aoTrocar(proximo('week', w)) : null}
      />
      <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2">
        Como foi?
      </Texto>
      <Fichas
        rotulo="Como foi a semana"
        className="mb-4"
        opcoes={([1, 2, 3] as const).map(v => [v, NOTAS_SEMANA[v][1]] as [number, string])}
        valor={S.nota?.rating ?? null}
        aoTocar={v => notaDaSemana(w, v)}
      />
      {S.nota && S.nota.rating > 1 ? (
        <>
          <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2">
            O que atrapalhou
          </Texto>
          <Fichas rotulo="O que atrapalhou" className="mb-4" opcoes={ATRAPALHOU.map(t => [t, t] as [string, string])} valores={S.nota.tags} aoTocar={t => etiquetaDaSemana(w, t)} />
        </>
      ) : null}
      {S.dica ? (
        <Texto estilo="detalhe" tom="suave" className="mb-5 ml-2">
          {S.dica}
        </Texto>
      ) : null}

      <Blocos>
        <Bloco className="w-[48.5%]" rotulo="Tarefas feitas" valor={String(S.n)} detalhe={S.min ? `${minutosTexto(S.min)} nelas` : undefined} />
        <Bloco className="w-[48.5%]" rotulo="No prazo" valor={S.noPrazo == null ? '—' : `${S.noPrazo}%`} />
      </Blocos>
      {frase ? (
        <Texto estilo="detalhe" className="mb-5 ml-2">
          {frase}
        </Texto>
      ) : null}
      {S.atrasadas ? (
        <Texto estilo="detalhe" tom="atencao" className="mb-4 ml-2">
          {`${S.atrasadas} tarefa${S.atrasadas > 1 ? 's' : ''} atrasada${S.atrasadas > 1 ? 's' : ''} para a próxima semana.`}
        </Texto>
      ) : null}
      <Habitos linhas={linhas} aoAbrir={aoAbrir} />
      {!comparar && (S.n || S.linhas.length) ? (
        <View className="mb-6">
          <PreviaPlus titulo="Comparado com a semana anterior" motivo="A comparação com a semana anterior é do Homya Plus.">
            <Grupo rotulo="Comparado com a semana anterior">
              {S.n ? <Linha titulo="Tarefas feitas" valor={String(S.n)} detalhe={variacaoTexto(S.ch, 'a semana anterior') || 'sem tarefas na anterior'} /> : null}
              {S.linhas.map(r => (
                <Linha key={r.g.id} titulo={r.g.title} icone={iconeDo(r.g.kind)} valor={r.valor} detalhe={r.detalhe} />
              ))}
            </Grupo>
          </PreviaPlus>
        </View>
      ) : null}
      {travada ? <LinhaPlus titulo="As semanas anteriores com o Plus" motivo={FRASE_HISTORICO} /> : null}
      <PreviaPlus titulo="As tarefas das últimas 8 semanas" motivo="O gráfico das semanas é do Homya Plus.">
        <>
          <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2">
            Tarefas por semana
          </Texto>
          <Barras
            key={w}
            itens={S.barras}
            rotulo="Tarefas feitas nas últimas 8 semanas"
            inicial={Math.max(
              0,
              S.barras.findIndex(b => b.destaque),
            )}
          />
        </>
      </PreviaPlus>
    </View>
  );
}

export function Mes({ k, c, atual, aoTrocar, aoAbrir }: { k: string; c: Ctx; atual: string; aoTrocar: (k: string) => void; aoAbrir: (id: string) => void }) {
  const M = seuMes(k, c);
  return (
    <View>
      <Trocar
        nome={M.R.cur ? 'Este mês' : `${M.nome[0].toUpperCase()}${M.nome.slice(1)} de ${M.ano}`}
        aoAntes={M.primeiro ? null : () => aoTrocar(anterior('month', k))}
        aoDepois={k < atual ? () => aoTrocar(proximo('month', k)) : null}
      />
      <Blocos>
        <Bloco className="w-[48.5%]" rotulo="Tarefas feitas" valor={String(M.tarefas.n)} detalhe={M.tarefas.pts ? `${M.tarefas.pts} pts` : undefined} />
        <Bloco className="w-[48.5%]" rotulo="Dias ativos" valor={String(M.dias)} detalhe="com tarefa ou registro" />
      </Blocos>
      {M.destaque ? (
        <Texto estilo="detalhe" className="mb-5 ml-2">
          {M.destaque}
        </Texto>
      ) : null}
      <Habitos linhas={M.linhas} aoAbrir={aoAbrir} />
      <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2">
        Tarefas por mês
      </Texto>
      <Barras
        key={k}
        itens={M.barras}
        rotulo="Tarefas feitas nos últimos 4 meses"
        inicial={Math.max(
          0,
          M.barras.findIndex(b => b.destaque),
        )}
      />
    </View>
  );
}
