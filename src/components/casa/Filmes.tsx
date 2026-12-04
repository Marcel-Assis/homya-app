/* Casa › Para assistir (era Filmes; Gus 10/11: serve para filme, série, anime, teatro), uma página (Gus, 25/10): o campo "Anotar" no topo
   (o nome, e o ano opcional no fim), Na fila | Histórico. As chaves e a rota continuam "filmes".
   Na fila: os pedidos que esperam a sua resposta (vou / não vou, assistiram?), as sessões marcadas e o resto. Histórico: os
   assistidos por mês, com a média da casa e a sua nota (1 a 5 estrelas), e no fim o acompanhamento (filmes por mês, gênero e notas,
   do Plus; no Grátis, o mês atual). O filme é uma página dele (/casa/filme/[id]): a sessão e quem assistiu abrem numa janela. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Calendar, Check, Clapperboard, Film, Star, Tag, User } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { CampoAnotar } from '@/components/compras/CampoAnotar';
import { LinhaPlus, PreviaPlus, useTravas } from '@/components/eu/Plus';
import { Barras, Bloco, Blocos, Botao, Escolha, Grupo, Icone, Janela, Linha, LinhaChave, AbasSeda, Segmentado, Texto, Vazio, useAberta, useAviso, Divisoria } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { useFilmes } from '@/dados/filmes';
import {
  DEPOIS_DA_SESSAO,
  GENEROS,
  TIPOS,
  nomeDoTipo,
  type TipoDoFilme,
  listaDeFilmes,
  media,
  minhaParte,
  pessoasDo,
  quando,
  quemVai,
  quemViu,
  resumoDosFilmes,
  textoDaMedia,
  instanteDaSessao,
  type Filme,
} from '@/dados/regras/filmes';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { curto, hojeStr, nomeMes, ymd } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';
import { LinhasDiaHora } from './Quando';

/* Casa › Para assistir, a página (Gus, 25/10): o campo de anotar, Na fila | Histórico e, no fim do Histórico, o acompanhamento */
export function PaginaFilmes() {
  const router = useRouter();
  return (
    <Tela titulo="Para assistir" voltar={['Casa', '/casa']} aba="casa">
      <Lista abrir={(id, sec) => router.push({ pathname: '/casa/filme/[id]', params: sec ? { id, sec } : { id } })} />
    </Tela>
  );
}

/* o filme, numa página só dele: a sessão ou as notas, e Excluir no fim; sec: "quando" já abre a sessão (Remarcar) */
export function PaginaDoFilme() {
  const { id, sec } = useLocalSearchParams<{ id: string; sec?: string }>();
  const router = useRouter();
  const { filmes } = useFilmes();
  const [janela, setJanela] = useState<'quando' | 'quem' | null>(null);
  useEffect(() => {
    if (sec === 'quando') setJanela('quando');
  }, [id, sec]);
  const m = filmes.find(x => x.id === id);
  const sair = () => (router.canGoBack() ? router.back() : router.navigate('/casa/filmes'));
  return (
    <Tela titulo={m?.title ?? 'Para assistir'} voltar={['Para assistir', '/casa/filmes']} aba="casa">
      {!m ? (
        <Vazio icone={Film} titulo="Tirado da lista" texto="Volte para o Para assistir: este saiu da lista da casa." />
      ) : (
        <>
          <PaginaFilme m={m} ir={setJanela} aoSair={sair} />
          <Janela aberta={janela === 'quando'} titulo="Sessão" aoFechar={() => setJanela(null)}>
            {janela === 'quando' ? <Sessao m={m} aoPronto={() => setJanela(null)} /> : null}
          </Janela>
          <Janela aberta={janela === 'quem'} titulo="Quem assistiu" aoFechar={() => setJanela(null)}>
            {janela === 'quem' ? <QuemAssistiu m={m} /> : null}
          </Janela>
        </>
      )}
    </Tela>
  );
}

