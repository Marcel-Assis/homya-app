/* A página do cômodo (Gus 25/10, "Páginas dedicadas"): a capa com quanto o cômodo está em dia e a última vez que alguém cuidou;
   as tarefas dele, cada uma com a última vez e quem fez; o Dia da faxina; e o Acompanhamento (o que foi feito ali, o mês atual no
   Grátis; quem cuida e o cômodo mais esquecido da casa no Plus). Mora na Casa; Editar abre o nome e o Excluir. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Sparkles, Trash2 } from 'lucide-react-native';

import { EscolhaDoIcone, IconeComodo, chaveDoIcone } from '@/components/casa/IconeComodo';
import { JanelaFaxina } from '@/components/casa/Janelas';
import { LinhaPlus, PreviaPlus, useTravas } from '@/components/eu/Plus';
import { JanelaTarefa, type AlvoTarefa } from '@/components/tarefas/JanelaTarefa';
import { Barra, Botao, Campo, Capa, Grupo, Janela, Linha, LinhaItem, Texto, Vazio, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { comodosDe, proximaFaxina, tarefasDoComodo, ultimaVez, type Comodo, type CtxCasa } from '@/dados/regras/casa';
import { semanaDoComodo, textoDaSemana } from '@/dados/regras/casaSeda';
import { divisaoDoComodo, feitasDoComodo, maisEsquecido, ultimaDaTarefa } from '@/dados/regras/comodo';
import type { Tarefa } from '@/dados/regras/hoje';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { curto, diaFalado, diaLocal } from '@/lib/datas';
import { porItem } from '@/lib/porItem';

const MAX_FEITO = 5;

function PaginaComodo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ctx, podeCasa } = useCasa();
  const [editar, setEditar] = useState(false);
  const [faxina, setFaxina] = useState(false);
  const [alvo, setAlvo] = useState<AlvoTarefa>(null);
  const voltar: [string, '/casa'] = ['Casa', '/casa'];
  const r = ctx ? comodosDe(ctx.info).find(x => x.id === id) : undefined;
  if (!ctx || !r)
    return (
      <Tela titulo="Cômodo" voltar={voltar} aba="casa">
        <Grupo>
          <Vazio icone={Sparkles} titulo="Não existe mais" texto="Este cômodo foi excluído." />
        </Grupo>
      </Tela>
    );
  const fx = proximaFaxina(ctx);
  return (
    <Tela
      titulo={r.n}
      voltar={voltar}
      aba="casa"
      direita={
        podeCasa ? (
          <Pressable accessibilityRole="button" onPress={() => setEditar(true)} className="min-h-toque justify-center px-2">
            <Texto estilo="botao" tom="destaque">
              Editar
            </Texto>
          </Pressable>
        ) : undefined
      }>
      <CapaDoComodo ctx={ctx} r={r} />
      <Tarefas ctx={ctx} r={r} aoAbrir={t => setAlvo({ t })} />
      <Grupo>
        <Linha icone={Sparkles} titulo="Dia da faxina" valor={fx ? diaFalado(fx.due_date, ctx.hoje) : 'Marcar'} aoTocar={() => setFaxina(true)} />
      </Grupo>
      <Acompanhamento ctx={ctx} r={r} />
      <JanelaFaxina aberta={faxina} aoFechar={() => setFaxina(false)} />
      <JanelaTarefa alvo={alvo} aoFechar={() => setAlvo(null)} />
      <JanelaEditar r={r} aberta={editar} aoFechar={() => setEditar(false)} />
    </Tela>
  );
}

function CapaDoComodo({ ctx, r }: { ctx: CtxCasa; r: Comodo }) {
  /* a mesma medida do cartão da Casa (Gus 13/12/2026, escolha A): as tarefas do cômodo feitas nesta semana */
  const S = semanaDoComodo(ctx, r.id),
    U = ultimaVez(ctx, r.id);
  return (
    <Capa className="mb-5">
      <View className="flex-row items-center gap-2">
        <IconeComodo id={r.id} nome={r.n} icone={r.i} tamanho={16} cor="capa-texto" />
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          Esta semana
        </Texto>
      </View>
      <Texto estilo="numero" className="mt-2 text-capa-texto">
        {S ? `${S.feitas} de ${S.total}` : '—'}
      </Texto>
      <View className="mt-3">
        <Barra pct={S?.p ?? 0} rotulo={S ? `${r.n}: ${textoDaSemana(S)}` : 'Nada para fazer nesta semana'} cor={S && S.p >= 1 ? 'success' : 'grafico-1'} />
      </View>
      <Texto estilo="detalhe" className="mt-2 text-capa-texto opacity-80">
        {U ? U.texto.replace(/^l/, 'L') : 'Ninguém cuidou ainda'}
      </Texto>
    </Capa>
  );
}

