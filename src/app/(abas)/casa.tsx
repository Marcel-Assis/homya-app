/* Casa: como está a casa? No conceito aprovado (Gus 21/10): a capa com o prêmio e a meta da semana (quanto falta e a liga), os cômodos
   (quanto cada um está em dia e o que pede ação), a lista de compras e o Dia da faxina, o "Na casa" (votações primeiro, depois o que os
   outros fizeram nos últimos 3 dias), as páginas da Casa (MaisDaCasa) e quem mora, com o convite. Pontos, meta, prêmio e liga só com
   "Pontos e ranking" ligado (gameOn do PWA). */
import { MontarCasa } from '@/components/casa/MontarCasa';
import { PreviaDaSecao } from '@/components/previas/Previas';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { History, ListChecks, ShoppingCart, Sparkles } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { IconeComodo } from '@/components/casa/IconeComodo';
import { JanelaComodo, JanelaFaxina, JanelaMeta, JanelaVoto } from '@/components/casa/Janelas';
import { CapaDaSemana } from '@/components/casa/CapaDaSemana';
import { CartaoDaCasa } from '@/components/casa/CartaoDaCasa';
import { CartaoDaLiga } from '@/components/casa/CartaoDaLiga';
import { EditarLinhasDaCasa, MaisDaCasa } from '@/components/casa/Mais';
import { LinhaEvento } from '@/components/casa/NaCasa';
import { Atalhos, Capa, DicaUmaVez, Divisoria, Grupo, Icone, Linha, SetaQueGira, Texto, useNovoLugar } from '@/components/ui';
import { useDicas } from '@/dados/dicas';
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
  
  proximaFaxina,
  resumoDoComodo,
  type CtxCasa,
  
  type Voto,
} from '@/dados/regras/casa';
import { useSessao } from '@/dados/sessao';
import { diaFalado } from '@/lib/datas';

const TOM_ESTADO = { atrasado: 'atrasado', hoje: 'atencao', ok: 'feito', normal: 'suave' } as const;

