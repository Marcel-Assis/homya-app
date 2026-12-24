/* Compras › Cardápio da semana (Gus 13/12/2026, prints aprovados em project-files/cardapio-semana, DEC-M-130 a DEC-M-133).
   A página responde uma pergunta: "o que falta comprar para a semana?". O cartão mostra quantos dias já têm prato (a barra dos 7 dias)
   e põe na lista só o que falta em casa. Cada dia tem o prato, quem cozinha e o check de que já comeram. A receita mostra o que vai
   ("tem em casa", "falta" ou "na lista"), quanto custa (só quando todo o "o que vai" tem preço registrado), o "Comi isto" que anota as
   kcal na dieta e o passo a passo para cozinhar. A Mya busca receitas, salva e põe no cardápio (Plus, como toda a Mya: DEC-M-062).
   As regras estão em src/dados/regras/cardapio.ts; as gravações, em src/dados/cardapio.ts. */
import { useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BookOpen, CalendarPlus, ChefHat, Image as Foto, Link2, ListOrdered, Pencil, Plus, Star, Timer, Users, Utensils } from 'lucide-react-native';

import { useJanelaPlanos, useTravas } from '@/components/eu/Plus';
import {
  Botao,
  BotaoSeda,
  Campo,
  CartaoVidro,
  ChaveQuemVe,
  ContornoNeon,
  DivisorSeda,
  FichasSeda,
  Janela,
  LinhaAgenda,
  LinhaRecolhida,
  LinhaSeda,
  MaisOpcoes,
  Mya,
  Pilula,
  PilulasEscolha,
  PilulasProntas,
  SecaoSeda,
  Texto,
  useAviso,
  Vazio,
} from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCardapio, useSabeDaCasa } from '@/dados/cardapio';
import { SETORES } from '@/dados/regras/resumos';
import { useDados } from '@/dados/dados';
import { useCtxHabitos } from '@/dados/habitos';
import { iniciais } from '@/dados/regras/casaSeda';
import { colunaDaHora } from '@/dados/regras/hojeSeda';
import {
  custoDaReceita,
  diasDaSemana,
  estadoDoIngrediente,
  faltaDaReceita,
  faltaDaSemana,
  itensDoTexto,
  kcalPelosIngredientes,
  macrosDoQueComeu,
  nutrientesDaReceita,
  type Macros,
  lerIngrediente,
  minutosDoPasso,
  NOME_REFEICAO,
  passosDe,
  pratoDe,
  pratosDeHoje,
  HORA_DA_REFEICAO,
  TROCA_RECUSADA,
  REFEICOES,
  refeicaoDaHora,
  resumoDaReceita,
  siglaDoDia,
  textoDaSemana,
  type EstadoIngrediente,
  type Prato,
  type Receita,
  type TipoRefeicao,
} from '@/dados/regras/cardapio';
import { kcalDoDia } from '@/dados/regras/habitos/dieta';
import { DIFICULDADE, CATEGORIAS_MAX, detalheDoPasso, ehFavorita, infoCasada, resumoDosDetalhes, type InfoReceita } from '@/dados/regras/receitaCompleta';
import { brl, hojeStr, somarDias } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE, ROTULO_DO_CARTAO } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const n = (x: number, um: string, varios: string) => `${x} ${x === 1 ? um : varios}`;
/* para só mostrar: os ids das linhas novas não importam (nada é gravado) */
const casadaParaVer = (r: Receita) => {
  let k = 0;
  return infoCasada(r, () => `ver${String(++k).padStart(5, '0')}`);
};
/* só abre endereço https (o banco também só aceita esse) */
const abrir = (url: string) => (/^https:\/\//.test(url) ? Linking.openURL(url).catch(() => undefined) : undefined);
const DIAS_LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const nomeDoDia = (d: string, hoje: string) => (d === hoje ? 'hoje' : d === somarDias(hoje, 1) ? 'amanhã' : `${DIAS_LONGOS[new Date(`${d}T12:00:00`).getDay()]}, ${+d.slice(8, 10)}`);
const MOTIVO_MYA = 'Pedir receitas à Mya é do Homya Plus. As suas receitas e o cardápio continuam no Grátis.';

/* quem mora na casa, para "quem cozinha" e a cor de cada um */
function useMoradores() {
  const { dados, eu } = useDados();
  return useMemo(() => {
    const ms = dados.membros;
    const nome = (u: string | null) => (!u ? '' : u === eu ? 'Você' : (ms.find(m => m.user_id === u)?.display_name ?? 'Alguém').split(/\s+/)[0]!);
    const n12 = (u: string) => ((Math.max(0, ms.findIndex(m => m.user_id === u)) % 2) + 1) as 1 | 2;
    return { ms, nome, n12, sozinho: ms.length < 2 };
  }, [dados.membros, eu]);
}

/* abrir a Mya com o pedido já escrito (no Grátis, o convite do Plus) */
function usePedirMya() {
  const router = useRouter();
  const { gratis } = useTravas();
  const planos = useJanelaPlanos();
  return {
    janela: planos.janela,
    pedir: (pedido: string) => (gratis ? planos.abrir(MOTIVO_MYA) : router.push({ pathname: '/pedir', params: { pedido, vez: String(Date.now()) } })),
  };
}

/* a linha da Mya com o contorno da IA */
function LinhaMya({ texto, aoTocar }: { texto: string; aoTocar: () => void }) {
  const { cores } = useSeda();
  return (
    <ContornoNeon raio={RAIO_SEDA.campo}>
      <Pressable onPress={aoTocar} accessibilityRole="button" accessibilityLabel={texto} style={({ pressed }) => [s.mya, { backgroundColor: cores.vidro }, pressed && { opacity: 0.7 }]}>
        <Mya tamanho={tam(30)} />
        <Text style={[s.myaTexto, { color: cores.texto }]}>{texto}</Text>
      </Pressable>
    </ContornoNeon>
  );
}

/* a barra dos 7 dias: cheio = já tem prato; hoje na cor de "ok" */
function BarraDaSemana({ cheios, hoje }: { cheios: boolean[]; hoje: number }) {
  const { cores } = useSeda();
  return (
    <View style={s.segmentos} accessibilityLabel={`${cheios.filter(Boolean).length} de 7 dias com prato`}>
      {cheios.map((c, i) => (
        <View key={i} style={[s.segmento, { backgroundColor: c ? (i === hoje ? cores.ok : cores.texto) : cores.barra }]} />
      ))}
    </View>
  );
}

/* ======================= a página da semana ======================= */
export function PaginaCardapio() {
  const { cores } = useSeda();
  const router = useRouter();
  const { dados, eu } = useDados();
  const aviso = useAviso();
  const casa = useSabeDaCasa();
  const { porNaLista, mudarPrato } = useCardapio();
  const mya = usePedirMya();
  const { nome, n12 } = useMoradores();
  const hoje = hojeStr();
  const [meal, setMeal] = useState<TipoRefeicao>(() => (refeicaoDaHora() === 'almoco' ? 'almoco' : 'jantar'));
  const [escolher, setEscolher] = useState<{ dia: string; ja: Prato | null } | null>(null);
  const [nova, setNova] = useState(false);
  const dias = diasDaSemana(hoje);
  const pratos = dias.map(d => pratoDe(dados.pratos, d, meal));
  const porId = useMemo(() => new Map(dados.receitas.map(r => [r.id, r])), [dados.receitas]);
  const falta = useMemo(() => faltaDaSemana(dados.pratos, dados.receitas, hoje, casa), [dados.pratos, dados.receitas, hoje, casa]);
  const vazios = dias.filter((_, i) => !pratos[i]);
  const cheios = pratos.filter(Boolean).length;
  const nomeRef = NOME_REFEICAO[meal].toLowerCase();
  /* filtros só quando ajudam: as favoritas da pessoa e as categorias que as receitas têm (numa linha só, rolando) */
  const [filtro, setFiltro] = useState('todas');
  const filtros = useMemo(() => {
    const cats = [...new Set(dados.receitas.flatMap(r => r.info?.cat ?? []))].sort((a, b) => a.localeCompare(b)).slice(0, 12);
    const temFav = dados.receitas.some(r => ehFavorita(r.info ?? {}, eu));
    return [['todas', 'Todas'], ...(temFav ? [['fav', 'Favoritas']] : []), ...cats.map(c => [`c:${c}`, c])] as [string, string][];
  }, [dados.receitas, eu]);
  const ativo = filtros.some(x => x[0] === filtro) ? filtro : 'todas';
  const daVez = dados.receitas.filter(r => (ativo === 'fav' ? ehFavorita(r.info ?? {}, eu) : ativo.startsWith('c:') ? (r.info?.cat ?? []).includes(ativo.slice(2)) : true));

  const por = () => {
    const r = porNaLista(falta);
    aviso(r.n ? (r.n === 1 ? `Na lista: ${falta[0]!.titulo}` : `${r.n} itens na lista`) : 'Já estão na lista', r.n ? { desfazer: r.desfazer } : undefined);
  };
  const pedidoMya = vazios.length
    ? `Escolha receitas para o ${nomeRef} de ${vazios.slice(0, 3).map(d => nomeDoDia(d, hoje)).join(', ')} com o que já tem em casa. Salve as receitas com o passo a passo e ponha no cardápio.`
    : 'Me sugira uma receita rápida com o que tem em casa e salve com o passo a passo.';
  const textoMya = vazios.length === 1 ? `Quer que a Mya escolha ${nomeDoDia(vazios[0]!, hoje)}?` : vazios.length > 1 ? `Quer que a Mya escolha os ${vazios.length} dias que faltam?` : 'Peça à Mya uma receita com o que tem em casa';

  return (
    <Tela titulo="Cardápio da semana" voltar={['Compras', '/compras']} aba="compras">
      <View style={s.pilha}>
        <Text style={[s.sub, { color: cores['texto-suave'] }]}>{textoDaSemana(hoje)}</Text>
        <CartaoVidro>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{`${NOME_REFEICAO[meal]} da semana`}</Text>
          <View style={s.linhaBase}>
            <Text style={[s.grande, { color: cores.texto }]}>{`${cheios} de 7`}</Text>
            <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>já escolhidos</Text>
          </View>
          <BarraDaSemana cheios={pratos.map(Boolean)} hoje={0} />
          <Text style={[s.frase, { color: cores.texto }]}>
            {falta.length ? `Faltam ${n(falta.length, 'item', 'itens')} em casa para a semana` : cheios ? 'Tem tudo em casa para a semana' : 'Escolha o que vão comer em cada dia'}
          </Text>
          {falta.length ? (
            <View style={s.altoBotao}>
              <BotaoSeda titulo={falta.length === 1 ? 'Pôr na lista' : `Pôr os ${falta.length} na lista`} onPress={por} rotulo={`Pôr na lista: ${falta.map(f => f.titulo).join(', ')}`} />
            </View>
          ) : null}
        </CartaoVidro>

        <LinhaMya texto={textoMya} aoTocar={() => mya.pedir(pedidoMya)} />

        <PilulasEscolha<TipoRefeicao> rotulo="Refeição" opcoes={REFEICOES.map(([v, titulo]) => ({ v, titulo }))} valor={meal} aoEscolher={setMeal} />

        <CartaoVidro>
          {dias.map((d, i) => {
            const p = pratos[i];
            const r = p?.recipe_id ? porId.get(p.recipe_id) : null;
            return (
              <View key={d}>
                {i ? <DivisorSeda /> : null}
                {p ? (
                  <LinhaAgenda
                    semana={siglaDoDia(d)}
                    dia={String(+d.slice(8, 10))}
                    categoria="cat-compras"
                    nome={p.title}
                    detalhe={[d === hoje ? 'hoje' : '', p.cook ? `${nome(p.cook)} faz` : '', r?.kcal != null ? `${r.kcal} kcal` : ''].filter(Boolean).join(' · ')}
                    morador={p.cook ? { iniciais: iniciais(nome(p.cook) === 'Você' ? (dados.membros.find(m => m.user_id === eu)?.display_name ?? 'Você') : nome(p.cook)), n: n12(p.cook) } : undefined}
                    feito={p.eaten}
                    aoMarcar={() => {
                      const volta = mudarPrato(p, { eaten: !p.eaten });
                      aviso(p.eaten ? 'Voltou para o cardápio' : `${p.title}: comeram`, { desfazer: volta });
                    }}
                    aoTocar={() => (r ? router.push({ pathname: '/compras/cardapio/[id]', params: { id: r.id } }) : setEscolher({ dia: d, ja: p }))}
                    rotuloTocar={r ? `Abrir a receita ${r.title}` : `Trocar o ${nomeRef} de ${nomeDoDia(d, hoje)}`}
                  />
                ) : (
                  <LinhaAgenda
                    semana={siglaDoDia(d)}
                    dia={String(+d.slice(8, 10))}
                    categoria="cat-outros"
                    nome={`Sem ${nomeRef} ainda`}
                    feito={false}
                    acao={{ titulo: 'Escolher', aoTocar: () => setEscolher({ dia: d, ja: null }), rotulo: `Escolher o ${nomeRef} de ${nomeDoDia(d, hoje)}` }}
                  />
                )}
              </View>
            );
          })}
        </CartaoVidro>

        <SecaoSeda titulo={dados.receitas.length ? `Receitas · ${dados.receitas.length}` : 'Receitas'} acao={{ titulo: 'Nova ›', aoTocar: () => setNova(true), rotulo: 'Nova receita' }}>
          {dados.receitas.length ? (
            <View style={s.pilhaCurta}>
              {filtros.length > 1 ? <FichasSeda<string> opcoes={filtros} valor={ativo} aoMudar={setFiltro} rotulo="Filtrar as receitas" icones={{ fav: Star }} /> : null}
              <CartaoVidro>
                {daVez.map((r, i) => (
                  <View key={r.id}>
                    {i ? <DivisorSeda /> : null}
                    <LinhaSeda
                      icone={ehFavorita(r.info ?? {}, eu) ? Star : BookOpen}
                      titulo={r.title}
                      detalhe={[resumoDaReceita(r), r.private ? 'só você vê' : ''].filter(Boolean).join(' · ') || undefined}
                      aoTocar={() => router.push({ pathname: '/compras/cardapio/[id]', params: { id: r.id } })}
                    />
                  </View>
                ))}
              </CartaoVidro>
            </View>
          ) : (
            <CartaoVidro>
              <Text style={[s.frase, { color: cores['texto-suave'] }]}>Salve as receitas que vocês fazem, ou peça uma à Mya. Com um toque, o que falta vai para a lista.</Text>
              <View style={s.altoBotao}>
                <BotaoSeda titulo="Salvar a primeira receita" onPress={() => setNova(true)} />
              </View>
            </CartaoVidro>
          )}
        </SecaoSeda>
      </View>
      <JanelaEscolher alvo={escolher} meal={meal} aoFechar={() => setEscolher(null)} />
      <JanelaReceita aberta={nova} aoFechar={() => setNova(false)} aoSalvar={r => router.push({ pathname: '/compras/cardapio/[id]', params: { id: r.id } })} />
      {mya.janela}
    </Tela>
  );
}

/* ======================= escolher o prato de um dia ======================= */
function JanelaEscolher({ alvo, meal, aoFechar }: { alvo: { dia: string; ja: Prato | null } | null; meal: TipoRefeicao; aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const aviso = useAviso();
  const { escolherPrato, tirarPrato } = useCardapio();
  const { ms, sozinho } = useMoradores();
  const hoje = hojeStr();
  const [nome, setNome] = useState('');
  const [cook, setCook] = useState<string | null>(null);
  const [nova, setNova] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const fechar = () => (setNome(''), setCook(null), setErro(null), aoFechar());
  if (!alvo && !nova) return null;
  const titulo = alvo ? `${NOME_REFEICAO[meal]} de ${nomeDoDia(alvo.dia, hoje)}` : '';
  const quem = cook ?? alvo?.ja?.cook ?? eu ?? null;
  const escolher = (o: { receita?: Receita; titulo?: string }) => {
    if (!alvo) return;
    const volta = escolherPrato(alvo.dia, meal, { ...o, cook: quem, ja: alvo.ja });
    if (!volta) return setErro(TROCA_RECUSADA);
    aviso(`${o.receita?.title ?? o.titulo} no ${NOME_REFEICAO[meal].toLowerCase()} de ${nomeDoDia(alvo.dia, hoje)}`, { desfazer: volta });
    fechar();
  };
  return (
    <>
      <Janela aberta={!!alvo && !nova} titulo={titulo} aoFechar={fechar}>
        {!sozinho ? (
          <PilulasEscolha<string> rotulo="Quem cozinha" opcoes={ms.map(m => ({ v: m.user_id, titulo: m.user_id === eu ? 'Você' : m.display_name.split(/\s+/)[0]!, rosto: { nome: m.display_name, uid: m.user_id, foto: m.avatar } }))} valor={quem} aoEscolher={setCook} />
        ) : null}
        {dados.receitas.length ? (
          <View style={s.blocoJanela}>
            {dados.receitas.map(r => (
              <LinhaSeda key={r.id} icone={BookOpen} titulo={r.title} detalhe={resumoDaReceita(r) || undefined} aoTocar={() => escolher({ receita: r })} rotulo={`Escolher ${r.title}`} />
            ))}
          </View>
        ) : null}
        <Campo
          rotulo="Ou só o nome do prato"
          value={nome}
          onChangeText={t => (setNome(t), setErro(null))}
          placeholder="Ex.: pizza pedida, sobras"
          returnKeyType="done"
          onSubmitEditing={() => (nome.trim() ? escolher({ titulo: nome }) : setErro('Escreva o nome do prato.'))}
          erro={erro ?? undefined}
        />
        <Botao titulo="Pôr no cardápio" onPress={() => (nome.trim() ? escolher({ titulo: nome }) : setErro('Escreva o nome do prato, ou toque numa receita.'))} />
        <Botao titulo="Nova receita" tipo="texto" className="mt-2" onPress={() => setNova(true)} />
        {alvo?.ja ? (
          <Botao
            titulo="Tirar do cardápio"
            tipo="texto"
            onPress={() => {
              const volta = tirarPrato(alvo.ja!);
              aviso('Saiu do cardápio', { desfazer: volta });
              fechar();
            }}
          />
        ) : null}
      </Janela>
      <JanelaReceita
        aberta={nova}
        dia={alvo ? { dia: alvo.dia, meal } : undefined}
        aoFechar={() => setNova(false)}
        aoSalvar={() => (setNova(false), fechar())}
      />
    </>
  );
}

/* ======================= nova receita ou editar ======================= */
export function JanelaReceita({
  aberta,
  receita,
  dia,
  aoFechar,
  aoSalvar,
}: {
  aberta: boolean;
  receita?: Receita | null;
  /* veio de um dia do cardápio: a receita já entra nele */
  dia?: { dia: string; meal: TipoRefeicao };
  aoFechar: () => void;
  aoSalvar?: (r: Receita) => void;
}) {
  return (
    <Janela aberta={aberta} titulo={receita ? 'Editar receita' : 'Nova receita'} aoFechar={aoFechar}>
      {aberta ? <FormReceita receita={receita ?? null} dia={dia} aoFechar={aoFechar} aoSalvar={aoSalvar} /> : null}
    </Janela>
  );
}

const PORCOES = [1, 2, 4, 6, 8];
function FormReceita({ receita, dia, aoFechar, aoSalvar }: { receita: Receita | null; dia?: { dia: string; meal: TipoRefeicao }; aoFechar: () => void; aoSalvar?: (r: Receita) => void }) {
  const router = useRouter();
  const aviso = useAviso();
  const { dados, eu } = useDados();
  const { salvarReceita, excluirReceita, escolherPrato } = useCardapio();
  const { sozinho } = useMoradores();
  const mya = usePedirMya();
  const hoje = hojeStr();
  const [soEu, setSoEu] = useState(receita?.private ?? false);
  const [titulo, setTitulo] = useState(receita?.title ?? '');
  const [itens, setItens] = useState((receita?.items ?? []).join('\n'));
  const [porcoes, setPorcoes] = useState<number>(receita?.servings ?? 4);
  const [minutos, setMinutos] = useState(receita?.minutes ? String(receita.minutes) : '');
  const [kcalEscrita, setKcalEscrita] = useState(receita?.kcal != null ? String(receita.kcal) : '');
  const [passos, setPassos] = useState(passosDe(receita?.steps).join('\n'));
  const [noDia, setNoDia] = useState<string | null>(dia?.dia ?? null);
  /* o resto da receita (v234), fechado em "Mais detalhes" */
  const inf: InfoReceita = receita?.info ?? {};
  const [cats, setCats] = useState((inf.cat ?? []).join(', '));
  const [dif, setDif] = useState<string>(inf.dif ? String(inf.dif) : '');
  const [molho, setMolho] = useState(!!inf.molho);
  const [dicas, setDicas] = useState(inf.dicas ?? '');
  const [erros, setErros] = useState(inf.erros ?? '');
  const [notas, setNotas] = useState(inf.notas ?? '');
  const [foto, setFoto] = useState(inf.foto ?? '');
  const [links, setLinks] = useState((inf.links ?? []).join('\n'));
  const [erro, setErro] = useState<{ campo: 't' | 'i' | 'k' | 'm' | 'f' | 'l' | 'c'; frase: string } | null>(null);
  const lista = itensDoTexto(itens);
  const conta = useMemo(() => kcalPelosIngredientes(lista, porcoes), [lista.join('\n'), porcoes]); // eslint-disable-line react-hooks/exhaustive-deps
  const kcal = kcalEscrita.trim() ? Number(kcalEscrita.replace(/\D/g, '')) : (conta?.porcao ?? null);
  const dias = diasDaSemana(hoje);

  const salvar = () => {
    const t = titulo.replace(/\s+/g, ' ').trim();
    if (!t) return setErro({ campo: 't', frase: 'Escreva o nome da receita, como “Strogonoff de frango”.' });
    if (!lista.length) return setErro({ campo: 'i', frase: 'Escreva o que vai, um por linha, como “600 g de peito de frango”.' });
    const m = minutos.trim() ? Number(minutos.replace(/\D/g, '')) : null;
    if (m != null && !(m >= 1 && m <= 1440)) return setErro({ campo: 'm', frase: 'O tempo vai de 1 a 1.440 minutos.' });
    if (kcal != null && !(kcal >= 0 && kcal <= 5000)) return setErro({ campo: 'k', frase: 'As kcal de uma porção vão de 0 a 5.000.' });
    const listaCats = [...new Set(cats.split(/[,;\n]/).map(x => x.replace(/\s+/g, ' ').trim().slice(0, 30)).filter(Boolean))];
    if (listaCats.length > CATEGORIAS_MAX) return setErro({ campo: 'c', frase: `Até ${CATEGORIAS_MAX} categorias.` });
    const f = foto.trim();
    if (f && !/^https:\/\/\S{4,490}$/.test(f)) return setErro({ campo: 'f', frase: 'O link da foto começa com https://, como “https://site.com/foto.jpg”.' });
    const ls = links.split('\n').map(x => x.trim()).filter(Boolean);
    if (ls.length > 5 || ls.some(x => !/^https:\/\/\S{4,490}$/.test(x))) return setErro({ campo: 'l', frase: 'Até 5 links, um por linha, cada um começando com https://.' });
    const ps = passosDe(passos);
    const texto = (x: string) => x.trim().slice(0, 1500) || undefined;
    const info: InfoReceita = { ...inf, cat: listaCats, dif: dif ? (+dif as 1 | 2 | 3) : undefined, molho: molho || undefined, dicas: texto(dicas), erros: texto(erros), notas: texto(notas), foto: f || undefined, links: ls };
    const r = salvarReceita({ title: t.slice(0, 80), items: lista, servings: porcoes, minutes: m, kcal, steps: ps.length ? ps.join('\n') : null, private: soEu, info }, receita);
    if (!r.r) return;
    const refeicao = dia?.meal ?? 'jantar',
      ja = noDia ? pratoDe(dados.pratos, noDia, refeicao) : null;
    const volta = noDia && !receita ? escolherPrato(noDia, refeicao, { receita: r.r, cook: ja?.cook ?? eu, ja }) : null;
    const recusou = !!(noDia && !receita && !volta);
    aviso(receita ? 'Receita mudada' : recusou ? `${t} salva. ${TROCA_RECUSADA}` : noDia ? `${t} salva e no cardápio de ${nomeDoDia(noDia, hoje)}` : `${t} salva`, {
      desfazer: () => (volta?.(), r.desfazer?.()),
    });
    aoFechar();
    aoSalvar?.(r.r);
  };

  return (
    <View>
      {!sozinho ? <ChaveQuemVe soEu={soEu} aoMudar={setSoEu} notaCasa="Todos da casa veem e podem usar." notaEu="Só você vê esta receita." /> : null}
      <Campo rotulo="Nome" value={titulo} onChangeText={x => (setTitulo(x), setErro(null))} placeholder="Ex.: Strogonoff de frango" maxLength={80} erro={erro?.campo === 't' ? erro.frase : undefined} />
      <Campo
        rotulo="O que vai (um por linha)"
        value={itens}
        onChangeText={x => (setItens(x), setErro(null))}
        placeholder={'600 g de peito de frango\n1 creme de leite\n1 vidro de champignon'}
        multiline
        erro={erro?.campo === 'i' ? erro.frase : undefined}
        dica={lista.length ? `${n(lista.length, 'item', 'itens')}. Com a quantidade na frente, o Homya conta as calorias e o custo.` : undefined}
      />
      <PilulasProntas
        itens={[
          {
            id: 'p',
            rotulo: 'Porções',
            valor: n(porcoes, 'porção', 'porções'),
            icone: Users,
            conteudo: fechar => <PilulasEscolha<string> rotulo="Rende quantas porções" opcoes={PORCOES.map(v => ({ v: String(v), titulo: String(v) }))} valor={String(porcoes)} aoEscolher={v => (setPorcoes(+v), fechar())} />,
          },
          {
            id: 'm',
            rotulo: 'Tempo',
            valor: minutos.trim() ? `${minutos.replace(/\D/g, '')} min` : 'Tempo',
            icone: Timer,
            conteudo: fechar => (
              <Campo rotulo="Quantos minutos" value={minutos} onChangeText={x => (setMinutos(x), setErro(null))} keyboardType="number-pad" placeholder="40" returnKeyType="done" onSubmitEditing={fechar} erro={erro?.campo === 'm' ? erro.frase : undefined} />
            ),
          },
          {
            id: 'k',
            rotulo: 'Calorias',
            valor: kcalEscrita.trim() ? `${kcal} kcal a porção` : conta ? `${conta.porcao} kcal a porção` : 'kcal: conta sozinho',
            icone: Utensils,
            acende: !kcalEscrita.trim() && !!conta,
            conteudo: fechar => (
              <Campo
                rotulo="kcal de uma porção"
                value={kcalEscrita}
                onChangeText={x => (setKcalEscrita(x), setErro(null))}
                keyboardType="number-pad"
                placeholder={conta ? String(conta.porcao) : '500'}
                returnKeyType="done"
                onSubmitEditing={fechar}
                erro={erro?.campo === 'k' ? erro.frase : undefined}
                dica={conta ? `Pelo que vai, dá umas ${conta.porcao} kcal a porção (${n(conta.contados, 'alimento conhecido', 'alimentos conhecidos')}). Escreva só se quiser outro número.` : 'Com a quantidade em gramas no que vai, o Homya conta sozinho.'}
              />
            ),
          },
          !receita && {
            id: 'd',
            rotulo: 'Pôr no cardápio',
            valor: noDia ? `No cardápio: ${nomeDoDia(noDia, hoje)}` : 'Pôr no cardápio',
            icone: CalendarPlus,
            conteudo: fechar => (
              <PilulasEscolha<string>
                rotulo={`Em qual dia (${NOME_REFEICAO[dia?.meal ?? 'jantar'].toLowerCase()})`}
                opcoes={[{ v: '', titulo: 'Agora não' }, ...dias.map(d => ({ v: d, titulo: nomeDoDia(d, hoje) }))]}
                valor={noDia ?? ''}
                aoEscolher={v => (setNoDia(v || null), fechar())}
              />
            ),
          },
        ]}
      />
      <MaisOpcoes
        resumo="Passo a passo, categorias, dicas e links"
        valor={[passosDe(passos).length ? n(passosDe(passos).length, 'passo', 'passos') : '', dif ? DIFICULDADE[+dif as 1 | 2 | 3] : ''].filter(Boolean).join(' · ') || undefined}
        aberta={(!!receita && !passosDe(passos).length) || erro?.campo === 'f' || erro?.campo === 'l' || erro?.campo === 'c'}>
        <Campo rotulo="Como fazer (um passo por linha)" value={passos} onChangeText={setPassos} placeholder={'Refogue a cebola por 3 minutos\nJunte o frango em cubos\nMisture o creme de leite'} multiline />
        <Campo rotulo="Categorias (separe por vírgula)" value={cats} onChangeText={x => (setCats(x), setErro(null))} placeholder="Ex.: jantar, frango, rápida" erro={erro?.campo === 'c' ? erro.frase : undefined} />
        <PilulasEscolha<string> rotulo="Dificuldade" opcoes={[{ v: '', titulo: 'Sem' }, { v: '1', titulo: 'Fácil' }, { v: '2', titulo: 'Média' }, { v: '3', titulo: 'Difícil' }]} valor={dif} aoEscolher={setDif} />
        <PilulasEscolha<string> rotulo="É um molho ou uma base, que entra em outras receitas?" opcoes={[{ v: 'n', titulo: 'Não' }, { v: 's', titulo: 'Sim' }]} valor={molho ? 's' : 'n'} aoEscolher={v => setMolho(v === 's')} />
        <Campo rotulo="Dicas" value={dicas} onChangeText={setDicas} placeholder="Ex.: deixe a massa descansar 10 minutos" multiline />
        <Campo rotulo="Erros comuns" value={erros} onChangeText={setErros} placeholder="Ex.: abrir o forno antes dos 20 minutos" multiline />
        <Campo rotulo="Notas" value={notas} onChangeText={setNotas} placeholder="Ex.: a Bia prefere sem cebola" multiline />
        <Campo rotulo="Link da foto" value={foto} onChangeText={x => (setFoto(x), setErro(null))} placeholder="https://..." autoCapitalize="none" keyboardType="url" erro={erro?.campo === 'f' ? erro.frase : undefined} />
        <Campo rotulo="Links (um por linha, até 5)" value={links} onChangeText={x => (setLinks(x), setErro(null))} placeholder="https://..." autoCapitalize="none" multiline erro={erro?.campo === 'l' ? erro.frase : undefined} />
      </MaisOpcoes>
      {!receita ? (
        <View style={s.blocoJanela}>
          <LinhaMya texto="Ou peça à Mya: “uma receita rápida com o que tem em casa”" aoTocar={() => (aoFechar(), mya.pedir('Me sugira uma receita rápida com o que tem em casa e salve com o que vai e o passo a passo.'))} />
        </View>
      ) : null}
      <Botao titulo={receita ? 'Salvar' : 'Criar'} onPress={salvar} />
      {receita ? (
        <Botao
          titulo="Excluir receita"
          tipo="texto"
          className="mt-2"
          onPress={() => {
            const volta = excluirReceita(receita);
            aviso(`${receita.title} apagada`, { desfazer: volta });
            aoFechar();
            router.replace('/compras/cardapio');
          }}
        />
      ) : null}
      {mya.janela}
    </View>
  );
}

/* ======================= a receita ======================= */
const TOM: Record<EstadoIngrediente, { tom: 'ok' | 'alerta'; texto: string }> = { tem: { tom: 'ok', texto: 'tem em casa' }, falta: { tom: 'alerta', texto: 'falta' }, lista: { tom: 'ok', texto: 'na lista' } };

export function PaginaReceita({ id }: { id: string }) {
  const { cores } = useSeda();
  const router = useRouter();
  const aviso = useAviso();
  const { dados } = useDados();
  const casa = useSabeDaCasa();
  const ctx = useCtxHabitos();
  const { porNaLista, favoritar } = useCardapio();
  const mya = usePedirMya();
  const { eu } = useDados();
  const r = dados.receitas.find(x => x.id === id) ?? null;
  /* tocar na marca troca "falta" por "tem em casa" (e volta), só nesta visita: o botão põe na lista só o que ficou faltando */
  const [trocados, setTrocados] = useState<Set<number>>(new Set());
  const [editar, setEditar] = useState(false);
  const [comi, setComi] = useState(false);
  const [noDia, setNoDia] = useState(false);
  if (!r)
    return (
      <Tela titulo="Receita" voltar={['Cardápio da semana', '/compras/cardapio']} aba="compras">
        <Vazio icone={BookOpen} titulo="Receita não encontrada" texto="Ela pode ter sido apagada. As outras estão no Cardápio da semana." />
      </Tela>
    );
  const estados = r.items.map((l, i) => {
    const e = estadoDoIngrediente(l, casa);
    return trocados.has(i) && e !== 'lista' ? (e === 'falta' ? 'tem' : 'falta') : e;
  });
  const info = casadaParaVer(r);
  /* a linha que é outra receita (um molho, uma base) não vai para a lista nem para o custo: o que ela leva está na receita dela */
  const ehReceita = (i: number) => !!info.ing?.[i]?.rec && dados.receitas.some(x => x.id === info.ing![i]!.rec);
  const falta = r.items.map((l, i) => ({ l, e: estados[i], i })).filter(x => x.e === 'falta' && !ehReceita(x.i)).map(x => lerIngrediente(x.l));
  const custo = custoDaReceita(r.items.filter((_, i) => !ehReceita(i)), ctx?.precos ?? []);
  const passos = passosDe(r.steps);
  const fav = ehFavorita(info, eu);
  const estrela = () => {
    const x = favoritar(r);
    if (x) aviso(x.sim ? 'Nas suas favoritas' : 'Fora das favoritas', { desfazer: x.desfazer });
  };
  const textos = ([['Dicas', info.dicas], ['Erros comuns', info.erros], ['Notas', info.notas], ['Utensílios', info.uten?.join(', ')]] as [string, string | undefined][]).filter((x): x is [string, string] => !!x[1]);
  const ligacoes = [...(info.foto ? [{ url: info.foto, foto: true }] : []), ...(info.links ?? []).map(url => ({ url, foto: false }))];
  const por = () => {
    const x = porNaLista(falta);
    aviso(x.n ? (x.n === 1 ? `Na lista: ${falta[0]!.titulo}` : `${x.n} itens na lista`) : 'Já estão na lista', x.n ? { desfazer: x.desfazer } : undefined);
  };
  return (
    <Tela titulo={r.title} voltar={['Cardápio da semana', '/compras/cardapio']} aba="compras">
      <View style={s.pilha}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.fichas}>
          <Pressable
            onPress={estrela}
            accessibilityRole="button"
            accessibilityState={{ selected: fav }}
            accessibilityLabel={fav ? 'Favorita. Tocar para tirar das suas favoritas' : 'Marcar como favorita'}
            style={({ pressed }) => [s.ficha, s.fichaComIcone, fav ? { backgroundColor: cores.acao, borderColor: cores.acao } : { borderColor: cores.borda }, pressed && { opacity: 0.7 }]}>
            <Star size={tam(16)} color={fav ? cores['acao-texto'] : cores['texto-suave']} fill={fav ? cores['acao-texto'] : 'transparent'} />
            <Text style={[s.fichaTexto, { color: fav ? cores['acao-texto'] : cores.texto }]}>{fav ? 'Favorita' : 'Favoritar'}</Text>
          </Pressable>
          {[r.servings ? n(r.servings, 'porção', 'porções') : null, r.minutes ? `${r.minutes} min` : null, r.kcal != null ? `${r.kcal} kcal a porção` : null, ...resumoDosDetalhes(info), ...(info.cat ?? []), r.private ? 'Só eu' : 'A casa'].filter(Boolean).map(t => (
            <View key={t} style={[s.ficha, { borderColor: cores.borda }]}>
              <Text style={[s.fichaTexto, { color: cores.texto }]}>{t}</Text>
            </View>
          ))}
        </ScrollView>

        <SecaoSeda titulo="O que vai" acao={{ titulo: 'Editar ›', aoTocar: () => setEditar(true), rotulo: 'Editar a receita' }}>
          <CartaoVidro>
            {r.items.map((l, i) => {
              const ing = lerIngrediente(l);
              const e = estados[i]!;
              const ii = info.ing?.[i];
              const base = ii?.rec ? dados.receitas.find(x => x.id === ii.rec) : undefined;
              const extra = [ing.qtd, ii?.opc ? 'se quiser' : '', ii?.nota ?? ''].filter(Boolean).join(' · ');
              return (
                <View key={`${i}-${l}`}>
                  {i ? <DivisorSeda /> : null}
                  <View style={s.item}>
                    <View style={s.texto}>
                      <Text style={[s.nome, { color: cores.texto }]}>{ing.titulo}</Text>
                      {extra ? <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{extra}</Text> : null}
                      {base ? (
                        <Pressable hitSlop={{ top: 12, bottom: 12 }} accessibilityRole="link" onPress={() => router.push({ pathname: '/compras/cardapio/[id]', params: { id: base.id } })}>
                          <Text style={[s.ligacao, { color: cores.texto }]}>{`Receita: ${base.title} ›`}</Text>
                        </Pressable>
                      ) : null}
                    </View>
                    {base ? null : (
                      <Pressable
                        onPress={() => (e === 'lista' ? null : setTrocados(t => (t.has(i) ? new Set([...t].filter(x => x !== i)) : new Set([...t, i]))))}
                        disabled={e === 'lista'}
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={`${ing.titulo}: ${TOM[e].texto}. ${e === 'lista' ? '' : `Tocar para marcar que ${e === 'falta' ? 'tem em casa' : 'falta'}`}`}>
                        <Pilula tom={TOM[e].tom}>{TOM[e].texto}</Pilula>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })}
            {falta.length ? (
              <View style={s.altoBotao}>
                <BotaoSeda titulo={falta.length === 1 ? 'Pôr na lista' : `Pôr os ${falta.length} na lista`} onPress={por} />
              </View>
            ) : null}
          </CartaoVidro>
        </SecaoSeda>

        {custo.total != null ? (
          <LinhaSeda icone={ChefHat} titulo="Quanto custa" detalhe="pelos últimos preços, sem o que vai às colheres" valor={`~${brl(custo.total)}${r.servings ? ` · ${brl(custo.total / r.servings)} a porção` : ''}`} />
        ) : custo.semPreco.length && custo.semPreco.length < r.items.length ? (
          <Text style={[s.nota, { color: cores['texto-suave'] }]}>{`Para ver quanto custa, falta o preço de: ${custo.semPreco.slice(0, 4).join(', ')}${custo.semPreco.length > 4 ? ' e mais' : ''}. Ele vem das compras registradas com preço.`}</Text>
        ) : null}

        <BotaoSeda titulo="Comi isto" contorno onPress={() => setComi(true)} rotulo="Comi isto: anotar as calorias no Calorias de hoje" />

        <CartaoVidro>
          {passos.length ? (
            <LinhaSeda icone={ListOrdered} titulo="Cozinhar passo a passo" detalhe={n(passos.length, 'passo', 'passos')} aoTocar={() => router.push({ pathname: '/compras/cardapio/passos/[id]', params: { id: r.id } })} />
          ) : (
            <LinhaSeda icone={Pencil} titulo="Escrever o passo a passo" detalhe="um passo por linha" aoTocar={() => setEditar(true)} />
          )}
          <DivisorSeda />
          <LinhaSeda icone={CalendarPlus} titulo="Pôr no cardápio" aoTocar={() => setNoDia(true)} />
          <DivisorSeda />
          <LinhaSeda icone={Plus} titulo="Pedir à Mya para trocar um ingrediente" aoTocar={() => mya.pedir(`Na receita "${r.title}", quero trocar um ingrediente. Pergunte qual e por quê, e mude a receita.`)} />
        </CartaoVidro>

        {textos.length || ligacoes.length ? (
          <SecaoSeda titulo="Dicas e notas">
            <CartaoVidro>
              {textos.map(([rot, t], i) => (
                <View key={rot}>
                  {i ? <DivisorSeda /> : null}
                  <View style={s.bloco}>
                    <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{rot}</Text>
                    <Text style={[s.detalhe, { color: cores.texto }]}>{t}</Text>
                  </View>
                </View>
              ))}
              {ligacoes.map((x, i) => (
                <View key={x.url}>
                  {i || textos.length ? <DivisorSeda /> : null}
                  <LinhaSeda icone={x.foto ? Foto : Link2} titulo={x.foto ? 'Ver a foto' : x.url.replace(/^https:\/\/(www\.)?/, '').split('/')[0]!} detalhe={x.foto ? undefined : 'abre no navegador'} aoTocar={() => abrir(x.url)} />
                </View>
              ))}
            </CartaoVidro>
          </SecaoSeda>
        ) : null}
      </View>
      <JanelaReceita aberta={editar} receita={r} aoFechar={() => setEditar(false)} />
      <JanelaComi aberta={comi} receita={r} aoFechar={() => setComi(false)} />
      <JanelaNoDia aberta={noDia} receita={r} aoFechar={() => setNoDia(false)} />
      {mya.janela}
    </Tela>
  );
}

/* pôr a receita num dia do cardápio */
function JanelaNoDia({ aberta, receita, aoFechar }: { aberta: boolean; receita: Receita; aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const aviso = useAviso();
  const { escolherPrato } = useCardapio();
  const hoje = hojeStr();
  const [meal, setMeal] = useState<TipoRefeicao>('jantar');
  return (
    <Janela aberta={aberta} titulo="Pôr no cardápio" aoFechar={aoFechar}>
      <PilulasEscolha<TipoRefeicao> rotulo="Refeição" opcoes={REFEICOES.map(([v, titulo]) => ({ v, titulo }))} valor={meal} aoEscolher={setMeal} />
      <View style={s.blocoJanela}>
        {diasDaSemana(hoje).map(d => {
          const ja = pratoDe(dados.pratos, d, meal);
          return (
            <LinhaSeda
              key={d}
              icone={CalendarPlus}
              titulo={nomeDoDia(d, hoje).replace(/^./, c => c.toUpperCase())}
              detalhe={ja ? `no lugar de ${ja.title}` : undefined}
              aoTocar={() => {
                const volta = escolherPrato(d, meal, { receita, cook: ja?.cook ?? eu, ja });
                if (!volta) return (aviso(TROCA_RECUSADA), aoFechar());
                aviso(`${receita.title} no ${NOME_REFEICAO[meal].toLowerCase()} de ${nomeDoDia(d, hoje)}`, { desfazer: volta });
                aoFechar();
              }}
            />
          );
        })}
      </View>
    </Janela>
  );
}

/* ======================= Comi isto ======================= */
const QUANTO: [string, string][] = [
  ['½ porção', '0.5'],
  ['1 porção', '1'],
  ['1½', '1.5'],
  ['2 porções', '2'],
];
const um = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
function JanelaComi({ aberta, receita, aoFechar }: { aberta: boolean; receita: Receita; aoFechar: () => void }) {
  const { cores } = useSeda();
  const router = useRouter();
  const aviso = useAviso();
  const ctx = useCtxHabitos();
  const { comiIsto, dieta } = useCardapio();
  const [q, setQ] = useState('1');
  const [gr, setGr] = useState('');
  const [kc, setKc] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const conta = useMemo(() => nutrientesDaReceita(receita.items, receita.servings), [receita.items, receita.servings]);
  const emGramas = q === 'g' && !!conta?.gramas;
  const k = receita.kcal ?? (kc.trim() ? Number(kc.replace(/\D/g, '')) : (conta?.porcao.k ?? null));
  const porcao: Macros | null = k != null ? { k, p: conta?.porcao.p ?? 0, c: conta?.porcao.c ?? 0, g: conta?.porcao.g ?? 0 } : null;
  const g = Number(gr.replace(/\D/g, ''));
  const vezes = emGramas ? (g > 0 ? g / conta!.gramas! : null) : Number(q);
  const comeu = porcao && vezes ? macrosDoQueComeu(porcao, vezes) : null;
  const temMacros = !!conta && (comeu?.p || comeu?.c || comeu?.g);
  const ja = dieta && ctx ? kcalDoDia(dieta, ctx, ctx.hoje) : 0;
  const anotar = () => {
    if (porcao == null || !(porcao.k > 0) || porcao.k > 5000) return setErro('Escreva as kcal de uma porção, de 1 a 5.000.');
    if (emGramas && !(g >= 1 && g <= 3000)) return setErro('Escreva quantos gramas comeu, de 1 a 3.000.');
    const r = comiIsto(receita.title, comeu!, emGramas ? g : Number(q), emGramas ? 'g' : 'un');
    if ('erro' in r) return setErro(r.erro === 'cheio' ? 'Hoje já tem 10 coisas fora do plano na dieta. Tire uma no Pessoal para anotar esta.' : 'Ligue a Dieta no Pessoal para contar as calorias.');
    aviso(`${receita.title}: ${comeu!.k.toLocaleString('pt-BR')} kcal no dia`, { desfazer: r.desfazer });
    aoFechar();
  };
  const opcoes = QUANTO.map(([titulo, v]) => ({ v, titulo })).concat(conta?.gramas ? [{ v: 'g', titulo: 'Em gramas' }] : []);
  return (
    <Janela aberta={aberta} titulo={`Comi ${receita.title.toLowerCase()}`} aoFechar={aoFechar}>
      {!dieta ? (
        <>
          <Texto tom="suave" className="mb-4">
            Para contar as calorias do dia, ligue a Dieta no Pessoal. Depois, é um toque aqui.
          </Texto>
          <Botao titulo="Ir para o Pessoal" onPress={() => (aoFechar(), router.push('/eu'))} />
        </>
      ) : (
        <>
          <PilulasEscolha<string> rotulo="Quanto" opcoes={opcoes} valor={q} aoEscolher={x => (setQ(x), setErro(null))} />
          {emGramas ? (
            <Campo
              rotulo={`Quantos gramas (1 porção tem uns ${conta!.gramas} g)`}
              value={gr}
              onChangeText={x => (setGr(x), setErro(null))}
              keyboardType="number-pad"
              placeholder={String(conta!.gramas)}
              erro={erro?.includes('gramas') ? erro : undefined}
            />
          ) : null}
          {receita.kcal == null && !conta ? (
            <Campo rotulo="kcal de uma porção" value={kc} onChangeText={x => (setKc(x), setErro(null))} keyboardType="number-pad" placeholder="500" erro={erro?.includes('kcal') ? erro : undefined} />
          ) : null}
          {comeu ? (
            <CartaoVidro>
              <View style={s.linhaEntre}>
                <Text style={[s.nome, { color: cores.texto }]}>Calorias de hoje</Text>
                <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{`${ja.toLocaleString('pt-BR')} comidas`}</Text>
              </View>
              <Text style={[s.frase, { color: cores.texto }]}>{`+${comeu.k.toLocaleString('pt-BR')} kcal: fica ${(ja + comeu.k).toLocaleString('pt-BR')} hoje`}</Text>
              {temMacros ? (
                <View style={s.macros}>
                  {(
                    [
                      ['Proteína', comeu.p],
                      ['Carboidrato', comeu.c],
                      ['Gordura', comeu.g],
                    ] as const
                  ).map(([n, v]) => (
                    <View key={n} style={s.macro}>
                      <Text style={[s.nome, { color: cores.texto }]}>{`${um(v)} g`}</Text>
                      <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{n}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
              {temMacros && conta!.fora.length ? (
                <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{`Sem contar: ${conta!.fora.slice(0, 3).join(', ').toLowerCase()}${conta!.fora.length > 3 ? '…' : ''}.`}</Text>
              ) : null}
            </CartaoVidro>
          ) : null}
          {erro && !erro.includes('gramas') && !(receita.kcal == null && !conta && erro.includes('kcal')) ? <Texto tom="atrasado" className="mt-2">{erro}</Texto> : null}
          <View style={s.altoBotao}>
            <Botao titulo="Anotar no Calorias de hoje" onPress={anotar} />
          </View>
        </>
      )}
    </Janela>
  );
}

/* ======================= o passo a passo ======================= */
export function PaginaPassos({ id }: { id: string }) {
  const { cores } = useSeda();
  const router = useRouter();
  const aviso = useAviso();
  const { dados } = useDados();
  const r = dados.receitas.find(x => x.id === id) ?? null;
  const passos = passosDe(r?.steps);
  const [i, setI] = useState(0);
  const [verItens, setVerItens] = useState(false);
  const [fim, setFim] = useState<number | null>(null); // quando o cronômetro do passo acaba (ms)
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    if (fim == null) return;
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [fim]);
  const resta = fim == null ? null : Math.max(0, Math.round((fim - agora) / 1000));
  useEffect(() => {
    if (resta === 0) {
      setFim(null);
      aviso('Acabou o tempo deste passo');
    }
  }, [resta, aviso]);
  if (!r || !passos.length)
    return (
      <Tela titulo="Passo a passo" voltar={['Receita', '/compras/cardapio']} aba="compras">
        <Vazio icone={ListOrdered} titulo="Sem passo a passo" texto="Esta receita ainda não tem o como fazer. Escreva em Editar, na receita." />
      </Tela>
    );
  const passo = passos[Math.min(i, passos.length - 1)]!;
  const pi = casadaParaVer(r).pas?.[Math.min(i, passos.length - 1)];
  const min = pi?.min ?? minutosDoPasso(passo);
  const detalhe = pi ? detalheDoPasso(pi) : '';
  const ultimo = i >= passos.length - 1;
  const ir = (j: number) => (setFim(null), setI(Math.max(0, Math.min(passos.length - 1, j))));
  return (
    <Tela titulo={r.title} voltar={[r.title, `/compras/cardapio/${r.id}` as never]} aba="compras">
      <View style={s.pilha}>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]} accessibilityLiveRegion="polite">{`Passo ${i + 1} de ${passos.length}`}</Text>
        <BarraDaSemana cheios={passos.map((_, j) => j <= i)} hoje={-1} />
        <CartaoVidro>
          <Text style={[s.passo, { color: cores.texto }]}>{passo}</Text>
          {detalhe ? <Text style={[s.detalhe, s.itemPasso, { color: cores['texto-suave'] }]}>{detalhe}</Text> : null}
          {pi?.tec ? <Text style={[s.detalhe, s.itemPasso, { color: cores.texto }]}>{`Como: ${pi.tec}`}</Text> : null}
          {pi?.ponto ? <Text style={[s.detalhe, s.itemPasso, { color: cores.texto }]}>{`Está pronto quando: ${pi.ponto}`}</Text> : null}
          {pi?.dica ? <Text style={[s.detalhe, s.itemPasso, { color: cores.texto }]}>{`Dica: ${pi.dica}`}</Text> : null}
          {min ? (
            <View style={s.altoBotao}>
              {resta != null ? (
                <BotaoSeda titulo={`Faltam ${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')} · Parar`} contorno onPress={() => setFim(null)} />
              ) : (
                <BotaoSeda titulo={`Marcar ${min} min`} contorno onPress={() => (setAgora(Date.now()), setFim(Date.now() + min * 60000))} />
              )}
            </View>
          ) : null}
        </CartaoVidro>
        <View style={s.duplo}>
          <View style={s.metade}>
            <BotaoSeda titulo="Voltar" contorno disabled={i === 0} onPress={() => ir(i - 1)} />
          </View>
          <View style={s.metade}>
            <BotaoSeda
              titulo={ultimo ? 'Pronto' : 'Próximo'}
              onPress={() => (ultimo ? (aviso('Bom apetite!'), router.replace({ pathname: '/compras/cardapio/[id]', params: { id: r.id } })) : ir(i + 1))}
            />
          </View>
        </View>
        <CartaoVidro>
          <LinhaRecolhida titulo="O que vai" detalhe={n(r.items.length, 'item', 'itens')} aberta={verItens} aoTocar={() => setVerItens(v => !v)} />
          {verItens
            ? r.items.map((l, j) => (
                <Text key={`${j}-${l}`} style={[s.detalhe, s.itemPasso, { color: cores.texto }]}>
                  {l}
                </Text>
              ))
            : null}
        </CartaoVidro>
      </View>
    </Tela>
  );
}

/* a linha de Compras › Mais do mercado: o prato de hoje e quantos itens faltam para a semana */
/* o cardápio de hoje para o bloco de Compras e a linha do Hoje (DEC-M-240): o prato da refeição que vem e o que falta da semana */
export function usePratoDeHoje(): { prato: string | null; falta: number; temReceitas: boolean } {
  const { dados } = useDados();
  const casa = useSabeDaCasa();
  return useMemo(() => {
    const hoje = hojeStr();
    const p = pratoDe(dados.pratos, hoje, 'jantar') ?? pratoDe(dados.pratos, hoje, 'almoco');
    return { prato: p ? p.title : null, falta: faltaDaSemana(dados.pratos, dados.receitas, hoje, casa).length, temReceitas: dados.receitas.length > 0 };
  }, [dados.pratos, dados.receitas, casa]);
}

export function useResumoDoCardapio() {
  const { dados } = useDados();
  const casa = useSabeDaCasa();
  return useMemo(() => {
    const hoje = hojeStr();
    const p = pratoDe(dados.pratos, hoje, 'jantar') ?? pratoDe(dados.pratos, hoje, 'almoco');
    const falta = faltaDaSemana(dados.pratos, dados.receitas, hoje, casa).length;
    const partes = [p ? `hoje: ${p.title.toLowerCase()}` : '', falta ? `faltam ${n(falta, 'item', 'itens')}` : ''].filter(Boolean);
    return partes.length ? partes.join(' · ') : dados.receitas.length ? 'escolha o que vão comer' : 'receitas e o que vão comer na semana';
  }, [dados.pratos, dados.receitas, casa]);
}


/* o prato de hoje no Hoje (Gus 13/12/2026, print receitas-no-hoje aprovado, DEC-M-169): o cardápio mora em Compras, mas o dia de
   cozinhar é do Hoje. Uma linha por refeição escolhida para hoje, para todos da casa: a hora (a da dieta ou HORA_DA_REFEICAO),
   "Jantar" e, embaixo, o prato e quantos itens faltam; quem faz vai no rosto (com a refeição da dieta de mesmo nome, uma linha só); o check marca que já comeram (o mesmo do cardápio, com Desfazer) e a linha sai do Hoje (não entra nas feitas, que contam o Seu
   dia); o toque abre a receita. Sem prato, nada aparece. */
export function useCardapioDeHoje() {
  const { dados, eu } = useDados();
  const casa = useSabeDaCasa();
  const { nome, n12 } = useMoradores();
  const { mudarPrato, porNaLista } = useCardapio();
  const aviso = useAviso();
  const router = useRouter();
  const hoje = hojeStr();
  const pratos = useMemo(() => pratosDeHoje(dados.pratos, hoje), [dados.pratos, hoje]);
  /* junto com a refeição da dieta de mesmo nome: a hora dela na coluna e o check marca as duas (juntarComADieta) */
  const linha = (p: Prato, junto?: { coluna: { semana: string; dia: string }; aoMarcar: () => void }) => {
    const r = p.recipe_id ? dados.receitas.find(x => x.id === p.recipe_id) : null;
    const faltam = r && !p.eaten ? faltaDaReceita(r, casa) : [];
    const falta = faltam.length;
    const quem = p.cook ? nome(p.cook) : '';
    return (
      <LinhaAgenda
        key={`prato:${p.id}`}
        semana={(junto?.coluna ?? colunaDaHora(HORA_DA_REFEICAO[p.meal])).semana}
        dia={(junto?.coluna ?? colunaDaHora(HORA_DA_REFEICAO[p.meal])).dia}
        categoria="cat-compras"
        nome={NOME_REFEICAO[p.meal]}
        detalhe={[p.title, falta ? `faltam ${n(falta, 'item', 'itens')}` : ''].filter(Boolean).join(' · ')}
        detalheCurto
        setor={SETORES.Compras}
        /* o Hoje executa (DEC-M-240): o que falta da receita vai para a lista com um toque */
        pilula={falta ? { titulo: 'Pôr na lista', rotulo: `Pôr na lista o que falta para ${p.title}`, aoTocar: () => {
          const x = porNaLista(faltam);
          aviso(x.n ? (x.n === 1 ? `Na lista: ${faltam[0]!.titulo}` : `${x.n} itens na lista`) : 'Já estão na lista', x.n ? { desfazer: x.desfazer } : undefined);
        } } : undefined}
        morador={p.cook ? { iniciais: iniciais(quem === 'Você' ? (dados.membros.find(m => m.user_id === eu)?.display_name ?? 'Você') : quem), n: n12(p.cook) } : undefined}
        feito={p.eaten}
        aoMarcar={
          junto?.aoMarcar ??
          (() => {
            const volta = mudarPrato(p, { eaten: !p.eaten });
            aviso(p.eaten ? 'Voltou para o cardápio' : `${p.title}: comeram`, { desfazer: volta });
          })
        }
        aoTocar={() => (r ? router.push({ pathname: '/compras/cardapio/[id]', params: { id: r.id } }) : router.push('/compras/cardapio'))}
        rotuloTocar={r ? `Abrir a receita ${r.title}` : 'Abrir o cardápio da semana'}
      />
    );
  };
  /* marcar que comeram, sem aviso: quem junta com a dieta mostra um aviso só, com o Desfazer das duas */
  const comer = (p: Prato) => mudarPrato(p, { eaten: true });
  return { pendentes: pratos.filter(p => !p.eaten), linha, comer };
}

const s = StyleSheet.create({
  pilha: { gap: ESPACO_SEDA[5] },
  pilhaCurta: { gap: ESPACO_SEDA[3] },
  fichaComIcone: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  bloco: { paddingVertical: ESPACO_SEDA[3], gap: ESPACO_SEDA[1] },
  ligacao: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.media, textDecorationLine: 'underline' },
  sub: { fontSize: tam(15), fontFamily: FONTE.regular, marginTop: -ESPACO_SEDA[3] },
  rotulo: ROTULO_DO_CARTAO,
  linhaBase: { flexDirection: 'row', alignItems: 'baseline', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[1] },
  grande: { fontSize: tam(34), lineHeight: tam(40), fontFamily: FONTE.media, letterSpacing: -0.6 },
  frase: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[3] },
  altoBotao: { marginTop: ESPACO_SEDA[4] },
  segmentos: { flexDirection: 'row', gap: 4, marginTop: ESPACO_SEDA[3] },
  segmento: { flex: 1, height: 6, borderRadius: 3 },
  mya: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque, paddingHorizontal: ESPACO_SEDA[4], paddingVertical: ESPACO_SEDA[3], borderRadius: RAIO_SEDA.campo },
  myaTexto: { flex: 1, fontSize: tam(15), lineHeight: tam(20), fontFamily: FONTE.regular },
  blocoJanela: { marginBottom: ESPACO_SEDA[4] },
  fichas: { gap: ESPACO_SEDA[2] },
  ficha: { minHeight: 36, justifyContent: 'center', paddingHorizontal: ESPACO_SEDA[4], borderRadius: RAIO_SEDA.pilula, borderWidth: 1 },
  fichaTexto: { fontSize: tam(14), fontFamily: FONTE.regular },
  item: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque, paddingVertical: tam(8) },
  texto: { flex: 1, justifyContent: 'center' },
  nome: { fontSize: tam(16), fontFamily: FONTE.media },
  detalhe: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular },
  nota: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular },
  linhaEntre: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: ESPACO_SEDA[3] },
  macros: { flexDirection: 'row', gap: ESPACO_SEDA[4], marginTop: ESPACO_SEDA[3] },
  macro: { flex: 1 },
  passo: { fontSize: tam(24), lineHeight: tam(32), fontFamily: FONTE.regular },
  duplo: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  metade: { flex: 1 },
  itemPasso: { paddingVertical: ESPACO_SEDA[1] },
});
