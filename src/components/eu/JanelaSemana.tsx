/* Sua semana e Seu mês (js/mes.js do PWA), na mesma janela: Semana · Mês no alto e as setas para o período anterior.
   A semana: como foi (Produtiva, Mais ou menos, Procrastinei), o que atrapalhou, uma dica, as tarefas feitas, no prazo e o
   tempo, e cada hábito comparado com a semana anterior. O mês: tarefas, dias com registro, o destaque e os hábitos. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { Barras, Bloco, Blocos, Fichas, Grupo, Icone, Janela, Linha, Segmentado, Texto } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import { anterior, inicio, proximo, type Ctx } from '@/dados/regras/habitos';
import { ATRAPALHOU, faixaDaSemana, minutosTexto, NOTAS_SEMANA, seuMes, suaSemana, type LinhaHabito } from '@/dados/regras/habitos/mes';
import { emojiDe } from '@/dados/regras/habitos/tipos';

export type Periodo = 'w' | 'm';

export function JanelaSemana({ aberta, inicial = 'w', aoFechar, aoAbrir }: { aberta: boolean; inicial?: Periodo; aoFechar: () => void; aoAbrir: (id: string) => void }) {
  const { ctx } = useHabitos();
  const [per, setPer] = useState<Periodo>(inicial);
  const [k, setK] = useState<string | null>(null);
  const fechar = () => (setK(null), aoFechar());
  if (!ctx) return null;
  const atual = inicio(per === 'w' ? 'week' : 'month', ctx.hoje),
    sel = k && k <= atual ? k : atual;
  return (
    <Janela aberta={aberta} titulo={per === 'w' ? 'Sua semana' : 'Seu mês'} aoFechar={fechar}>
      <View className="mb-4">
        <Segmentado
          rotulo="Período"
          opcoes={[
            ['w', 'Semana'],
            ['m', 'Mês'],
          ]}
          valor={per}
          aoMudar={v => (setPer(v), setK(null))}
        />
      </View>
      {aberta ? (
        per === 'w' ? (
          <Semana w={sel} c={ctx} atual={atual} aoTrocar={setK} aoAbrir={aoAbrir} />
        ) : (
          <Mes k={sel} c={ctx} atual={atual} aoTrocar={setK} aoAbrir={aoAbrir} />
        )
      ) : null}
    </Janela>
  );
}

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
        <Linha key={r.g.id} titulo={`${emojiDe(r.g)} ${r.g.title}`} detalhe={r.detalhe} valor={r.valor} aoTocar={() => aoAbrir(r.g.id)} />
      ))}
    </Grupo>
  );
}

function Semana({ w, c, atual, aoTrocar, aoAbrir }: { w: string; c: Ctx; atual: string; aoTrocar: (k: string) => void; aoAbrir: (id: string) => void }) {
  const { dados } = useDados();
  const { notaDaSemana, etiquetaDaSemana } = useHabitos();
  const S = suaSemana(w, c, dados.notasSemana);
  return (
    <View>
      <Trocar
        nome={S.cur ? 'Esta semana' : faixaDaSemana(w)}
        aoAntes={S.primeira ? null : () => aoTrocar(anterior('week', w))}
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
      {S.frase ? (
        <Texto estilo="detalhe" className="mb-5 ml-2">
          {S.frase}
        </Texto>
      ) : null}
      {S.atrasadas ? (
        <Texto estilo="detalhe" tom="atencao" className="mb-4 ml-2">
          {`${S.atrasadas} tarefa${S.atrasadas > 1 ? 's' : ''} atrasada${S.atrasadas > 1 ? 's' : ''} para a próxima semana.`}
        </Texto>
      ) : null}
      <Habitos linhas={S.linhas} aoAbrir={aoAbrir} />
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
    </View>
  );
}

function Mes({ k, c, atual, aoTrocar, aoAbrir }: { k: string; c: Ctx; atual: string; aoTrocar: (k: string) => void; aoAbrir: (id: string) => void }) {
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
