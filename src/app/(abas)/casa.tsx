/* Casa: como está a casa? A capa é o resumo (Gus 02/11): a casa, quanto ela está em dia e a liga do mês; o desafio da semana mora em
   Pontos e prêmios. Depois, os atalhos, os cômodos
   (quanto cada um está em dia e o que pede ação), a lista de compras e o Dia da faxina, o "Na casa" (votações primeiro, depois o que os
   outros fizeram nos últimos 3 dias), as páginas da Casa (MaisDaCasa) e quem mora, com o convite. Pontos, meta, prêmio e liga só com
   "Pontos e ranking" ligado (gameOn do PWA). */
import { AtalhosDaCasa } from '@/components/casa/AtalhosDaCasa';
import { MontarCasa } from '@/components/casa/MontarCasa';
import { PreviaDaSecao, useComoFunciona } from '@/components/previas/Previas';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { History, ListChecks, Plus } from 'lucide-react-native';

import { IconeComodo } from '@/components/casa/IconeComodo';
import { JanelaComodo, JanelaFaxina, JanelaVoto } from '@/components/casa/Janelas';
import { ResumoDaCasa } from '@/components/casa/ResumoDaCasa';
import { EditarLinhasDaCasa, MaisDaCasa } from '@/components/casa/Mais';
import { LinhaEvento } from '@/components/casa/NaCasa';
import { Capa, DicaUmaVez, Divisoria, Grupo, Icone, Linha, SetaQueGira, Texto } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCasa } from '@/dados/casa';
import { abrirConvite, useConvite } from '@/dados/convite';
import { useDados } from '@/dados/dados';
import {
  comodosDe,
  ehDependente,
  emDia,
  
  jogoComecou,
  metaParaGuardar,
  naCasa,
  
  resumoDoComodo,
  type CtxCasa,
  
  type Voto,
} from '@/dados/regras/casa';
import { useSessao } from '@/dados/sessao';

const TOM_ESTADO = { atrasado: 'atrasado', hoje: 'atencao', ok: 'feito', normal: 'suave' } as const;

