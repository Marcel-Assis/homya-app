/* Os dados da casa aberta: tarefas, conclusões, contas, compromissos, quem mora, a lista de compras e as últimas idas ao mercado.
   Como no PWA (PARTS em js/core.js): abre com a cópia do aparelho (funciona sem internet), relê do banco ao abrir, ao voltar
   para o app, quando outra pessoa muda algo (tempo real) e quando a fila termina de enviar, e cada vez só as partes que mudaram
   (src/dados/partes.ts, regras em regras/leitura.ts). Enquanto há mudança na fila, a leitura do banco não passa por cima do que
   a pessoa acabou de fazer. Toda gravação vai pela fila: a tela muda na hora. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { ler, gravar } from '@/lib/guardado';
import { diaLocal, hojeStr } from '@/lib/datas';
import { levarTempo, minutosParaAviso } from './cronometro';
import { anotarMinutos, chamarFuncao, gravarLinha, novoId, ouvirFila, tirarDaFila, tirarTocadas } from './fila';
import { useCotacao } from './cotacao';
import { tarefaFeita } from './avaliar';
import { ehRpc } from './fila-regras';
import { enviarAbertura, marcar } from './abertura';
import { depoisDaTarefa, depoisDoPagou } from './pedirAvisos';
import { lerContadores, lerPartes, LISTA_DA_TABELA } from './partes';
import { ehEco, partesDe, partesQueMudaram, TABELA_PARTES, TODAS_AS_PARTES } from './regras/leitura';
import type { Parte } from './regras/anotar';
import type { Compra, DiaMercado, Frequente, ItemCompra, ItemLista, Ordens, ListaPronta, OutroItem, PrecoVisto, Verba } from './regras/compras';
import { carroDe, type Abastecimento, type Carro, type ItemCarro } from './regras/carro';
import { centavos, tipoDoGasto, type Acerto, type Aporte, type BolsoCfg, type Cotacao, type Extra, type Gasto, type ParteConta, type Renda } from './regras/dinheiro';
import type { Lancamento, Objetivo } from './regras/guardar';
import { tipoDaConta, type PlanoDinheiro } from './regras/plano';
import { pontosDeCada, pontosEsperam, textoDeFeita } from './regras/acesso';
import { maeQueFecha, type ComoConcluir, type Conclusao, type Dados, type ItemHoje, type Pagamento, type Tarefa } from './regras/hoje';
import { semOQueSaiu, type Entrada, type Habito } from './regras/habitos/base';
import { marcaDoTreinoDeHoje, marcasDaTarefa } from './regras/habitos/tarefas';
import type { NotaSemana } from './regras/habitos/mes';
import { useSessao } from './sessao';
import { chaveDados, chaveRevs, chavesAntigas } from './copiaLocal';
import { supabase, type Tabela } from './supabase';
import type { Presente, Stats } from './regras/perfil';
import { ehDependente, INFO_VAZIA, type InfoCasa, type Recado, type Voto } from './regras/casa';
import type { Estoque, Missao } from './regras/pontos';
import type { Dupla } from './regras/habitos/dupla';
import type { Nota } from './regras/notas';
import type { Filme, ParteDoFilme } from './regras/filmes';
import type { Prato, Receita } from './regras/cardapio';
import type { GastoPet, Pet } from './regras/pets';
import { fmtMin, type ModeloTarefa } from './regras/tarefas';
import type { Tela } from './regras/telas';
import { soDaCasa } from './regras/soCasa';
import type { NivoItem, OndeVer } from './regras/hojeJunto';

/* compras: a lista inteira (o que falta e o que já está no carrinho); idas: as últimas compras finalizadas, com os itens delas */
export type TudoDaCasa = Dados & {
  compras: ItemLista[];
  frequentes: Frequente[];
  modelosTarefa: ModeloTarefa[];
  idas: Compra[];
  itensIdas: ItemCompra[];
  /* a verba, o Dia do mercado (dia, hora, repetir) e a ordem das seções de cada mercado (aisle_orders) */
  mercado: Verba & DiaMercado & { loja: string | null; ordens: Ordens };
  secoes: Record<string, string>;
  /* outras listas (Farmácia, Livros…), fora do mercado */
  outros: OutroItem[];
  /* as listas que existem mesmo sem item (Farmácia, Pessoal e as criadas vazias, v209) */
  listasProntas: ListaPronta[];
  /* código de barras → nome, o que a casa já leu */
  eans: Record<string, string>;
  /* o preço visto num mercado sem ter comprado ali (store_prices, v168) */
  precosVistos: PrecoVisto[];
  /* Finanças: gastos do dia a dia, a renda de cada um, as entradas extras e quanto quem tem renda "só eu" põe na casa */
  gastos: Gasto[];
  rendas: Renda[];
  extras: Extra[];
  /* os bolsos que a pessoa criou, com a renda e o plano de cada um (pockets, v174) */
  bolsos: BolsoCfg[];
  /* o plano pessoal das dívidas e (lote 2) o check-up, só da própria pessoa (money_coach, v217) */
  coach: Record<string, unknown> | null;
  aportes: Aporte[];
  /* as partes pagas das contas divididas, os acertos entre moradores, o carro (abastecimentos e gastos que se repetem) */
  partes: ParteConta[];
  acertos: Acerto[];
  carros: Carro[];
  abastecimentos: Abastecimento[];
  itensCarro: ItemCarro[];
  /* a cotação que a casa guardou (households.fx) e o plano do dinheiro (money_plan: a divisão, a parte de cada tipo, os limites
     e mk, o mercado no acerto; src/dados/regras/plano.ts) */
  cotacaoCasa: { USD?: number; EUR?: number; at?: string } | null;
  planoDinheiro: PlanoDinheiro | null;
  /* Guardar e quitar: os objetivos de juntar dinheiro e de quitar dívida, os lançamentos deles e todos os pagamentos das contas
     ligadas (os de antes dos 4 meses que Finanças lê também contam no que já foi guardado) */
  objetivos: Objetivo[];
  lancamentos: Lancamento[];
  pagamentosGuardar: Pagamento[];
  /* Hábitos (a aba Eu): os hábitos e os registros de todos os prontos, e a nota de cada semana (week_checks, só a sua) */
  habitos: Habito[];
  entradas: Entrada[];
  notasSemana: NotaSemana[];
  /* o texto da semana com a IA (public.semanas_ia, v203): texto null = a IA não conseguiu escrever naquela semana */
  semanasIA: { semana: string; texto: unknown }[];
  /* o Hoje junto com o Nivo (v241, DEC-M-241): os passos e hábitos de hoje que o Nivo mandou e onde a pessoa vê tudo. Só da pessoa
     (sem household_id): o filtro soDaCasa tira da vista, e só o bloco "Do Nivo" do Hoje e os Ajustes leem de dadosInteiros */
  nivoHoje: NivoItem[];
  nivoLigacao: { onde: OndeVer } | null;
  /* o perfil: os números da casa (house_stats), a surpresa (gift_state), os planos (user_plans), as chaves do admin
     (app_config.flags) e as escolhas da pessoa (get_prefs: o que ela esconde, o nome no ranking). Sem resposta, fica o anterior */
  perfil: Perfil;
  /* a Casa: households (meta, prêmio, cômodos, regras, liga), a meta guardada de cada semana (house_weeks), as votações abertas
     (house_votes) e os recados do mural dos últimos 30 dias (house_posts) */
  casa: InfoCasa;
  metasSemana: Record<string, number>;
  votos: Voto[];
  recados: Recado[];
  /* Pontos e prêmios e Quem fez o quê: as missões em dupla desta semana e da passada (duo_missions), os pagamentos dos últimos
     12 meses com a data em que foram marcados (a Harmonia: contas da casa pagas em dia) e o que tem em casa (shopping_templates.stock) */
  missoes: Missao[];
  /* os hábitos feitos junto com alguém da casa (habit_duos, v224): só as duplas em que a pessoa está */
  duplas: Dupla[];
  pagamentosHarmonia: (Pagamento & { created_at: string | null })[];
  estoque: Estoque[];
  /* Anotações (notes: as "Só eu" de outra pessoa o banco não entrega) e os Filmes da casa (movies e a parte de cada um, movie_people) */
  notas: Nota[];
  filmes: Filme[];
  pessoasFilmes: ParteDoFilme[];
  /* o cardápio da semana (v228): as receitas (as "Só eu" de outra pessoa o banco não entrega) e os pratos de cada dia */
  receitas: Receita[];
  pratos: Prato[];
  /* os pets da casa (v229) e os gastos de cada um no último ano (expenses com pet_id) */
  pets: Pet[];
  gastosPets: GastoPet[];
};
/* source 'presente' = o presente de 14 dias; teste = presente ou período grátis da loja; casa = false é o Plus Só Eu (v202) */
export type Plano = { user_id: string; tier: string; until: string | null; lifetime: boolean | null; source?: string | null; teste?: boolean | null; casa?: boolean | null };
export type Perfil = {
  stats: Stats | null;
  presente: Presente | null;
  planos: Plano[] | null;
  flags: Record<string, unknown> | null;
  ocultos: string[] | null;
  nomeRanking: string | null;
  /* a pausa por uns dias ([de, até], get_prefs.away): segura a sequência */
  pausas?: [string, string][] | null;
  /* os passos do Guia que a pessoa já fez (get_prefs.guide_done: valem para o Próximo passo) e o que ela liga em cada tela
     (Editar Hoje: user_state.orders.telas, lido por get_orders, o mesmo do PWA) */
  guias?: string[] | null;
  telas?: Record<string, Tela> | null;
  /* quem da casa não abre o app há 2 dias (house_parados, v153): só a lista, sem a data; volta a contar quando a pessoa abre */
  parados?: string[] | null;
  /* os dias fechados dos últimos 62 dias ([dia, feitas, para amanhã], get_prefs.closed, v225): o Fechar o dia e a Sua evolução */
  fechados?: [string, number, number][] | null;
  /* o que a casa faz (get_prefs.house_feed, v225): 'meu' (padrão), 'tudo' ou 'nada'; vale para a linha do Hoje e para os avisos */
  casaFaz?: 'meu' | 'tudo' | 'nada' | null;
};
export type { Tela };
const PERFIL_VAZIO: Perfil = { stats: null, presente: null, planos: null, flags: null, ocultos: null, nomeRanking: null };
const VAZIO: TudoDaCasa = {
  tarefas: [],
  conclusoes: [],
  contas: [],
  pagamentos: [],
  compromissos: [],
  membros: [],
  compras: [],
  frequentes: [],
  modelosTarefa: [],
  idas: [],
  itensIdas: [],
  mercado: { valor: null, periodo: null, loja: null, dia: null, hora: null, repete: null, val: null, ordens: null },
  secoes: {},
  outros: [],
  listasProntas: [],
  eans: {},
  precosVistos: [],
  gastos: [],
  rendas: [],
  bolsos: [],
  coach: null,
  extras: [],
  aportes: [],
  partes: [],
  acertos: [],
  carros: [],
  abastecimentos: [],
  itensCarro: [],
  cotacaoCasa: null,
  planoDinheiro: null,
  objetivos: [],
  lancamentos: [],
  pagamentosGuardar: [],
  habitos: [],
  entradas: [],
  notasSemana: [],
  semanasIA: [],
  nivoHoje: [],
  nivoLigacao: null,
  perfil: PERFIL_VAZIO,
  casa: INFO_VAZIA,
  metasSemana: {},
  votos: [],
  recados: [],
  missoes: [],
  duplas: [],
  pagamentosHarmonia: [],
  estoque: [],
  notas: [],
  filmes: [],
  pessoasFilmes: [],
  receitas: [],
  pratos: [],
  pets: [],
  gastosPets: [],
};

