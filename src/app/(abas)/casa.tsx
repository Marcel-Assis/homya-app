/* Casa: como está a casa? No conceito aprovado (Gus 21/10): a capa com o prêmio e a meta da semana (quanto falta e a liga), os cômodos
   (quanto cada um está em dia e o que pede ação), a lista de compras e o Dia da faxina, o "Na casa" (votações primeiro, depois o que os
   outros fizeram nos últimos 3 dias), as páginas da Casa (MaisDaCasa) e quem mora, com o convite. Pontos, meta, prêmio e liga só com
   "Pontos e ranking" ligado (gameOn do PWA). */
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronRight, Copy, ListChecks, Plus, ShoppingCart, Sparkles, UserPlus, Vote } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';

import { Avatar } from '@/components/Avatar';
import { IconeComodo } from '@/components/casa/IconeComodo';
import { JanelaComodo, JanelaFaxina, JanelaMeta, JanelaVoto } from '@/components/casa/Janelas';
import { CapaDaSemana } from '@/components/casa/CapaDaSemana';
import { EditarLinhasDaCasa, MaisDaCasa } from '@/components/casa/Mais';
import { Barra, Botao, CaixaDoIcone, DicaUmaVez, FioDoAlto, Grupo, Icone, Linha, SetaQueGira, Texto, useAviso, useNovoLugar } from '@/components/ui';
import { useDicas } from '@/dados/dicas';
import { Tela } from '@/components/ui/Tela';
import { useCasa } from '@/dados/casa';
import { abrirConvite, useConvite } from '@/dados/convite';
import { useDados } from '@/dados/dados';
import {
  comodosDe,
  ehDependente,
  emDia,
  haQuanto,
  jogoComecou,
  metaParaGuardar,
  naCasa,
  PARADO_DIAS,
  proximaFaxina,
  resumoDoComodo,
  type CtxCasa,
  type Evento,
  type Voto,
} from '@/dados/regras/casa';
import { useSessao } from '@/dados/sessao';
import { brl, diaFalado } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';
import { degradeDe, type Cor } from '@/tema/tokens';

const COR_CARTAO: Cor[] = ['grafico-1', 'grafico-2', 'grafico-3', 'grafico-4'];
const TOM_ESTADO = { atrasado: 'atrasado', hoje: 'atencao', ok: 'feito', normal: 'suave' } as const;