/* as tarefas do cômodo: o prazo e a última vez, com quem fez (as duas informações da linha) */
function Tarefas({ ctx, r, aoAbrir }: { ctx: CtxCasa; r: Comodo; aoAbrir: (t: Tarefa) => void }) {
  const { concluir, feita } = useDados();
  const aviso = useAviso();
  const ts = tarefasDoComodo(ctx, r.id);
  const quem = (u: string) => (u === ctx.eu ? 'você' : (ctx.membros.find(m => m.user_id === u)?.display_name.split(' ')[0] ?? 'alguém'));
  const ha = (n: number) => (n <= 0 ? 'hoje' : n === 1 ? 'ontem' : `há ${n} dias`);
  if (!ts.length)
    return (
      <Grupo rotulo="Tarefas">
        <Vazio icone={Sparkles} titulo="Nenhuma tarefa aqui" texto="Escolha este cômodo na tarefa, em Mais opções, e ela aparece aqui." />
      </Grupo>
    );
  return (
    <Grupo rotulo="Tarefas">
      {ts.map(t => {
        const u = ultimaDaTarefa(ctx, t);
        return (
          <LinhaItem
            key={t.id}
            titulo={t.title}
            detalhe={[diaFalado(t.due_date, ctx.hoje), u ? `última: ${quem(u.quem)}, ${ha(u.n)}` : 'nunca feita']}
            estado={t.due_date < ctx.hoje ? 'atrasado' : t.due_date === ctx.hoje ? 'hoje' : 'normal'}
            aoConcluir={() => aviso(feita(t), { desfazer: concluir(t) })}
            rotuloConcluir={`Concluir ${t.title}`}
            aoTocar={() => aoAbrir(t)}
          />
        );
      })}
    </Grupo>
  );
}