type Ctx = {
  dados: TudoDaCasa;
  /* tudo, com o que é só da pessoa ("Seu lado pessoal", que vai para o Nivo): só para ler (DEC-M-228) */
  dadosInteiros: TudoDaCasa;
  /* ainda sem nada (nem cópia nem banco) */
  carregando: boolean;
  doBanco: boolean;
  eu: string | null;
  concluir: (t: Tarefa, o?: ComoConcluir) => () => void;
  /* o aviso de feita da tarefa ("Feita: X", ou que os pontos esperam o ok de um responsável) */
  feita: (t: Tarefa, titulo?: string) => string;
  /* desfazer a conclusão de uma feita hoje (o círculo das feitas): volta a ficar aberta, sem os pontos */
  desconcluir: (c: Conclusao) => void;
  pagar: (i: Extract<ItemHoje, { tipo: 'conta' }>) => () => void;
  anotar: (ps: Parte[], o?: { privado?: boolean }) => { n: number; desfazer: () => void };
  /* relê do banco: as partes dadas (regras/leitura.ts), ou tudo */
  recarregar: (partes?: readonly string[]) => void;
  /* para as gravações das áreas (src/dados/compras.ts): muda a cópia na hora e guarda no aparelho */
  mudar: (f: (d: TudoDaCasa) => TudoDaCasa) => void;
  casaId: string | null;
  /* dólar e euro em real (src/dados/cotacao.ts) */
  cotacao: Cotacao | null;
};
const C = createContext<Ctx | null>(null);
/* os contadores da última leitura (house_revs), guardados com a cópia */
type Base = { casa: string; revs: Record<string, number>; tudoEm: number };
/* as tabelas da casa que avisam no tempo real (households vem à parte, pelo id) */
/* semanas_ia é por pessoa (sem household_id): relida ao abrir Sua semana e na volta ao app (SEM_CONTADOR), sem tempo real */
/* nivo_hoje e nivo_ligacao (v241) também são por pessoa: relidas na volta ao app e ao abrir o Hoje */
const TABELAS_AO_VIVO = Object.keys(TABELA_PARTES).filter(t => !['households', 'perfil', 'semanas_ia', 'nivo_hoje', 'nivo_ligacao'].includes(t));