export default function Casa() {
  const { casa } = useSessao();
  const { dados, eu, doBanco } = useDados();
  const { ctx, podeCasa, guardarMetaDaSemana } = useCasa();
  const router = useRouter();
  const aviso = useAviso();
  const [meta, setMeta] = useState(false);
  const [faxina, setFaxina] = useState(false);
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
  const parados = (dados.perfil.parados ?? []).filter(u => u !== eu);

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
  const eventos = naCasa(ctx, { compras: dados.compras, pagamentos: dados.pagamentos, contas: dados.contas, recados: dados.recados }, jogo).slice(0, 6);
  const fax = proximaFaxina(ctx);
  const naLista = dados.compras.filter(i => !i.checked).length;
  const abertas = dados.tarefas.filter(t => t.status === 'open').length;
  const varias = dados.membros.length > 1;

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
      {/* o placar só depois da primeira tarefa feita na casa (avaliação de iniciantes, 30/10): antes, "0 de 50" não diz nada */}
      {jogo && jogoComecou(ctx) ? <CapaDaSemana ctx={ctx} aoTocar={() => setMeta(true)} /> : null}

      {/* as listas da casa primeiro: Compras e Tarefas não estão no menu, então ficam no alto da Casa, antes dos cômodos */}
      <DicaUmaVez chave="dicacompras" so="veterano" texto="A lista de compras e as tarefas da casa agora moram aqui, na Casa." />
      <Grupo
        nota={
          jogo && !jogoComecou(ctx) ? 'Cada tarefa feita dá pontos para a casa. Vencer o desafio da semana libera o prêmio que vocês combinarem.' : undefined
        }>
        <Linha
          icone={ShoppingCart}
          titulo="Lista de compras"
          valor={naLista ? `${naLista} ${naLista === 1 ? 'item' : 'itens'}` : 'vazia'}
          aoTocar={() => (novoCompras && marcar('dicacompras'), router.navigate('/compras'))}
        />
        <Linha icone={ListChecks} titulo="Tarefas" valor={abertas ? String(abertas) : 'nenhuma'} aoTocar={() => router.navigate({ pathname: '/tarefas', params: { de: 'casa' } })} />
        <Linha icone={Sparkles} titulo="Dia da faxina" valor={fax ? diaFalado(fax.due_date, ctx.hoje) : 'Marcar'} aoTocar={() => setFaxina(true)} />
      </Grupo>

      <Comodos vazio={!abertas && !ctx.conclusoes.length} ctx={ctx} podeCasa={podeCasa} aoAbrir={id => (id === 'novo' ? setComodo(id) : router.navigate({ pathname: '/comodo/[id]', params: { id } }))} />

      {eventos.length ? (
        <Grupo rotulo="Na casa">
          {eventos.map(e => (
            <LinhaEvento key={e.id} e={e} ctx={ctx} aoVotar={setVoto} />
          ))}
        </Grupo>
      ) : null}

      <MaisDaCasa />

      <Grupo rotulo="Quem mora" nota={varias ? undefined : 'Convide quem mora com você: as tarefas, a lista e as contas ficam juntas.'}>
        {dados.membros.map(m => (
          <Pressable
            key={m.user_id}
            accessibilityRole="button"
            accessibilityLabel={`${m.user_id === eu ? 'Você' : m.display_name}, ${parados.includes(m.user_id) ? `${PARADO_DIAS} dias sem abrir o app` : ehDependente(m) ? 'dependente' : 'responsável'}`}
            onPress={() => (m.user_id === eu ? router.push('/eu/perfil') : router.push({ pathname: '/casa/morador/[id]', params: { id: m.user_id } }))}
            className="min-h-toque flex-row items-center gap-3 px-4 py-2 active:bg-accent">
            <CaixaDoIcone>
              <Avatar nome={m.display_name} tamanho={32} foto={m.photo} emoji={m.avatar} borda={m.border} />
            </CaixaDoIcone>
            <Texto className="flex-1" numberOfLines={1}>
              {m.user_id === eu ? `${m.display_name} (você)` : m.display_name}
            </Texto>
            {/* quem não abre o app há 2 dias: o aviso no lugar do papel (abre a pessoa, com o Chamar de volta) */}
            <Texto estilo="detalhe" tom={parados.includes(m.user_id) ? 'atencao' : 'suave'}>
              {parados.includes(m.user_id) ? `${PARADO_DIAS} dias sem abrir` : ehDependente(m) ? 'Dependente' : 'Responsável'}
            </Texto>
            <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} />
          </Pressable>
        ))}
        {convite && !ehDependente(dados.membros.find(m => m.user_id === eu)) ? <Linha icone={UserPlus} titulo="Convidar para a casa" aoTocar={convidar} /> : null}
        {convite && !ehDependente(dados.membros.find(m => m.user_id === eu)) ? (
          <Linha
            icone={Copy}
            titulo="Código da casa"
            valor={convite}
            aoTocar={async () => {
              await Clipboard.setStringAsync(convite);
              aviso('Código copiado');
            }}
          />
        ) : null}
      </Grupo>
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

