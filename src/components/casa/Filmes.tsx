/* Casa › Filmes, como js/filmes.js do PWA: a busca no topo (tocar no resultado já põe em "Para ver"), os pedidos que esperam a sua
   resposta (vou / não vou, assistiram?), as sessões marcadas e o resto por gênero; "Assistidos" com a média da casa. O filme abre
   numa página da mesma janela: o cartaz, a sessão (quando, quem vai) ou as notas, e Excluir no fim. Busca e cartaz: TMDB. */
import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { Calendar, Check, Film, Plus, Star, Tag, User } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { Abre, Botao, Campo, Grupo, Icone, Janela, Linha, LinhaChave, Segmentado, SetaQueGira, Texto, Vazio, useAberta, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useBuscaDeFilmes, useFilmes } from '@/dados/filmes';
import {
  DEPOIS_DA_SESSAO,
  duracao,
  GENEROS,
  IMG_TMDB,
  jaTem,
  listaDeFilmes,
  media,
  minhaParte,
  pessoasDo,
  quando,
  quemVai,
  quemViu,
  textoDaMedia,
  instanteDaSessao,
  type Achado,
  type Filme,
} from '@/dados/regras/filmes';
import { hojeStr, ymd } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';
import { LinhasDiaHora } from './Quando';

type Pagina = { p: 'lista' } | { p: 'filme'; id: string; sec?: 'quando' | 'quem' | 'genero' };
const CREDITO = 'Busca: TMDB. Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.';

/* filme: abre direto num filme (a sessão no Dia de Tarefas) */
export function JanelaFilmes({ aberta, aoFechar, filme }: { aberta: boolean; aoFechar: () => void; filme?: string }) {
  const [pg, setPg] = useState<Pagina>({ p: 'lista' });
  useEffect(() => {
    if (aberta && filme) setPg({ p: 'filme', id: filme });
  }, [aberta, filme]);
  const { filmes } = useFilmes();
  const m = pg.p === 'filme' ? filmes.find(x => x.id === pg.id) : null;
  const fechar = () => {
    setPg({ p: 'lista' });
    aoFechar();
  };
  const titulo = pg.p === 'lista' ? 'Filmes' : pg.sec === 'quando' ? 'Sessão' : pg.sec === 'quem' ? 'Quem assistiu' : pg.sec === 'genero' ? 'Gênero' : 'Filme';
  return (
    <Janela
      aberta={aberta}
      titulo={titulo}
      aoFechar={fechar}
      aoVoltar={pg.p === 'lista' ? undefined : () => setPg(pg.p === 'filme' && pg.sec ? { p: 'filme', id: pg.id } : { p: 'lista' })}>
      {!aberta ? null : pg.p === 'lista' ? (
        <Lista abrir={(id, sec) => setPg({ p: 'filme', id, sec })} />
      ) : !m ? (
        <Vazio icone={Film} titulo="Filme tirado da lista" texto="Volte para a lista: este filme saiu dos filmes da casa." />
      ) : pg.sec === 'quando' ? (
        <Sessao m={m} aoPronto={() => setPg({ p: 'filme', id: m.id })} />
      ) : pg.sec === 'quem' ? (
        <QuemAssistiu m={m} />
      ) : pg.sec === 'genero' ? (
        <Genero m={m} aoPronto={() => setPg({ p: 'filme', id: m.id })} />
      ) : (
        <PaginaFilme m={m} ir={sec => setPg({ p: 'filme', id: m.id, sec })} aoSair={() => setPg({ p: 'lista' })} />
      )}
    </Janela>
  );
}

/* na lista, o filme sem cartaz fica sem a caixa (a caixa vazia parecia um botão); só a página do filme mostra o desenho no lugar */
function Cartaz({ poster, grande }: { poster: string | null; grande?: boolean }) {
  const w = grande ? 96 : 40,
    h = Math.round(w * 1.5);
  if (!poster)
    return (
      <View style={{ width: w, height: h }} className="items-center justify-center rounded-md border border-border bg-muted">
        <Icone icone={Film} tamanho={grande ? 28 : 18} cor="muted-foreground" />
      </View>
    );
  return (
    <Image source={{ uri: `${IMG_TMDB}${grande ? 'w342' : 'w185'}${poster}` }} style={{ width: w, height: h }} className="rounded-md bg-muted" accessibilityIgnoresInvertColors />
  );
}