/* ---------- a lista ---------- */
function Lista({ abrir }: { abrir: (id: string, sec?: 'quando') => void }) {
  const { filmes, pessoas, eu, adicionar, minha, visto } = useFilmes();
  const { dados } = useDados();
  const aviso = useAviso();
  const [tipo, setTipo] = useState<'want' | 'seen'>('want');
  const { histDesde } = useTravas();
  const solo = dados.membros.length < 2;
  const L = useMemo(() => (eu ? listaDeFilmes(filmes, pessoas, eu, solo, Date.now(), histDesde) : null), [filmes, pessoas, eu, solo, histDesde]);
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(x => x.user_id === u)?.display_name ?? 'Alguém'));
  if (!L || !eu) return null;
  const ver = tipo;
  /* em Na fila, entra para assistir; no Histórico, entra assistido hoje e abre para a sua nota */
  const anotar = (t: string) => {
    const r = adicionar(t, { visto: ver === 'seen' });
    if (r.ja) {
      aviso(`${r.ja.title} já está na ${solo ? 'sua lista' : 'lista da casa'}`);
      abrir(r.ja.id);
    } else if (r.m && ver === 'seen') {
      aviso(`${r.m.title} no histórico`, { desfazer: r.desfazer });
      abrir(r.m.id);
    } else if (r.m) aviso(`${r.m.title} na fila`, { desfazer: r.desfazer });
  };
  return (
    <>
      <View className="mb-5">
        <AbasSeda
          rotulo="Para assistir"
          opcoes={[
            ['want', 'Na fila'],
            ['seen', 'Histórico'],
          ]}
          valor={ver}
          aoMudar={setTipo}
        />
      </View>
      <CampoAnotar
        placeholder={ver === 'seen' ? (solo ? 'Anotar o que você assistiu' : 'Anotar o que vocês assistiram') : 'Anotar o que quer assistir'}
        rotulo={ver === 'seen' ? 'Anotar o que já assistiu' : 'Anotar para assistir'}
        aoAnotar={anotar}
      />
      {ver === 'seen' ? (
        !L.nVistos ? (
          <Vazio
            icone={Star}
            titulo="Nada no histórico"
            texto={solo ? 'Anote o que você assistiu e dê a sua nota.' : 'Anote o que vocês assistiram: cada um dá a sua nota, de 1 a 5 estrelas.'}
          />
        ) : (
          <>
            {L.historico.map(([mes, xs]) => (
              <Grupo key={mes} rotulo={mes}>
                {xs.map(m => (
                  <LinhaFilme key={m.id} m={m} solo={solo} aoAbrir={() => abrir(m.id)} />
                ))}
              </Grupo>
            ))}
            {/* no Grátis, o mês atual; o que veio antes fica no Plus, no lugar */}
            {L.antigos ? <LinhaPlus titulo={`${L.antigos} ${L.antigos === 1 ? 'assistido' : 'assistidos'} antes`} motivo={FRASE_HISTORICO} /> : null}
            <Acompanhamento solo={solo} />
          </>
        )
      ) : !L.nQuerem && !L.assistiram.length ? (
        <Vazio
          icone={L.nVistos ? Check : Film}
          titulo={L.nVistos ? 'Tudo assistido' : 'Nada na fila ainda'}
          texto={solo ? 'Anote o próximo filme, série, anime ou peça que você quer ver.' : 'Anote o filme, a série, o anime ou a peça que a casa quer ver. Quem mora com você vê na hora.'}
        />
      ) : (
        <>
          {L.responder.length || L.assistiram.length ? (
            <Grupo rotulo="Para você responder">
              {L.responder.map(m => {
                const vao = quemVai(m, pessoas);
                return (
                  <Pedido
                    key={m.id}
                    icone={Calendar}
                    texto={`${m.title} · ${quando(m.session_at as string)}`}
                    sub={vao.length ? `${vao.map(nome).join(', ')} ${vao.length === 1 ? 'vai' : 'vão'}` : undefined}
                    sim={['Vou', () => (minha(m, { going: true }), aviso(`Você vai: ${m.title}`))]}
                    nao={['Não vou', () => (minha(m, { going: false }), aviso('Avisado: você não vai desta vez'))]}
                  />
                );
              })}
              {L.assistiram.map(m => (
                <Pedido
                  key={m.id}
                  icone={Film}
                  texto={`${solo ? 'Você assistiu' : 'Vocês assistiram'} ${m.title}?`}
                  sim={[solo ? 'Assisti' : 'Assistimos', () => aviso(`${m.title} no histórico`, { desfazer: visto(m) })]}
                  nao={['Remarcar', () => abrir(m.id, 'quando')]}
                />
              ))}
            </Grupo>
          ) : null}
          {L.marcadas.length ? (
            <Grupo rotulo="Sessões marcadas">
              {L.marcadas.map(m => (
                <LinhaFilme key={m.id} m={m} solo={solo} aoAbrir={() => abrir(m.id)} />
              ))}
            </Grupo>
          ) : null}
          {L.resto.length ? (
            <Grupo rotulo="Sem sessão marcada">
              {L.resto.map(m => (
                <LinhaFilme key={m.id} m={m} solo={solo} aoAbrir={() => abrir(m.id)} />
              ))}
            </Grupo>
          ) : null}
        </>
      )}
    </>
  );
}
/* o fim do Histórico (do Plus): assistidos por mês, o gênero mais visto e a nota que cada um costuma dar */
function Acompanhamento({ solo }: { solo: boolean }) {
  const { filmes, pessoas, eu } = useFilmes();
  const { dados } = useDados();
  const R = useMemo(() => resumoDosFilmes(filmes, pessoas), [filmes, pessoas]);
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(x => x.user_id === u)?.display_name ?? 'Alguém'));
  const mes = (k: string) => (n => n[0].toUpperCase() + n.slice(1, 3))(nomeMes(k));
  return (
    <PreviaPlus titulo="Assistidos por mês, gênero e notas" motivo="Os gráficos do Para assistir são do Homya Plus." altura={420}>
      <Blocos>
        <Bloco className="w-[48.25%]" rotulo="No ano" valor={String(R.noAno)} detalhe={R.noAno === 1 ? 'assistido' : 'assistidos'} />
        <Bloco className="w-[48.25%]" quente rotulo="Gênero" valor={R.genero ?? '–'} detalhe="o mais visto" />
      </Blocos>
      <Grupo brilho rotulo="Assistidos por mês">
        <View className="px-4 py-3">
          <Barras
            itens={R.porMes.map(x => ({ rotulo: mes(x.mes), v: x.n, dica: `${mes(x.mes)} de ${x.mes.slice(0, 4)}: ${x.n} ${x.n === 1 ? 'assistido' : 'assistidos'}` }))}
            media={R.porMes.reduce((a, x) => a + x.n, 0) / R.porMes.length}
            rotulo="Assistidos por mês nos últimos 6 meses"
          />
        </View>
      </Grupo>
      {!solo && R.porPessoa.length > 1 ? (
        <Grupo rotulo="Quem dá a nota mais alta">
          {R.porPessoa.map(x => (
            <Linha key={x.u} titulo={nome(x.u)} valor={`★ ${textoDaMedia(x.media)}`} detalhe={`${x.n} ${x.n === 1 ? 'nota' : 'notas'}`} />
          ))}
        </Grupo>
      ) : null}
    </PreviaPlus>
  );
}
function Pedido({ icone, texto, sub, sim, nao }: { icone: typeof Film; texto: string; sub?: string; sim: [string, () => void]; nao: [string, () => void] }) {
  return (
    <View className="gap-3 px-4 py-3">
      <View className="flex-row gap-3">
        <Icone icone={icone} tamanho={20} cor="destaque" />
        <View className="flex-1">
          <Texto>{texto}</Texto>
          {sub ? (
            <Texto estilo="detalhe" tom="suave">
              {sub}
            </Texto>
          ) : null}
        </View>
      </View>
      <View className="flex-row gap-2">
        <Botao pequeno titulo={sim[0]} className="flex-1" onPress={sim[1]} />
        <Botao pequeno tipo="contorno" titulo={nao[0]} className="flex-1" onPress={nao[1]} />
      </View>
    </View>
  );
}
/* círculo (assistimos / voltar para a fila) · nome · um detalhe (no Histórico, a média da casa e a sua nota; em Na fila, dois de: o tipo (se não é filme), o ano e o gênero) */
function LinhaFilme({ m, solo, aoAbrir }: { m: Filme; solo: boolean; aoAbrir: () => void }) {
  const { pessoas, eu, visto, naoVisto } = useFilmes();
  const aviso = useAviso();
  const visto_ = !!m.watched_on,
    me = eu ? minhaParte(m, pessoas, eu) : null,
    med = media(m, pessoas);
  const det = visto_
    ? [med && !solo ? `★ ${textoDaMedia(med)} da casa` : '', me?.rating ? (solo ? `★ ${me.rating}` : `sua nota ${me.rating}`) : eu && quemViu(m, pessoas).includes(eu) ? 'sem sua nota' : '']
    : m.session_at
      ? [quando(m.session_at), solo ? '' : (n => (n ? `${n} ${n === 1 ? 'vai' : 'vão'}` : 'ninguém confirmou'))(quemVai(m, pessoas).length)]
      : [nomeDoTipo(m), m.year ? String(m.year) : '', m.genres[0] || ''].filter(Boolean).slice(0, 2);
  const tocar = () => (visto_ ? aviso(`${m.title} de volta na fila`, { desfazer: naoVisto(m) }) : aviso(`${m.title} no histórico`, { desfazer: visto(m) }));
  return (
    <View className="min-h-toque flex-row items-center gap-1 py-2 pl-2 pr-4">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={visto_ ? `Voltar ${m.title} para a fila` : `${solo ? 'Já assisti' : 'Já assistimos'} ${m.title}`}
        onPress={tocar}
        className="h-11 w-11 items-center justify-center">
        <View className={visto_ ? 'h-6 w-6 items-center justify-center rounded-full bg-success' : 'h-6 w-6 rounded-full border-2 border-input'}>
          {visto_ ? <Icone icone={Check} tamanho={14} cor="capa-texto" /> : null}
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Abrir ${m.title}`} onPress={aoAbrir} className="flex-1 flex-row items-center gap-3 active:opacity-70">
        <View className="flex-1">
          <Texto numberOfLines={2}>
            {m.title}
          </Texto>
          {det.filter(Boolean).length ? (
            <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
              {det.filter(Boolean).join(' · ')}
            </Texto>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}

/* ---------- o filme ---------- */
function Estrelas({ valor, aoTocar }: { valor: number; aoTocar: (v: number) => void }) {
  const { cores } = useTema();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Sua nota" className="flex-row">
      {[1, 2, 3, 4, 5].map(n => (
        <Pressable
          key={n}
          accessibilityRole="radio"
          accessibilityState={{ selected: valor === n }}
          accessibilityLabel={`${n} estrela${n > 1 ? 's' : ''}`}
          onPress={() => aoTocar(n)}
          className="h-12 w-12 items-center justify-center">
          <Star size={30} strokeWidth={2} color={valor >= n ? cores['grafico-2'] : cores['muted-foreground']} fill={valor >= n ? cores['grafico-2'] : 'transparent'} />
        </Pressable>
      ))}
    </View>
  );
}
function PaginaFilme({ m, ir, aoSair }: { m: Filme; ir: (s: 'quando' | 'quem') => void; aoSair: () => void }) {
  const { pessoas, eu, minha, nota, visto, naoVisto, excluir, genero, tipo } = useFilmes();
  const lin = useAberta();
  const { dados } = useDados();
  const aviso = useAviso();
  if (!eu) return null;
  const solo = dados.membros.length < 2,
    visto_ = !!m.watched_on,
    me = minhaParte(m, pessoas, eu),
    med = media(m, pessoas),
    vao = quemVai(m, pessoas);
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(x => x.user_id === u)?.display_name ?? 'Alguém'));
  const info = [nomeDoTipo(m), m.year, m.genres[0], m.watched_on ? `assistido em ${curto(String(m.watched_on).slice(0, 10))}` : ''].filter(Boolean).join(' · ');
  const atrasada = !!m.session_at && Date.parse(m.session_at) <= Date.now() - DEPOIS_DA_SESSAO;
  const outros = quemViu(m, pessoas).filter(u => u !== eu);
  return (
    <>
      <View className="-mt-3 mb-5 gap-1">
        {info ? (
          <Texto estilo="detalhe" tom="suave">
            {info}
          </Texto>
        ) : null}
        {med && !solo ? <Texto estilo="detalhe">{`★ ${textoDaMedia(med)} · média da casa`}</Texto> : null}
      </View>
      {!visto_ ? (
        <>
          <Grupo rotulo="Sessão">
            <Linha icone={Calendar} titulo="Quando" valor={m.session_at ? quando(m.session_at) : 'Marcar'} aoTocar={() => ir('quando')} />
            <LinhaTipo m={m} tipo={tipo} lin={lin} />
            <LinhaGenero m={m} genero={genero} lin={lin} />
          </Grupo>
          {atrasada ? (
            <Texto estilo="detalhe" tom="atrasado" className="-mt-4 mb-5 px-4">
              A sessão já passou: marque como assistido ou remarque.
            </Texto>
          ) : null}
          {m.session_at && !solo ? (
            <View className="mb-6">
              <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
                Você vai?
              </Texto>
              <Segmentado
                rotulo="Você vai?"
                opcoes={[
                  ['1', 'Vou'],
                  ['0', 'Não vou'],
                ]}
                valor={me?.going == null ? ('' as '1') : me.going ? '1' : '0'}
                aoMudar={v => minha(m, { going: v === '1' })}
              />
              <Texto estilo="detalhe" tom="suave" className="mt-2 px-2">
                {vao.length ? `${vao.map(nome).join(', ')} ${vao.length === 1 ? 'vai' : 'vão'}.` : 'Ninguém confirmou ainda.'}
              </Texto>
            </View>
          ) : null}
          <Botao titulo={solo ? 'Já assisti' : 'Já assistimos'} className="mb-3" onPress={() => aviso(`${m.title} no histórico`, { desfazer: visto(m) })} />
        </>
      ) : (
        <>
          <Divisoria titulo="Sua nota" />
          <View className="mb-6 px-2">
            <Estrelas
              valor={me?.rating ?? 0}
              aoTocar={v => {
                const r = nota(m, v);
                if (r) aviso(`Sua nota: ${r} estrela${r > 1 ? 's' : ''}`);
              }}
            />
          </View>
          {outros.length ? (
            <Grupo rotulo="Notas da casa">
              {outros.map(u => {
                const r = pessoasDo(m, pessoas).find(p => p.user_id === u)?.rating,
                  mb = dados.membros.find(x => x.user_id === u);
                return (
                  <View key={u} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
                    <Avatar nome={mb?.display_name ?? '?'} tamanho={28} foto={mb?.photo} emoji={mb?.avatar} />
                    <Texto className="flex-1">{nome(u)}</Texto>
                    <Texto estilo="detalhe" tom="suave">
                      {r ? `★ ${r}` : 'sem nota'}
                    </Texto>
                  </View>
                );
              })}
            </Grupo>
          ) : null}
          <Grupo>
            {!solo ? <Linha icone={User} titulo="Quem assistiu" valor={String((m.watched_by || []).length || 1)} aoTocar={() => ir('quem')} /> : null}
            <LinhaTipo m={m} tipo={tipo} lin={lin} />
            <LinhaGenero m={m} genero={genero} lin={lin} />
          </Grupo>
          <Botao tipo="contorno" titulo="Voltar para a fila" className="mb-3" onPress={() => aviso(`${m.title} de volta na fila`, { desfazer: naoVisto(m) })} />
        </>
      )}
      {m.created_by === eu ? (
        <Botao
          tipo="perigo"
          titulo="Excluir da lista"
          onPress={() => {
            aviso(`${m.title} excluído`, { desfazer: excluir(m) });
            aoSair();
          }}
        />
      ) : null}
    </>
  );
}

function Sessao({ m, aoPronto }: { m: Filme; aoPronto: () => void }) {
  const { sessao, semSessao } = useFilmes();
  const { dados } = useDados();
  const aviso = useAviso();
  const at = m.session_at ? new Date(m.session_at) : null;
  const [dia, setDia] = useState(at && at.getTime() > Date.now() ? ymd(at) : hojeStr());
  const [hora, setHora] = useState(at ? `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}` : '20:00');
  const [erro, setErro] = useState<string | null>(null);
  const solo = dados.membros.length < 2;
  const lin = useAberta();
  const ok = () => {
    const [iso, e] = instanteDaSessao(dia, hora, solo);
    if (e || !iso) return setErro(e);
    sessao(m, iso);
    aviso(`${m.session_at ? 'Sessão mudou' : 'Sessão marcada'}: ${quando(iso)}`);
    aoPronto();
  };
  return (
    <>
      <Grupo nota={solo ? undefined : 'Quem mora com você recebe o pedido para responder se vai.'}>
        <LinhasDiaHora
          dia={dia}
          hora={hora}
          horas={['19:00', '20:00', '21:00', '22:00']}
          aoDia={d => (setDia(d), setErro(null))}
          aoHora={h => (setHora(h), setErro(null))}
          erro={erro}
          aberta={lin.aberta}
          aoAbrir={k => lin.setAberta(k)}
        />
      </Grupo>
      <Botao titulo={m.session_at ? 'Salvar sessão' : 'Marcar sessão'} className="mb-3" onPress={ok} />
      {m.session_at ? (
        <Botao
          tipo="perigo"
          titulo="Desmarcar sessão"
          onPress={() => {
            aviso('Sessão desmarcada', { desfazer: semSessao(m) });
            aoPronto();
          }}
        />
      ) : null}
    </>
  );
}
function QuemAssistiu({ m }: { m: Filme }) {
  const { eu, quemViu: trocar } = useFilmes();
  const { dados } = useDados();
  return (
    <Grupo nota="Quem dá nota entra sozinho.">
      {dados.membros.map(u => (
        <LinhaChave key={u.user_id} titulo={u.user_id === eu ? 'Você' : u.display_name} ligado={(m.watched_by || []).includes(u.user_id)} aoMudar={() => trocar(m, u.user_id)} />
      ))}
    </Grupo>
  );
}
/* o tipo (Filme, Série, Novela, Anime, Desenho, Teatro, Show, Outro) em linha, como o gênero; sem tipo, mostra Filme */
function LinhaTipo({ m, tipo, lin }: { m: Filme; tipo: (m: Filme, k: TipoDoFilme) => void; lin: ReturnType<typeof useAberta> }) {
  return (
    <Escolha
      titulo="Tipo"
      icone={Clapperboard}
      opcoes={TIPOS}
      valor={m.kind ?? 'filme'}
      aoEscolher={k => {
        tipo(m, k as TipoDoFilme);
        lin.fechar();
      }}
      aberta={lin.aberta === 'tipo'}
      aoAbrir={() => lin.abrir('tipo')}
    />
  );
}
/* o gênero em linha, como nos Ajustes do iPhone: o toque abre as opções ali mesmo, com o ✓ */
function LinhaGenero({ m, genero, lin }: { m: Filme; genero: (m: Filme, g: string) => void; lin: ReturnType<typeof useAberta> }) {
  return (
    <Escolha
      titulo="Gênero"
      icone={Tag}
      opcoes={GENEROS.map(g => [g, g] as [string, string])}
      valor={m.genres[0] || null}
      aoEscolher={g => {
        genero(m, g);
        lin.fechar();
      }}
      aberta={lin.aberta === 'genero'}
      aoAbrir={() => lin.abrir('genero')}
    />
  );
}