export default function Casa() {
  const { casa } = useSessao();
  const { dados, eu, doBanco } = useDados();
  const { ctx, podeCasa, guardarMetaDaSemana } = useCasa();
  const router = useRouter();
  const [meta, setMeta] = useState(false);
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
  const novoCompras = useNovoLugar('dicacompras');
  const { marcar } = useDicas();

  if (!casa || !ctx || !eu) return null;
  const nome = dados.casa.nome || casa.name;
  const eventos = naCasa(ctx, { compras: dados.compras, pagamentos: dados.pagamentos, contas: dados.contas, recados: dados.recados }, jogo);
  /* na Casa: o que pede o seu voto e os 2 últimos; o resto em Casa › Na casa (curadoria de espaço, 01/11) */
  const resumo = [...eventos.filter(e => e.tipo === 'voto' && e.minhaVez), ...eventos.filter(e => !(e.tipo === 'voto' && e.minhaVez)).slice(0, 2)];
  const fax = proximaFaxina(ctx);
  const naLista = dados.compras.filter(i => !i.checked).length;
  const abertas = dados.tarefas.filter(t => t.status === 'open').length;
  const varias = dados.membros.length > 1;
  /* casa nova (nenhuma tarefa e nada feito): a capa leva a Montar a casa, em etapas */
  const nova = !abertas && !ctx.conclusoes.length;
  const comecar = nova && podeCasa && !ehDependente(dados.membros.find(m => m.user_id === eu));

  return (
    <Tela
      titulo="Casa"
      contexto={nome}
      cabecalho={
        <View className="flex-row items-end justify-between">
          <Texto estilo="tituloGrande" accessibilityRole="header">
            Casa
          </Texto>
          {varias ? <Pilha ctx={ctx} /> : null}
        </View>
      }>
      {/* (Gus, 01/11) a casa no alto, como o cartão do perfil: o emoji, o nome e a liga; tocar abre o Editar casa */}
      {/* o placar só depois da primeira tarefa feita na casa (avaliação de iniciantes, 30/10): antes, "0 de 50" não diz nada.
          Com o placar, a casa e o desafio numa capa só (Gus 01/11); sem ele, só o cartão da casa */}
      {jogo && jogoComecou(ctx) ? <CapaDaSemana ctx={ctx} aoTocar={() => setMeta(true)} semLiga topo={<CartaoDaCasa nome={nome} naCapa />} /> : <CartaoDaCasa nome={nome} />}
      {/* (Gus, 01/11) a liga num bloco próprio, logo abaixo da capa */}
      {jogo && jogoComecou(ctx) ? <CartaoDaLiga /> : null}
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

      {/* as listas da casa primeiro: Compras e Tarefas não estão no menu, então ficam no alto da Casa, antes dos cômodos */}
      <DicaUmaVez chave="dicacompras" so="veterano" texto="A lista de compras e as tarefas da casa agora moram aqui, na Casa." />
      <Atalhos
        rotulo="Listas da casa"
        itens={[
          { icone: ShoppingCart, titulo: 'Compras', valor: naLista ? String(naLista) : undefined, aoTocar: () => (novoCompras && marcar('dicacompras'), router.navigate('/compras')) },
          { icone: ListChecks, titulo: 'Tarefas', valor: abertas ? String(abertas) : undefined, aoTocar: () => router.navigate({ pathname: '/tarefas', params: { de: 'casa' } }) },
          { icone: Sparkles, titulo: 'Faxina', valor: fax ? diaFalado(fax.due_date, ctx.hoje) : undefined, aoTocar: () => setFaxina(true) },
        ]}
      />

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

      <PreviaDaSecao secao="casa" acao={comecar ? () => setMontar(true) : varias || !convite ? undefined : convidar} acaoTitulo={comecar ? 'Montar a casa' : undefined} />
      {montar ? <MontarCasa aberta aoFechar={() => setMontar(false)} /> : null}

      <EditarLinhasDaCasa />

      <JanelaMeta aberta={meta} aoFechar={() => setMeta(false)} />
      <JanelaFaxina aberta={faxina} aoFechar={() => setFaxina(false)} />
      <JanelaComodo id={comodo} aoFechar={() => setComodo(null)} />
      <JanelaVoto voto={voto} aoFechar={() => setVoto(null)} />
    </Tela>
  );
}

/* os avatares de quem mora, um por cima do outro (até 4) */
function Pilha({ ctx }: { ctx: CtxCasa }) {
  const ms = ctx.membros.slice(0, 4);
  return (
    <View className="mb-2 flex-row" accessible accessibilityLabel={`${ctx.membros.length} pessoas na casa`}>
      {ms.map((m, i) => (
        <View key={m.user_id} className={i ? '-ml-2.5' : ''}>
          <Avatar nome={m.display_name} tamanho={30} foto={m.photo} emoji={m.avatar} />
        </View>
      ))}
    </View>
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
      <Divisoria titulo="Cômodos" acao={podeCasa && L.length < 20 ? { titulo: 'Adicionar', rotulo: 'Adicionar cômodo', aoTocar: () => aoAbrir('novo') } : undefined} />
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
              className="w-[31%] grow gap-1 rounded-[20px] bg-card px-3 py-3 active:opacity-80">
              <View className="flex-row items-start gap-1.5">
                <IconeComodo id={r.id} nome={r.n} icone={r.i} tamanho={16} cor="destaque" />
                <Texto estilo="detalhe" className="flex-1 font-semi" numberOfLines={2}>
                  {r.n}
                </Texto>
              </View>
              <Texto estilo="titulo" tom={R.estado === 'atrasado' ? 'atrasado' : R.estado === 'hoje' ? 'atencao' : 'normal'}>
                {F ? `${Math.round(F.p * 100)}%` : '–'}
              </Texto>
              <Texto estilo="rotulo" tom={TOM_ESTADO[R.estado]} className="normal-case tracking-normal" numberOfLines={1}>
                {R.estado === 'atrasado' || R.estado === 'hoje' ? R.texto : F ? 'em dia' : 'nada a medir'}
              </Texto>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