/* ---------- a lista ---------- */
function Lista({ abrir }: { abrir: (id: string, sec?: 'quando') => void }) {
  const { filmes, pessoas, eu, adicionar, minha, visto } = useFilmes();
  const { dados } = useDados();
  const B = useBuscaDeFilmes();
  const aviso = useAviso();
  const [q, setQ] = useState('');
  const [tipo, setTipo] = useState<'want' | 'seen'>('want');
  const solo = dados.membros.length < 2;
  const L = useMemo(() => (eu ? listaDeFilmes(filmes, pessoas, eu, solo) : null), [filmes, pessoas, eu, solo]);
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(x => x.user_id === u)?.display_name ?? 'Alguém'));
  const digitando = q.trim().length > 0;
  const por = (p: Achado | { title: string }) => {
    const r = adicionar(p);
    setQ('');
    B.limpar();
    setTipo('want');
    if (r.ja) {
      aviso(`${r.ja.title} já está nos ${solo ? 'seus filmes' : 'filmes da casa'}`);
      abrir(r.ja.id);
    } else if (r.m) aviso(`${r.m.title} em Para ver`, { desfazer: r.desfazer });
  };
  const enter = () => {
    const t = q.trim().toLowerCase(),
      iguais = B.res.filter(r => r.title.toLowerCase() === t);
    if (B.res.length === 1 || iguais.length === 1) return por(B.res.length === 1 ? B.res[0] : iguais[0]);
    if (!B.res.length && !B.buscando && q.trim()) por({ title: q.trim() });
  };
  if (!L || !eu) return null;
  const ver = tipo === 'seen' && L.nVistos ? 'seen' : 'want';
  return (
    <>
      <Campo
        rotulo={solo ? 'Buscar filme para ver' : 'Buscar filme para a casa ver'}
        value={q}
        onChangeText={t => {
          setQ(t);
          B.buscar(t);
        }}
        placeholder="Buscar filme"
        maxLength={80}
        returnKeyType="done"
        onSubmitEditing={enter}
        autoCorrect={false}
      />
      {digitando ? (
        <>
          {B.erro || (q.trim().length >= 2 && (B.buscando || !B.res.length)) ? (
            <Texto estilo="detalhe" tom="suave" className="mb-3 px-2">
              {B.erro ?? (B.buscando ? 'Buscando…' : 'Nenhum filme com esse nome. Confira a escrita ou adicione assim mesmo.')}
            </Texto>
          ) : null}
          <Grupo nota={B.res.length ? CREDITO : undefined}>
            {B.res.map(r => (
              <Pressable
                key={r.tmdb_id}
                accessibilityRole="button"
                accessibilityLabel={`Pôr ${r.title} em Para ver`}
                onPress={() => por(r)}
                className="min-h-toque flex-row items-center gap-3 px-4 py-2 active:bg-accent">
                <View className="flex-1">
                  <Texto numberOfLines={2}>{r.title}</Texto>
                  <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                    {jaTem(filmes, r) ? `já está nos ${solo ? 'seus filmes' : 'filmes da casa'}` : [r.year, r.genres?.[0]].filter(Boolean).join(' · ')}
                  </Texto>
                </View>
                {r.poster ? <Cartaz poster={r.poster} /> : null}
              </Pressable>
            ))}
            <Linha icone={Plus} titulo={`Adicionar “${q.trim()}”`} aoTocar={() => por({ title: q.trim() })} />
          </Grupo>
        </>
      ) : !filmes.length ? (
        <Vazio icone={Film} titulo="Nenhum filme ainda" texto={solo ? 'Busque o filme que você quer ver.' : 'Busque o que a casa quer ver. Quem mora com você vê na hora.'} />
      ) : (
        <>
          {L.nVistos ? (
            <View className="mb-5">
              <Segmentado
                rotulo="Filmes"
                opcoes={[
                  ['want', 'Para ver'],
                  ['seen', 'Assistidos'],
                ]}
                valor={ver}
                aoMudar={setTipo}
              />
            </View>
          ) : null}
          {ver === 'seen' ? (
            L.assistidos.map(([g, xs]) => (
              <Grupo key={g} rotulo={g}>
                {xs.map(m => (
                  <LinhaFilme key={m.id} m={m} solo={solo} aoAbrir={() => abrir(m.id)} />
                ))}
              </Grupo>
            ))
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
                      sim={[solo ? 'Assisti' : 'Assistimos', () => aviso(`${m.title} nos assistidos`, { desfazer: visto(m) })]}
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
              {L.resto.map(([g, xs]) => (
                <Grupo key={g} rotulo={g}>
                  {xs.map(m => (
                    <LinhaFilme key={m.id} m={m} solo={solo} aoAbrir={() => abrir(m.id)} />
                  ))}
                </Grupo>
              ))}
              {!L.nQuerem ? <Vazio icone={Check} titulo="Tudo assistido" texto={solo ? 'Busque o próximo filme.' : 'Busque o próximo filme da casa.'} /> : null}
            </>
          )}
        </>
      )}
    </>
  );
}
function Pedido({ icone, texto, sub, sim, nao }: { icone: typeof Film; texto: string; sub?: string; sim: [string, () => void]; nao: [string, () => void] }) {
  return (
    <View className="gap-3 px-4 py-3">
      <View className="flex-row gap-3">
        <Icone icone={icone} tamanho={20} />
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
/* círculo (assistimos / voltar para Para ver) · nome · um detalhe · cartaz à direita */
function LinhaFilme({ m, solo, aoAbrir }: { m: Filme; solo: boolean; aoAbrir: () => void }) {
  const { pessoas, eu, visto, naoVisto } = useFilmes();
  const aviso = useAviso();
  const visto_ = !!m.watched_on,
    me = eu ? minhaParte(m, pessoas, eu) : null,
    med = media(m, pessoas);
  const det = visto_
    ? [med && !solo ? `★ ${textoDaMedia(med)}` : '', me?.rating ? `você ${me.rating}` : eu && quemViu(m, pessoas).includes(eu) ? 'sem sua nota' : '']
    : m.session_at
      ? [quando(m.session_at), solo ? '' : (n => (n ? `${n} ${n === 1 ? 'vai' : 'vão'}` : 'ninguém confirmou'))(quemVai(m, pessoas).length)]
      : [m.year ? String(m.year) : ''];
  const tocar = () => (visto_ ? aviso(`${m.title} de volta em Para ver`, { desfazer: naoVisto(m) }) : aviso(`${m.title} nos assistidos`, { desfazer: visto(m) }));
  return (
    <View className="min-h-toque flex-row items-center gap-1 py-2 pl-2 pr-4">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={visto_ ? `Voltar ${m.title} para Para ver` : `${solo ? 'Já assisti' : 'Já assistimos'} ${m.title}`}
        onPress={tocar}
        className="h-11 w-11 items-center justify-center">
        <View className={visto_ ? 'h-6 w-6 items-center justify-center rounded-full bg-success' : 'h-6 w-6 rounded-full border-2 border-input'}>
          {visto_ ? <Icone icone={Check} tamanho={14} cor="capa-texto" /> : null}
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Abrir ${m.title}`} onPress={aoAbrir} className="flex-1 flex-row items-center gap-3 active:opacity-70">
        <View className="flex-1">
          <Texto numberOfLines={2} tom={visto_ ? 'suave' : 'normal'}>
            {m.title}
          </Texto>
          {det.filter(Boolean).length ? (
            <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
              {det.filter(Boolean).join(' · ')}
            </Texto>
          ) : null}
        </View>
        {m.poster ? <Cartaz poster={m.poster} /> : null}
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
function PaginaFilme({ m, ir, aoSair }: { m: Filme; ir: (s: 'quando' | 'quem' | 'genero') => void; aoSair: () => void }) {
  const { pessoas, eu, minha, nota, visto, naoVisto, excluir } = useFilmes();
  const { dados } = useDados();
  const aviso = useAviso();
  const [sinopse, setSinopse] = useState(false);
  if (!eu) return null;
  const solo = dados.membros.length < 2,
    visto_ = !!m.watched_on,
    me = minhaParte(m, pessoas, eu),
    med = media(m, pessoas),
    vao = quemVai(m, pessoas);
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(x => x.user_id === u)?.display_name ?? 'Alguém'));
  const info = [m.year, duracao(m.runtime)].filter(Boolean).join(' · ');
  const atrasada = !!m.session_at && Date.parse(m.session_at) <= Date.now() - DEPOIS_DA_SESSAO;
  const outros = quemViu(m, pessoas).filter(u => u !== eu);
  return (
    <>
      <View className="mb-5 flex-row gap-4">
        <Cartaz poster={m.poster} grande />
        <View className="flex-1 gap-1.5">
          <Texto estilo="titulo">{m.title}</Texto>
          {info ? (
            <Texto estilo="detalhe" tom="suave">
              {info}
            </Texto>
          ) : null}
          {m.genres.length ? (
            <View className="flex-row flex-wrap gap-1.5">
              {m.genres.map(g => (
                <View key={g} className="rounded-full border border-border px-2.5 py-0.5">
                  <Texto estilo="detalhe" className="text-rotulo">
                    {g}
                  </Texto>
                </View>
              ))}
            </View>
          ) : null}
          {med && !solo ? <Texto estilo="detalhe">{`★ ${textoDaMedia(med)} · média da casa`}</Texto> : null}
        </View>
      </View>
      {m.overview ? (
        <Grupo>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: sinopse }}
            onPress={() => setSinopse(x => !x)}
            className="min-h-toque flex-row items-center px-4 py-3 active:bg-accent">
            <Texto className="flex-1">Sinopse</Texto>
            <SetaQueGira aberta={sinopse} baixo />
          </Pressable>
          {sinopse ? (
            <Abre>
              <Texto estilo="detalhe" className="px-4 pb-4">
                {m.overview}
              </Texto>
            </Abre>
          ) : null}
        </Grupo>
      ) : null}
      {!visto_ ? (
        <>
          <Grupo rotulo="Sessão">
            <Linha icone={Calendar} titulo="Quando" valor={m.session_at ? quando(m.session_at) : 'Marcar'} aoTocar={() => ir('quando')} />
            {!m.tmdb_id ? <Linha icone={Tag} titulo="Gênero" valor={m.genres[0] || 'Escolher'} aoTocar={() => ir('genero')} /> : null}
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
          <Botao titulo={solo ? 'Já assisti' : 'Já assistimos'} className="mb-3" onPress={() => aviso(`${m.title} nos assistidos`, { desfazer: visto(m) })} />
        </>
      ) : (
        <>
          <Texto estilo="rotulo" tom="suave" className="mb-1 px-4">
            Sua nota
          </Texto>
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
          {!solo || !m.tmdb_id ? (
            <Grupo>
              {!solo ? <Linha icone={User} titulo="Quem assistiu" valor={String((m.watched_by || []).length || 1)} aoTocar={() => ir('quem')} /> : null}
              {!m.tmdb_id ? <Linha icone={Tag} titulo="Gênero" valor={m.genres[0] || 'Escolher'} aoTocar={() => ir('genero')} /> : null}
            </Grupo>
          ) : null}
          <Botao tipo="contorno" titulo="Voltar para Para ver" className="mb-3" onPress={() => aviso(`${m.title} de volta em Para ver`, { desfazer: naoVisto(m) })} />
        </>
      )}
      {m.tmdb_id ? (
        <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
          Dados e cartaz: TMDB.
        </Texto>
      ) : null}
      {m.created_by === eu ? (
        <Botao
          tipo="perigo"
          titulo="Excluir filme"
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
function Genero({ m, aoPronto }: { m: Filme; aoPronto: () => void }) {
  const { genero } = useFilmes();
  return (
    <Grupo>
      {GENEROS.map(g => (
        <Linha
          key={g}
          titulo={g}
          direita={m.genres[0] === g ? <Icone icone={Check} tamanho={18} /> : undefined}
          rotuloAcessivel={g}
          aoTocar={() => {
            genero(m, g);
            aoPronto();
          }}
        />
      ))}
    </Grupo>
  );
}