/* os cômodos em três colunas, cada um com a sua cor: o ícone, o nome, quanto está em dia e o que pede ação */
function Comodos({ ctx, podeCasa, aoAbrir, vazio }: { ctx: CtxCasa; podeCasa: boolean; aoAbrir: (id: string) => void; vazio: boolean }) {
  const { cores } = useTema();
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
      <View className="mb-1 flex-row items-center justify-between pl-4">
        <Texto estilo="rotulo" tom="suave" accessibilityRole="header">
          Cômodos
        </Texto>
        {podeCasa && L.length < 20 ? (
          <Pressable
            onPress={() => aoAbrir('novo')}
            accessibilityRole="button"
            accessibilityLabel="Adicionar cômodo"
            hitSlop={6}
            className="min-h-toque flex-row items-center gap-1 px-2">
            <Icone icone={Plus} tamanho={16} cor="muted-foreground" />
            <Texto estilo="detalhe" tom="suave">
              Adicionar
            </Texto>
          </Pressable>
        ) : null}
      </View>
      <View className="flex-row flex-wrap justify-between gap-y-2.5">
        {L.map((r, i) => {
          const cor = COR_CARTAO[i % COR_CARTAO.length],
            F = emDia(ctx, r.id),
            R = resumoDoComodo(ctx, r.id);
          return (
            <Pressable
              key={r.id}
              onPress={() => aoAbrir(r.id)}
              accessibilityRole="button"
              accessibilityLabel={`${r.n}: ${F ? `${Math.round(F.p * 100)}% em dia, ` : ''}${R.texto}`}
              className="min-h-[112px] w-[31.8%] justify-between overflow-hidden rounded-lg border border-border bg-card p-3 active:opacity-80">
              {/* o cartão branco com borda fina e a linha de degradê no alto, na cor do gráfico de cada cômodo (como os hábitos do Eu) */}
              <FioDoAlto de={degradeDe(cores, cor)} />
              <View className="gap-1.5">
                <IconeComodo id={r.id} nome={r.n} icone={r.i} tamanho={18} cor={cor} />
                {/* nome e situação guardam sempre duas linhas: a barra fica na mesma altura em todos os cartões (344 px quebra "Área de serviço") */}
                <Texto estilo="detalhe" className="min-h-[36px] font-semi leading-[18px]" numberOfLines={2}>
                  {r.n}
                </Texto>
              </View>
              <View className="gap-1.5">
                <Barra pct={F?.p ?? 0} rotulo={F ? `${Math.round(F.p * 100)}% em dia` : 'Nada para medir ainda'} cor={cor} />
                <Texto estilo="detalhe" tom={TOM_ESTADO[R.estado]} className="min-h-[34px] text-[13px] leading-[17px]" numberOfLines={2}>
                  {R.texto}
                </Texto>
              </View>
            </Pressable>
          );
        })}
        {/* completa a última linha para as colunas não abrirem */}
        {Array.from({ length: (3 - (L.length % 3)) % 3 }, (_, i) => (
          <View key={'v' + i} className="w-[31.8%]" />
        ))}
      </View>
    </View>
  );
}

/* uma linha do "Na casa": quem, o quê, há quanto tempo e onde; a votação com o botão Votar */
function LinhaEvento({ e, ctx, aoVotar }: { e: Evento; ctx: CtxCasa; aoVotar: (v: Voto) => void }) {
  const m = ctx.membros.find(x => x.user_id === e.quem);
  const onde = e.tipo === 'feita' ? 'Tarefas' : e.tipo === 'compras' ? 'Compras' : e.tipo === 'pagou' ? brl(e.valor) : e.tipo === 'recado' ? 'Mural' : null;
  return (
    <View className="min-h-[60px] flex-row items-center gap-3 px-4 py-2.5">
      {e.tipo === 'voto' ? (
        <CaixaDoIcone>
          <View className="h-8 w-8 items-center justify-center rounded-full bg-secondary">
            <Icone icone={Vote} tamanho={16} />
          </View>
        </CaixaDoIcone>
      ) : (
        <CaixaDoIcone>
          <Avatar nome={m?.display_name ?? 'Alguém'} tamanho={32} foto={m?.photo} emoji={m?.avatar} />
        </CaixaDoIcone>
      )}
      <View className="flex-1">
        <Texto numberOfLines={2}>{e.texto}</Texto>
        <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
          {e.tipo === 'voto' ? (e.minhaVez ? 'Sua vez de votar' : 'Votação aberta') : [haQuanto(e.quando, ctx.agora), onde].filter(Boolean).join(' · ')}
        </Texto>
      </View>
      {e.tipo === 'voto' ? (
        <Botao titulo={e.minhaVez ? 'Votar' : 'Ver'} pequeno tipo={e.minhaVez ? 'principal' : 'contorno'} onPress={() => aoVotar(e.v)} />
      ) : e.tipo === 'feita' && e.pts ? (
        <Texto estilo="detalhe" tom="feito" className="font-semi">
          +{e.pts} pts
        </Texto>
      ) : null}
    </View>
  );
}