export function DadosProvider({ children }: { children: ReactNode }) {
  const { casa, sessao } = useSessao();
  const eu = sessao?.user.id ?? null;
  const casaId = casa?.id ?? null;
  const [dados, setDados] = useState<TudoDaCasa>(VAZIO);
  const [carregando, setCarregando] = useState(true);
  /* já leu do banco nesta abertura (o que se grava a partir do que a casa tem, como a meta da semana, espera por isso) */
  const [doBanco, setDoBanco] = useState(false);
  const pendentes = useRef(0);
  const atual = useRef<TudoDaCasa>(VAZIO);

  const mudar = useCallback(
    (f: (d: TudoDaCasa) => TudoDaCasa) => {
      const novo = f(atual.current);
      atual.current = novo;
      setDados(novo);
      if (casaId && eu) gravar(chaveDados(eu, casaId), novo);
    },
    [casaId, eu],
  );

  /* ler só o que mudou (como o loadAll do PWA): as partes pedidas esperam juntas enquanto há mudança na fila (a leitura não passa
     por cima do que a pessoa acabou de fazer) e saem quando ela esvazia. Sem partes: tudo. contadores: os do banco no começo
     desta leitura (house_revs), guardados com a cópia para a próxima volta comparar. */
  const sujas = useRef(new Set<string>());
  const casaAberta = useRef(casaId);
  casaAberta.current = casaId;
  const euAberto = useRef(eu);
  euAberto.current = eu;
  const seq = useRef(0);
  const lidaEm = useRef<Record<string, number>>({});
  const base = useRef<Base | null>(null);
  const recarregar = useCallback(
    async (partes?: readonly string[], revs?: Record<string, number> | null) => {
      (partes ?? TODAS_AS_PARTES).forEach(p => sujas.current.add(p));
      if (!casaId || pendentes.current || !sujas.current.size) return; // a fila chama de novo quando esvaziar
      const nomes = [...sujas.current];
      sujas.current.clear();
      const tudo = TODAS_AS_PARTES.every(p => nomes.includes(p));
      const meu = ++seq.current;
      const r = await lerPartes(casaId, nomes);
      if (casaAberta.current !== casaId) return; // trocou de casa no meio: esta leitura é da outra
      if (euAberto.current !== eu) return; // trocou de conta no meio: esta leitura é de quem saiu (R1)
      if (pendentes.current) {
        nomes.forEach(p => sujas.current.add(p)); // chegou mudança no meio: relê quando a fila esvaziar
        return;
      }
      /* uma leitura mais nova da mesma parte já chegou: fica a nova */
      const d: Partial<TudoDaCasa> = {};
      const feitas = Object.keys(r.porParte);
      for (const p of feitas)
        if ((lidaEm.current[p] ?? 0) <= meu) {
          lidaEm.current[p] = meu;
          Object.assign(d, r.porParte[p]);
        }
      const perfilNovo = r.perfil && (lidaEm.current.perfil ?? 0) <= meu ? r.perfil : null;
      if (perfilNovo) lidaEm.current.perfil = meu;
      if (Object.keys(d).length || perfilNovo) mudar(a => ({ ...a, ...d, perfil: perfilNovo ? { ...PERFIL_VAZIO, ...a.perfil, ...perfilNovo } : a.perfil }));
      if (!r.ok) {
        nomes.filter(p => p !== 'perfil' && !feitas.includes(p)).forEach(p => sujas.current.add(p)); // sem internet: tenta na próxima
        return;
      }
      setCarregando(false);
      setDoBanco(true);
      enviarAbertura();
      if (revs && (tudo || base.current?.casa === casaId)) {
        base.current = { casa: casaId, revs, tudoEm: tudo ? Date.now() : (base.current?.tudoEm ?? 0) };
        if (eu) gravar(chaveRevs(eu, casaId), base.current);
      }
    },
    [casaId, eu, mudar],
  );

  /* abertura e volta ao app (C19 do PWA): os contadores dizem quais tabelas mudaram desde a última leitura, e só essas partes
     são relidas. Sem base (primeira vez, outra casa, banco sem contadores) ou com a última leitura inteira há mais de 12 h: tudo. */
  const atualizar = useCallback(async () => {
    if (!casaId) return;
    marcar('revs');
    const revs = await lerContadores();
    const b = base.current?.casa === casaId ? base.current : null;
    const ps = b && Date.now() - b.tudoEm < 12 * 3600e3 ? partesQueMudaram(revs, b.revs) : null;
    if (!ps) return recarregar(undefined, revs);
    if (ps.length) return recarregar(ps, revs);
    /* nada mudou no banco desde a cópia: a cópia já é o que o banco tem (as marcas do widget e as dicas esperam por isso) */
    if (revs) setDoBanco(true);
  }, [casaId, recarregar]);

  /* ao abrir a casa: a cópia do aparelho na hora, depois o banco (só o que mudou desde a cópia) */
  useEffect(() => {
    if (!casaId || !eu) return;
    let vivo = true;
    /* outra pessoa ou outra casa: nada do que estava na tela fica (R1) */
    atual.current = VAZIO;
    base.current = null;
    setDados(VAZIO);
    chavesAntigas(casaId).forEach(k => gravar(k, null));
    setCarregando(true);
    setDoBanco(false);
    Promise.all([ler<TudoDaCasa | null>(chaveDados(eu, casaId), null), ler<Base | null>(chaveRevs(eu, casaId), null)]).then(([c, b]) => {
      if (!vivo) return;
      marcar('copia');
      atual.current = c ? semOQueSaiu({ ...VAZIO, ...c }) : VAZIO; // a cópia de uma versão anterior pode não ter as partes novas (nem pode trazer o humor, DEC-M-200)
      base.current = c && b?.casa === casaId ? b : null;
      setDados(atual.current);
      if (c) setCarregando(false);
      atualizar();
    });
    return () => {
      vivo = false;
    };
  }, [casaId, eu, atualizar]);

  /* a fila esvaziou: relê só as tabelas que ela mudou, para pegar o que o banco calculou (a próxima da tarefa que repete, os pontos) */
  useEffect(
    () =>
      ouvirFila(e => {
        const antes = pendentes.current;
        pendentes.current = e.pendentes;
        if (antes && !e.pendentes) recarregar(partesDe(tirarTocadas()));
      }),
    [recarregar],
  );

  /* outra pessoa da casa mudou algo: relê só a parte daquela tabela. O eco da própria gravação (a linha chega igual ao que
     já está na tela) não relê nada. Em segundo plano o tempo real desliga depois de 30 s (economia de conexão e de leituras);
     ao voltar, os contadores dizem o que mudou. Saiu só por um instante e o tempo real seguiu ligado: não relê nada. */
  useEffect(() => {
    if (!casaId) return;
    let canal: ReturnType<typeof supabase.channel> | null = null;
    let aoVivo = false;
    let saiuEm = 0;
    let desliga: ReturnType<typeof setTimeout> | null = null;
    let espera: ReturnType<typeof setTimeout> | null = null;
    const juntas = new Set<string>();
    const logo = (tabela: string, ev: unknown) => {
      const lista = LISTA_DA_TABELA[tabela]?.(atual.current) ?? null;
      if (ehEco(lista, ev as Parameters<typeof ehEco>[1])) return;
      partesDe([tabela]).forEach(p => juntas.add(p));
      if (espera) clearTimeout(espera);
      espera = setTimeout(() => {
        const ps = [...juntas];
        juntas.clear();
        recarregar(ps);
      }, 800);
    };
    const ligar = () => {
      if (canal) return;
      let caiu = false;
      const c = supabase.channel(`casa-${casaId}`);
      for (const t of TABELAS_AO_VIVO)
        c.on('postgres_changes', { event: '*', schema: 'public', table: t, filter: `household_id=eq.${casaId}` }, ev => logo(t, ev));
      c.on('postgres_changes', { event: '*', schema: 'public', table: 'households', filter: `id=eq.${casaId}` }, ev => logo('households', ev));
      c.subscribe(st => {
        const antes = aoVivo;
        aoVivo = st === 'SUBSCRIBED';
        if (antes && !aoVivo) caiu = true;
        if (aoVivo && caiu) {
          caiu = false;
          atualizar(); // caiu e voltou (ficou sem sinal): avisos perdidos no meio
        }
      });
      canal = c;
    };
    const desligar = () => {
      if (canal) supabase.removeChannel(canal);
      canal = null;
      aoVivo = false;
    };
    ligar();
    const s = AppState.addEventListener('change', st => {
      if (st === 'active') {
        if (desliga) clearTimeout(desliga);
        desliga = null;
        const rapido = saiuEm && aoVivo && Date.now() - saiuEm < 30e3;
        saiuEm = 0;
        ligar();
        if (!rapido) atualizar();
      } else if (!saiuEm) {
        saiuEm = Date.now();
        if (desliga) clearTimeout(desliga);
        desliga = setTimeout(desligar, 30e3);
      }
    });
    return () => {
      s.remove();
      if (espera) clearTimeout(espera);
      if (desliga) clearTimeout(desliga);
      desligar();
    };
  }, [casaId, recarregar, atualizar]);

  /* concluir: some da lista na hora; a função do banco dá os pontos e cria a próxima, se repete (complete_task, como no PWA) */
  const concluir = useCallback(
    (t: Tarefa, como: ComoConcluir = {}) => {
      if (!eu || !casaId) return () => {};
      /* o cronômetro da tarefa vai junto, por onde quer que ela seja concluída (DEC-M-259) */
      const tempo = levarTempo(t.id);
      const o: ComoConcluir = { ...como, minutos: como.minutos ?? tempo.min ?? undefined };
      depoisDaTarefa(t.title); // a 1ª tarefa feita pede os avisos (retenção, print A)
      const agora = new Date().toISOString();
      const por = o.por?.length ? o.por : [eu];
      const outro = por.length > 1 || por[0] !== eu || (!!o.dia && o.dia !== hojeStr());
      const quando = o.dia && o.dia !== hojeStr() ? `${o.dia}T12:00:00` : agora;
      /* os pontos e o prazo, como o banco grava (complete_task): a capa da Casa soma na hora; feita a dois, cada um leva a sua parte */
      const pts = pontosDeCada(t.due_date, o.dia ?? hojeStr(), por.length);
      const cs: Conclusao[] = por.map((u, i) => {
        /* dependente sem "Ganhar pontos sem o ok": nasce com 0 pts e os pontos em held, até um responsável aprovar; vale quem fez, não quem marcou */
        const espera = pontosEsperam(atual.current.membros.find(m => m.user_id === u), t);
        return {
          id: i === 0 && o.cid ? o.cid : novoId(),
          task_id: t.id,
          title: t.title,
          user_id: u,
          completed_at: quando,
          points: espera ? 0 : pts,
          ...(espera && pts > 0 ? { held: pts } : {}),
          on_time: t.due_date >= (o.dia ?? hojeStr()),
          private: !!t.private,
          ...(i === 0 && o.minutos ? { minutes: o.minutos } : {}),
        };
      });
      /* a última de dentro aberta encerra a mãe junto, sem pontos (blockCloseIfLast do PWA) */
      const mae = maeQueFecha(t, atual.current.tarefas, o.junto);
      const fim = { status: 'done', completed_by: por[0], completed_at: agora };
      mudar(d => ({
        ...d,
        tarefas: d.tarefas.map(x => (x.id === t.id ? { ...x, status: 'done', completed_by: por[0], completed_at: quando } : mae && x.id === mae.id ? { ...x, ...fim } : x)),
        conclusoes: [...cs, ...d.conclusoes],
      }));
      if (mae) gravarLinha('tasks', { id: mae.id }, { patch: fim }, casaId);
      chamarFuncao('complete_task', { p_task_id: t.id, p_today: hojeStr(), p_done_at: agora, ...(outro ? { p_by: por, p_day: o.dia ?? hojeStr() } : {}) }, casaId, { cid: cs[0].id });
      if (o.minutos) anotarMinutos(cs[0].id, o.minutos, casaId);
      /* um momento bom para pedir a avaliação nas lojas (regras/avaliar.ts): só a tarefa que a pessoa fez hoje, e só se não desfez */
      if (por.includes(eu) && (o.dia ?? hojeStr()) === hojeStr())
        tarefaFeita({ dependente: ehDependente(atual.current.membros.find(m => m.user_id === eu)), aindaVale: () => atual.current.tarefas.find(x => x.id === t.id)?.status === 'done' });
      /* a tarefa que um hábito pôs em Tarefas marca o hábito (kitTaskDone do PWA): o dia do treino, a luta, os minutos da matéria */
      const hoje = hojeStr();
      const marcas: Entrada[] =
        por.includes(eu) && (o.dia ?? hoje) === hoje
          ? marcasDaTarefa(t.title, { ...atual.current, eu, hoje }, o.minutos).map(m => ({ id: novoId(), goal_id: m.goal_id, user_id: eu, amount: m.amount, note: m.note, on_day: hoje, created_at: agora }))
          : [];
      if (marcas.length) {
        mudar(d => ({ ...d, entradas: [...d.entradas, ...marcas] }));
        marcas.forEach(({ id, ...row }) => gravarLinha('goal_entries', { id }, { ins: { ...row, household_id: casaId } }, casaId));
      }
      return () => {
        tempo.devolver();
        const ids = new Set(cs.map(c => c.id));
        if (marcas.length) {
          const fora = new Set(marcas.map(m => m.id));
          mudar(d => ({ ...d, entradas: d.entradas.filter(x => !fora.has(x.id)) }));
          marcas.forEach(m => gravarLinha('goal_entries', { id: m.id }, { del: true }, casaId));
        }
        mudar(d => ({ ...d, tarefas: d.tarefas.map(x => (x.id === t.id ? t : mae && x.id === mae.id ? mae : x)), conclusoes: d.conclusoes.filter(x => !ids.has(x.id)) }));
        if (mae) gravarLinha('tasks', { id: mae.id }, { patch: { status: 'open', completed_by: null, completed_at: null } }, casaId);
        const saiu = !tirarDaFila(op => ehRpc(op) && op.rpc === 'complete_task' && op.args.p_task_id === t.id);
        if (saiu) chamarFuncao('undo_complete', { p_task_id: t.id }, casaId);
      };
    },
    [eu, casaId, mudar],
  );

  const feita = useCallback(
    (t: Tarefa, titulo = t.title) => {
      const min = minutosParaAviso(t.id);
      return textoDeFeita(min ? `${titulo} · ${fmtMin(min)}` : titulo, pontosEsperam(dados.membros.find(m => m.user_id === eu), t), pontosDeCada(t.due_date, hojeStr()));
    },
    [dados.membros, eu],
  );

  /* desfazer uma conclusão que já saiu do aviso (undoTask do PWA): a tarefa volta a ficar aberta, as conclusões dela saem e,
     na que se repete, a próxima criada por esta conclusão também (undo_complete faz o mesmo no banco) */
  const desconcluir = useCallback(
    (c: Conclusao) => {
      if (!casaId) return;
      const t = dados.tarefas.find(x => x.id === c.task_id);
      const at = t?.completed_at ? Date.parse(t.completed_at) : NaN;
      const proxima = (x: Tarefa) => !!t?.recurrence_days && x.id !== t.id && x.status === 'open' && x.title === t.title && x.recurrence_days === t.recurrence_days && !!x.created_at && Date.parse(x.created_at) === at;
      mudar(d => ({
        ...d,
        tarefas: d.tarefas.filter(x => !proxima(x)).map(x => (x.id === c.task_id ? { ...x, status: 'open', completed_by: null, completed_at: null } : x)),
        conclusoes: d.conclusoes.filter(x => x.task_id !== c.task_id),
      }));
      const saiu = !tirarDaFila(op => ehRpc(op) && op.rpc === 'complete_task' && op.args.p_task_id === c.task_id);
      if (saiu) chamarFuncao('undo_complete', { p_task_id: c.task_id }, casaId);
      /* a marca de treino que a conclusão de hoje pôs no hábito sai junto (kitTaskUndo do PWA); as cargas anotadas ficam */
      if (eu && c.user_id === eu && diaLocal(c.completed_at) === hojeStr()) {
        const fora = marcaDoTreinoDeHoje(c.title, { ...atual.current, eu, hoje: hojeStr() });
        if (fora.length) {
          const ids = new Set(fora.map(e => e.id));
          mudar(d => ({ ...d, entradas: d.entradas.filter(x => !ids.has(x.id)) }));
          fora.forEach(e => gravarLinha('goal_entries', { id: e.id }, { del: true }, casaId));
        }
      }
    },
    [eu, casaId, dados.tarefas, mudar],
  );

  /* pagar num toque: o valor do mês, pago hoje por você (payBill do PWA) */
  const pagar = useCallback(
    (i: Extract<ItemHoje, { tipo: 'conta' }>) => {
      if (!eu || !casaId || i.valor == null) return () => {};
      depoisDoPagou(i.titulo, i.valor); // o 1º "pagou" pede os avisos (print a1)
      /* o mês já tem um lançamento sem pagar (o valor anotado, ou deixado no mês): ele vira o pago (bill_id e month são únicos) */
      const antes = dados.pagamentos.find(x => x.bill_id === i.c.id && String(x.month).slice(0, 10) === i.mes);
      if (antes) {
        const row = { amount: i.valor, paid: true, paid_by: eu, paid_on: hojeStr() };
        mudar(d => ({ ...d, pagamentos: d.pagamentos.map(x => (x.id === antes.id ? { ...x, ...row } : x)) }));
        gravarLinha('bill_payments', { id: antes.id }, { patch: row }, casaId);
        return () => {
          mudar(d => ({ ...d, pagamentos: d.pagamentos.map(x => (x.id === antes.id ? antes : x)) }));
          gravarLinha('bill_payments', { id: antes.id }, { patch: { amount: antes.amount, paid: antes.paid, paid_by: antes.paid_by, paid_on: antes.paid_on } }, casaId);
        };
      }
      const p: Pagamento = { id: novoId(), bill_id: i.c.id, month: i.mes, amount: i.valor, paid: true, paid_by: eu, paid_on: hojeStr() };
      mudar(d => ({ ...d, pagamentos: [...d.pagamentos, p] }));
      gravarLinha(
        'bill_payments',
        { id: p.id },
        { ins: { household_id: casaId, bill_id: p.bill_id, month: p.month, amount: p.amount, paid: true, paid_by: eu, paid_on: p.paid_on } },
        casaId,
      );
      return () => {
        mudar(d => ({ ...d, pagamentos: d.pagamentos.filter(x => x.id !== p.id) }));
        gravarLinha('bill_payments', { id: p.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar, dados.pagamentos],
  );

  /* o que o Anotar entendeu, cada parte na tabela dela; o que já existe não é gravado de novo */
  const anotar = useCallback(
    (ps: Parte[], _o?: { privado?: boolean }) => {
      if (!eu || !casaId) return { n: 0, desfazer: () => {} };
      /* no Homya tudo é da casa (Gus 22/12/2026, DEC-M-228): o "privado" de quem chama não vale mais (antes, DEC-M-039) */
      const privado = false;
      const feitos: [Tabela, string][] = [];
      const agora = new Date().toISOString();
      for (const p of ps) {
        const id = novoId();
        if (p.tipo === 'compra') {
          if (p.ja) continue;
          const row = { household_id: casaId, title: p.titulo.slice(0, 80), quantity: p.qtd || null, added_by: eu, checked: false };
          mudar(d => ({ ...d, compras: [...d.compras, { id, title: row.title, quantity: row.quantity, checked: false, added_by: eu, created_at: agora }] }));
          gravarLinha('shopping_items', { id }, { ins: row }, casaId);
          feitos.push(['shopping_items', id]);
        } else if (p.tipo === 'conta') {
          if (p.ja) continue;
          const row = {
            household_id: casaId,
            title: p.titulo.slice(0, 80),
            private: privado,
            amount: p.valor,
            variable: p.valor == null,
            due_day: p.diaVence,
            category: tipoDaConta(p.titulo),
            recurring: !p.umaVez,
            month: p.umaVez ? p.inicio : null,
            currency: null,
            installments: null,
            start_month: p.umaVez ? null : p.inicio,
            active: true,
            created_by: eu,
          };
          mudar(d => ({ ...d, contas: [...d.contas, { ...row, id, assigned_to: null, split: null, yearly: false, created_at: agora }] }));
          gravarLinha('bills', { id }, { ins: row }, casaId);
          feitos.push(['bills', id]);
        } else if (p.tipo === 'gasto') {
          // como a janela Novo gasto (anotarGasto em src/dados/dinheiro.ts): quem anota é quem pagou
          if (!(p.valor && p.valor > 0)) continue;
          const row = { household_id: casaId, user_id: eu, title: p.titulo.slice(0, 80), amount: centavos(p.valor), category: tipoDoGasto(p.titulo), day: p.dia, private: privado, bill_id: null };
          mudar(d => ({ ...d, gastos: [{ ...row, id, created_at: agora }, ...d.gastos] }));
          gravarLinha('expenses', { id }, { ins: row }, casaId);
          feitos.push(['expenses', id]);
        } else if (p.tipo === 'abastecer') {
          // como o Abastecer do carro (abastecer em src/dados/carro.ts): tanque cheio, hoje, pago por você
          const carro = carroDe(atual.current.carros);
          if (!carro || !(p.valor && p.valor > 0) || !(p.preco && p.preco > 0)) continue;
          const row = { household_id: casaId, car_id: carro.id, fuel: p.combustivel, amount: centavos(p.valor), price: p.preco, full_tank: true, km: null, on_day: hojeStr(), paid_by: eu, created_by: eu };
          mudar(d => ({ ...d, abastecimentos: [...d.abastecimentos, { ...row, id, created_at: agora }] }));
          gravarLinha('fuel_logs', { id }, { ins: row }, casaId);
          feitos.push(['fuel_logs', id]);
        } else if (p.tipo === 'compromisso') {
          const row = { household_id: casaId, title: p.titulo.slice(0, 120), on_day: p.dia, at_time: p.hora, private: privado, created_by: eu };
          mudar(d => ({ ...d, compromissos: [...d.compromissos, { ...row, id, end_day: null, yearly: false }] }));
          gravarLinha('events', { id }, { ins: row }, casaId);
          feitos.push(['events', id]);
        } else if (p.tipo === 'tarefa') {
          const row = {
            household_id: casaId,
            title: p.titulo.slice(0, 120),
            due_date: p.dia,
            due_time: p.hora,
            recurrence_days: p.repete,
            points: 10,
            created_by: eu,
            private: privado,
            opts: null,
          };
          mudar(d => ({ ...d, tarefas: [...d.tarefas, { ...row, id, status: 'open', assigned_to: null, completed_by: null, completed_at: null }] }));
          gravarLinha('tasks', { id }, { ins: row }, casaId);
          feitos.push(['tasks', id]);
        } else if (p.tipo === 'nota') {
          // como a Nova anotação (salvar em src/dados/notas.ts), só sua: "ideia: festa surpresa"
          const row = { household_id: casaId, body: p.texto, folder: null, items: null, private: false, pinned: false, remind_at: null, due_on: null, archived: false, created_by: eu };
          mudar(d => ({ ...d, notas: [...d.notas, { ...row, id, reminded_at: null, created_at: agora, updated_at: agora }] }));
          gravarLinha('notes', { id }, { ins: row }, casaId);
          feitos.push(['notes', id]);
        }
      }
      return {
        n: feitos.length,
        desfazer: () => {
          const ids = new Set(feitos.map(f => f[1]));
          mudar(d => ({
            ...d,
            compras: d.compras.filter(x => !ids.has(x.id)),
            contas: d.contas.filter(x => !ids.has(x.id)),
            compromissos: d.compromissos.filter(x => !ids.has(x.id)),
            tarefas: d.tarefas.filter(x => !ids.has(x.id)),
            gastos: d.gastos.filter(x => !ids.has(x.id)),
            abastecimentos: d.abastecimentos.filter(x => !ids.has(x.id)),
            notas: d.notas.filter(x => !ids.has(x.id)),
          }));
          feitos.forEach(([t, id]) => gravarLinha(t, { id }, { del: true }, casaId)); // ainda na fila, a criação e a exclusão se anulam
        },
      };
    },
    [eu, casaId, mudar],
  );

  const outraMoeda = dados.contas.some(c => c.currency) || dados.rendas.some(r => r.currency) || dados.extras.some(x => x.currency);
  const cotacao = useCotacao(dados.cotacaoCasa, outraMoeda);

  /* o app mostra só o que é da casa (DEC-M-228, regras/soCasa.ts); os dados inteiros ficam para o "Seu lado pessoal" */
  const daCasa = useMemo(() => soDaCasa(dados), [dados]);
  const valor = useMemo(
    () => ({ dados: daCasa, dadosInteiros: dados, carregando, doBanco, eu, concluir, feita, desconcluir, pagar, anotar, recarregar, mudar, casaId, cotacao }),
    [daCasa, dados, carregando, doBanco, eu, concluir, feita, desconcluir, pagar, anotar, recarregar, mudar, casaId, cotacao],
  );
  return <C.Provider value={valor}>{children}</C.Provider>;
}

/* fora do DadosProvider (a escolha da casa, /casas, e o entrar): peças de toda Tela, como o anúncio, perguntam aqui antes */
export const useTemDados = () => useContext(C) !== null;

export function useDados() {
  const c = useContext(C);
  if (!c) throw new Error('useDados fora do DadosProvider');
  return c;
}

/* quem da casa fez o quê hoje (o sino): as conclusões de outras pessoas, da mais nova para a mais velha */
export const daCasaHoje = (d: TudoDaCasa, eu: string | null) => d.conclusoes.filter(c => c.user_id !== eu && diaLocal(c.completed_at) === hojeStr());
