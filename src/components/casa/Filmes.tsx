/* Casa › Filmes: o campo "Anotar filme" no topo (sem busca de fora: o nome, e o ano opcional no fim), Para ver | Histórico. Para ver:
   os pedidos que esperam a sua resposta (vou / não vou, assistiram?), as sessões marcadas e o resto. Histórico: os assistidos por
   mês, com a média da casa e a sua nota (1 a 5 estrelas). O filme abre numa página da mesma janela: a sessão (quando, quem vai) ou
   as notas de cada um, e Excluir no fim. O TMDB saiu (Gus 25/10): sem cartaz, sinopse nem duração. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Calendar, Check, Film, Star, Tag, User } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { CampoAnotar } from '@/components/compras/CampoAnotar';
import { Botao, Grupo, Icone, Janela, Linha, LinhaChave, Segmentado, Texto, Vazio, useAberta, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useFilmes } from '@/dados/filmes';
import {
  DEPOIS_DA_SESSAO,
  GENEROS,
  listaDeFilmes,
  media,
  minhaParte,
  pessoasDo,
  quando,
  quemVai,
  quemViu,
  textoDaMedia,
  instanteDaSessao,
  type Filme,
} from '@/dados/regras/filmes';
import { curto, hojeStr, ymd } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';
import { LinhasDiaHora } from './Quando';

type Pagina = { p: 'lista' } | { p: 'filme'; id: string; sec?: 'quando' | 'quem' | 'genero' };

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

/* ---------- a lista ---------- */
function Lista({ abrir }: { abrir: (id: string, sec?: 'quando') => void }) {
  const { filmes, pessoas, eu, adicionar, minha, visto } = useFilmes();
  const { dados } = useDados();
  const aviso = useAviso();
  const [tipo, setTipo] = useState<'want' | 'seen'>('want');
  const solo = dados.membros.length < 2;
  const L = useMemo(() => (eu ? listaDeFilmes(filmes, pessoas, eu, solo) : null), [filmes, pessoas, eu, solo]);
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(x => x.user_id === u)?.display_name ?? 'Alguém'));
  if (!L || !eu) return null;
  const ver = tipo;
  /* em Para ver, o filme entra para ver; no Histórico, entra assistido hoje e abre para a sua nota */
  const anotar = (t: string) => {
    const r = adicionar(t, { visto: ver === 'seen' });
    if (r.ja) {
      aviso(`${r.ja.title} já está nos ${solo ? 'seus filmes' : 'filmes da casa'}`);
      abrir(r.ja.id);
    } else if (r.m && ver === 'seen') {
      aviso(`${r.m.title} no histórico`, { desfazer: r.desfazer });
      abrir(r.m.id);
    } else if (r.m) aviso(`${r.m.title} em Para ver`, { desfazer: r.desfazer });
  };
  return (
    <>
      <CampoAnotar
        placeholder={ver === 'seen' ? (solo ? 'Anotar filme que você viu' : 'Anotar filme que vocês viram') : 'Anotar filme: nome e ano'}
        rotulo={ver === 'seen' ? 'Anotar filme assistido' : 'Anotar filme para ver'}
        aoAnotar={anotar}
      />
      <View className="mb-5">
        <Segmentado
          rotulo="Filmes"
          opcoes={[
            ['want', 'Para ver'],
            ['seen', 'Histórico'],
          ]}
          valor={ver}
          aoMudar={setTipo}
        />
      </View>
      {ver === 'seen' ? (
        !L.nVistos ? (
          <Vazio
            icone={Star}
            titulo="Nenhum filme no histórico"
            texto={solo ? 'Anote o filme que você viu e dê a sua nota.' : 'Anote o filme que vocês viram: cada um dá a sua nota, de 1 a 5 estrelas.'}
          />
        ) : (
          L.historico.map(([mes, xs]) => (
            <Grupo key={mes} rotulo={mes}>
              {xs.map(m => (
                <LinhaFilme key={m.id} m={m} solo={solo} aoAbrir={() => abrir(m.id)} />
              ))}
            </Grupo>
          ))
        )
      ) : !L.nQuerem && !L.assistiram.length ? (
        <Vazio
          icone={L.nVistos ? Check : Film}
          titulo={L.nVistos ? 'Tudo assistido' : 'Nenhum filme ainda'}
          texto={solo ? 'Anote o próximo filme que você quer ver.' : 'Anote o que a casa quer ver. Quem mora com você vê na hora.'}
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
            <Grupo rotulo="Para ver">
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
/* círculo (assistimos / voltar para Para ver) · nome · um detalhe (no Histórico, a média da casa e a sua nota; em Para ver, o ano e o gênero) */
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
      : [m.year ? String(m.year) : '', m.genres[0] || ''];
  const tocar = () => (visto_ ? aviso(`${m.title} de volta em Para ver`, { desfazer: naoVisto(m) }) : aviso(`${m.title} no histórico`, { desfazer: visto(m) }));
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
function PaginaFilme({ m, ir, aoSair }: { m: Filme; ir: (s: 'quando' | 'quem' | 'genero') => void; aoSair: () => void }) {
  const { pessoas, eu, minha, nota, visto, naoVisto, excluir } = useFilmes();
  const { dados } = useDados();
  const aviso = useAviso();
  if (!eu) return null;
  const solo = dados.membros.length < 2,
    visto_ = !!m.watched_on,
    me = minhaParte(m, pessoas, eu),
    med = media(m, pessoas),
    vao = quemVai(m, pessoas);
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(x => x.user_id === u)?.display_name ?? 'Alguém'));
  const info = [m.year, m.genres[0], m.watched_on ? `assistido em ${curto(String(m.watched_on).slice(0, 10))}` : ''].filter(Boolean).join(' · ');
  const atrasada = !!m.session_at && Date.parse(m.session_at) <= Date.now() - DEPOIS_DA_SESSAO;
  const outros = quemViu(m, pessoas).filter(u => u !== eu);
  return (
    <>
      <View className="mb-5 gap-1 px-2">
        <Texto estilo="titulo">{m.title}</Texto>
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
            <Linha icone={Tag} titulo="Gênero" valor={m.genres[0] || 'Escolher'} aoTocar={() => ir('genero')} />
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
          <Grupo>
            {!solo ? <Linha icone={User} titulo="Quem assistiu" valor={String((m.watched_by || []).length || 1)} aoTocar={() => ir('quem')} /> : null}
            <Linha icone={Tag} titulo="Gênero" valor={m.genres[0] || 'Escolher'} aoTocar={() => ir('genero')} />
          </Grupo>
          <Botao tipo="contorno" titulo="Voltar para Para ver" className="mb-3" onPress={() => aviso(`${m.title} de volta em Para ver`, { desfazer: naoVisto(m) })} />
        </>
      )}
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