/* o Acompanhamento: o que foi feito ali (o mês atual no Grátis); quem cuida e o mais esquecido da casa no Plus */
function Acompanhamento({ ctx, r }: { ctx: CtxCasa; r: Comodo }) {
  const { histDesde } = useTravas();
  const F = feitasDoComodo(ctx, r.id, histDesde);
  const nome = (u: string) => (u === ctx.eu ? 'Você' : (ctx.membros.find(m => m.user_id === u)?.display_name.split(' ')[0] ?? 'Alguém'));
  const D = divisaoDoComodo(F.lista, ctx.membros);
  const E = maisEsquecido(ctx);
  const [todos, setTodos] = useState(false);
  const mais = F.lista.length - MAX_FEITO;
  return (
    <>
      <Grupo rotulo="Feito aqui">
        {F.lista.length ? (
          <>
            {(todos ? F.lista : F.lista.slice(0, MAX_FEITO)).map(f => (
              <Linha key={f.id} titulo={f.title} valor={`${nome(f.user_id)}, ${curto(diaLocal(f.completed_at))}`} />
            ))}
            {mais > 0 && !todos ? <Linha titulo={`Ver mais ${mais}`} aoTocar={() => setTodos(true)} /> : null}
          </>
        ) : (
          <Texto tom="suave" className="px-4 py-3">
            {histDesde ? 'Nada feito aqui neste mês.' : 'Nada feito aqui ainda.'}
          </Texto>
        )}
      </Grupo>
      {F.antes ? <LinhaPlus titulo={`Mais ${F.antes} dos meses anteriores`} motivo={FRASE_HISTORICO} /> : null}
      {D.length > 1 || E ? (
      <PreviaPlus titulo="Quem cuida e o cômodo mais esquecido" motivo="Quanto cada um cuida do cômodo e qual cômodo está esquecido são do Homya Plus.">
        {D.length > 1 ? (
          <Grupo rotulo="Quem cuida">
            {D.map((x, i) => (
              <View key={x.m} className="gap-2 px-4 py-3">
                <View className="flex-row justify-between">
                  <Texto>{nome(x.m)}</Texto>
                  <Texto tom="suave">{`${x.n} · ${Math.round(x.p * 100)}%`}</Texto>
                </View>
                <Barra pct={x.p} rotulo={`${nome(x.m)}: ${Math.round(x.p * 100)}%`} cor={i === 0 ? 'grafico-1' : i === 1 ? 'grafico-2' : 'grafico-3'} />
              </View>
            ))}
          </Grupo>
        ) : null}
        {E ? (
          <Grupo rotulo="Na casa">
            <Linha titulo="Mais esquecido" valor={E.r.id === r.id ? `este, ${E.n == null ? 'nunca cuidado' : `há ${E.n} dias`}` : `${E.r.n}, ${E.n == null ? 'nunca cuidado' : `há ${E.n} dias`}`} />
          </Grupo>
        ) : null}
      </PreviaPlus>
      ) : null}
    </>
  );
}

/* Editar: o nome e o Excluir, com Desfazer (quem mexe nos cômodos: o responsável ou quem tem a chave da casa) */
function JanelaEditar({ r, aberta, aoFechar }: { r: Comodo; aberta: boolean; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Editar cômodo" aoFechar={aoFechar}>
      {aberta ? <Editar key={r.id} r={r} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function Editar({ r, aoFechar }: { r: Comodo; aoFechar: () => void }) {
  const { ctx, salvarComodos } = useCasa();
  const router = useRouter();
  const aviso = useAviso();
  const [nome, setNome] = useState(r.n);
  const [icone, setIcone] = useState(chaveDoIcone(r.id, r.n, r.i));
  const [erro, setErro] = useState<string | null>(null);
  if (!ctx) return null;
  const lista = comodosDe(ctx.info);
  const salvar = () => {
    const n = nome.trim().slice(0, 30);
    if (!n) return setErro('Escreva o nome do cômodo, como “Quarto da Ana”.');
    if (lista.some(x => x.id !== r.id && x.n.toLowerCase() === n.toLowerCase())) return setErro('Já existe um cômodo com esse nome.');
    const mudouIcone = icone !== chaveDoIcone(r.id, r.n, r.i);
    if (n !== r.n || mudouIcone) aviso('Cômodo salvo', { desfazer: salvarComodos(lista.map(x => (x.id === r.id ? { ...x, n, ...(mudouIcone ? { i: icone } : {}) } : x))) });
    aoFechar();
  };
  return (
    <>
      <Campo rotulo="Nome" value={nome} onChangeText={v => (setNome(v), setErro(null))} maxLength={30} erro={erro} />
      <EscolhaDoIcone valor={icone} aoEscolher={setIcone} />
      <Botao titulo="Salvar" onPress={salvar} />
      <View className="mt-6">
        <Botao
          titulo="Excluir cômodo"
          tipo="perigo"
          icone={Trash2}
          onPress={() => {
            const desfazer = salvarComodos(lista.filter(x => x.id !== r.id));
            aoFechar();
            /* volta pelo histórico: a Casa fica onde estava, sem a página do cômodo excluído atrás dela */
            router.back();
            aviso(`${r.n} excluído`, { desfazer });
          }}
        />
      </View>
    </>
  );
}

export default porItem(PaginaComodo, 'id');