export default function Casa() {
  const { casa } = useSessao();
  const { dados, eu, doBanco } = useDados();
  const { ctx, podeCasa, guardarMetaDaSemana } = useCasa();
  const router = useRouter();
  const [faxina, setFaxina] = useState(false);
  const [montar, setMontar] = useState(false);
  const { abrir } = useLocalSearchParams<{ abrir?: string }>();
  useEffect(() => {
    if (abrir === 'faxina') setFaxina(true); // da busca do Anotar
    /* do "Me mostre" do Próximo passo, da busca e da Ajuda: a janela de convidar por cima da Casa, que mostra onde o convite mora.
       O pedido sai do endereço, para o próximo toque abrir de novo */
    if (abrir === 'convite') {
      if (!ehDependente(dados.membros.find(m => m.user_id === eu))) abrirConvite();
      router.setParams({ abrir: undefined });
    }
  }, [abrir]); // eslint-disable-line react-hooks/exhaustive-deps
  const [comodo, setComodo] = useState<string | null>(null);
  const [voto, setVoto] = useState<Voto | null>(null);
  const jogo = !(dados.perfil.ocultos || []).includes('game');

  /* a meta desta semana vai para o histórico (house_weeks), como o syncWeekGoal do PWA */
  const guardar = ctx && podeCasa && doBanco ? metaParaGuardar(ctx) : null;
  useEffect(() => {
    if (guardar) guardarMetaDaSemana(guardar.goal);
  }, [guardar?.ws, guardar?.goal]); // eslint-disable-line react-hooks/exhaustive-deps

  const { codigo: convite, mandar: convidar } = useConvite();

  const comoFunciona = useComoFunciona('casa'); // o ? do alto reabre o Como funciona
  if (!casa || !ctx || !eu) return null;
  const nome = dados.casa.nome || casa.name;
  const eventos = naCasa(ctx, { compras: dados.compras, pagamentos: dados.pagamentos, contas: dados.contas, recados: dados.recados }, jogo);
  /* na Casa: o que pede o seu voto e os 2 últimos; o resto em Casa › Na casa (curadoria de espaço, 01/11) */
  const resumo = [...eventos.filter(e => e.tipo === 'voto' && e.minhaVez), ...eventos.filter(e => !(e.tipo === 'voto' && e.minhaVez)).slice(0, 2)];
  const abertas = dados.tarefas.filter(t => t.status === 'open').length;
  const varias = dados.membros.length > 1;
  /* casa nova (nenhuma tarefa e nada feito): a capa leva a Montar a casa, em etapas */
  const nova = !abertas && !ctx.conclusoes.length;
  const comecar = nova && podeCasa && !ehDependente(dados.membros.find(m => m.user_id === eu));

  return (
    <Tela
      titulo="Casa"
      contexto={nome}
      ajuda={comoFunciona.abrir}
      cabecalho={
        <Texto estilo="tituloGrande" accessibilityRole="header">
          Casa
        </Texto>
      }>
      {/* a capa é o resumo da Casa (Gus 02/11), como a do Pessoal: a casa no alto e quanto ela está em dia, com a liga ao lado.
          A liga só depois da primeira tarefa feita na casa (avaliação de iniciantes, 30/10): antes, "0 de 50" não diz nada */}
      <ResumoDaCasa ctx={ctx} nome={nome} comLiga={jogo && jogoComecou(ctx)} />
      {/* as listas da casa primeiro: Compras e Tarefas não estão no menu, então ficam no alto da Casa, logo abaixo do
          primeiro cartão (Gus 02/11), antes da liga e dos cômodos */}
      <DicaUmaVez chave="dicacompras" so="veterano" texto="A lista de compras e as tarefas da casa agora moram aqui, na Casa." />
      {/* os atalhos que a pessoa escolhe (Gus 01/11), Compras, Tarefas e Faxina por padrão; "Editar" no fim da fileira */}
      <AtalhosDaCasa ctx={ctx} aoFaxina={() => setFaxina(true)} />
      {comecar ? (
        <Capa rotulo="Comece por aqui" className="mb-6">
          <Texto estilo="chamada" className="text-capa-texto">
            Monte a casa em poucos passos
          </Texto>
          <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
            Cômodos, as tarefas de cada um e quem faz. No fim, tudo já aparece em Tarefas e no Hoje.
          </Texto>
          <View className="mt-4 flex-row">
            <Pressable
              accessibilityRole="button"
              onPress={() => setMontar(true)}
              className="min-h-toque flex-row items-center gap-2 rounded-full bg-primary px-5 active:opacity-80">
              <Icone icone={ListChecks} tamanho={18} cor="primary-foreground" />
              <Texto estilo="botao" className="text-primary-foreground">
                Montar a casa
              </Texto>
            </Pressable>
          </View>
        </Capa>
      ) : null}


      <Comodos vazio={nova} ctx={ctx} podeCasa={podeCasa} aoAbrir={id => (id === 'novo' ? setComodo(id) : router.navigate({ pathname: '/comodo/[id]', params: { id } }))} />

      {eventos.length ? (
        <Grupo rotulo="Na casa">
          {resumo.map(e => (
            <LinhaEvento key={e.id} e={e} ctx={ctx} aoVotar={setVoto} />
          ))}
          {/* "Ver tudo" numa linha no fim do bloco: à direita do título, o + flutuante cobria */}
          {eventos.length > resumo.length ? (
            <Linha icone={History} titulo="Ver tudo" valor={`${eventos.length}`} rotuloAcessivel={`Ver tudo o que aconteceu na casa (${eventos.length})`} aoTocar={() => router.push('/casa/atividade')} />
          ) : null}
        </Grupo>
      ) : null}

      <MaisDaCasa moradores={{ valor: varias ? `${dados.membros.length} pessoas` : 'Convidar', aoTocar: () => router.push('/casa/moradores') }} />

      <PreviaDaSecao secao="casa" controle={comoFunciona} acao={comecar ? () => setMontar(true) : varias || !convite ? undefined : convidar} acaoTitulo={comecar ? 'Montar a casa' : undefined} />
      {montar ? <MontarCasa aberta aoFechar={() => setMontar(false)} /> : null}

      <EditarLinhasDaCasa />

      <JanelaFaxina aberta={faxina} aoFechar={() => setFaxina(false)} />
      <JanelaComodo id={comodo} aoFechar={() => setComodo(null)} />
      <JanelaVoto voto={voto} aoFechar={() => setVoto(null)} />
    </Tela>
  );
}

/* os cômodos no cartão de número (dois por fileira, como os hábitos do Eu), cada um com a sua cor: o ícone, o nome, quanto está em dia e o que pede ação */
function Comodos({ ctx, podeCasa, aoAbrir, vazio }: { ctx: CtxCasa; podeCasa: boolean; aoAbrir: (id: string) => void; vazio: boolean }) {
  const [aberto, setAberto] = useState(false);
  const L = comodosDe(ctx.info);
  /* casa sem nenhuma tarefa: seis cartões "Sem tarefas" não dizem nada; uma linha que abre os cartões, e a frase do que eles mostram */
  if (vazio && !aberto)
    return (
      <Grupo rotulo="Cômodos" nota="Ao criar uma tarefa, escolha o cômodo: o cartão dele mostra o que está em dia.">
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: false }}
          accessibilityLabel={`Ver os ${L.length} cômodos`}
          onPress={() => setAberto(true)}
          className="min-h-toque flex-row items-center gap-3 px-4 py-3 active:bg-accent">
          <Texto className="flex-1" numberOfLines={1}>
            {L.length > 2 ? `${L.slice(0, 2).map(r => r.n).join(', ')} e mais ${L.length - 2}` : L.map(r => r.n).join(' e ')}
          </Texto>
          <SetaQueGira aberta={false} />
        </Pressable>
      </Grupo>
    );
  return (
    <View className="mb-6">
      {/* o Adicionar saiu do título (Gus 02/11: tirava o nome do meio); virou o último cartão da grade */}
      <Divisoria titulo="Cômodos" />
      {/* curadoria de espaço (Gus 01/11, "a Casa ainda rola muito"): três por fileira, só o ícone, o nome e quanto está em dia
         (na cor do estado); o que pede ação abre no cômodo */}
      <View className="flex-row flex-wrap gap-3">
        {L.map(r => {
          const F = emDia(ctx, r.id),
            R = resumoDoComodo(ctx, r.id);
          return (
            <Pressable
              key={r.id}
              accessibilityRole="button"
              accessibilityLabel={`${r.n}: ${F ? `${Math.round(F.p * 100)}% em dia, ` : ''}${R.texto}`}
              onPress={() => aoAbrir(r.id)}
              className="w-[31%] grow justify-between gap-2 rounded-[20px] bg-card px-3 py-3 active:opacity-80">
              <View className="flex-row items-start gap-1.5">
                <IconeComodo id={r.id} nome={r.n} icone={r.i} tamanho={16} cor="destaque" />
                <Texto estilo="detalhe" className="flex-1 font-semi" numberOfLines={2}>
                  {r.n}
                </Texto>
              </View>
              {/* o número e o estado no pé do cartão: o nome em duas linhas (Área de serviço) não desalinha a fileira (Gus 01/11) */}
              <View className="gap-1">
                <Texto estilo="titulo" tom={R.estado === 'atrasado' ? 'atrasado' : R.estado === 'hoje' ? 'atencao' : 'normal'}>
                  {F ? `${Math.round(F.p * 100)}%` : '–'}
                </Texto>
                <Texto estilo="rotulo" tom={TOM_ESTADO[R.estado]} className="normal-case tracking-normal" numberOfLines={1}>
                  {R.estado === 'atrasado' || R.estado === 'hoje' ? R.texto : F ? 'em dia' : 'nada a medir'}
                </Texto>
              </View>
            </Pressable>
          );
        })}
        {podeCasa && L.length < 20 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Adicionar cômodo"
            onPress={() => aoAbrir('novo')}
            className="min-h-toque w-[31%] grow flex-row items-center justify-center gap-2 rounded-[20px] border border-dashed border-input px-3 py-3 active:opacity-80">
            <Icone icone={Plus} tamanho={16} cor="destaque" />
            <Texto estilo="detalhe" tom="destaque" className="font-media">
              Adicionar cômodo
            </Texto>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

