/* Ajustes › Ajuda, Novidades, Fale com a gente e Mensagens da equipe (SHEETS.help, news, feedback e replies do PWA).
   Ajuda, Novidades e Mensagens são páginas (rotas em app/(abas)/eu); Fale com a gente é uma janela, porque escreve e sai.
   A Ajuda é uma busca só: "Como faço…" (o caminho e o Abrir, no lugar do Guia que aponta na tela) e as perguntas por assunto,
   que abrem na própria linha com o › que gira, como a Ajuda do iPhone. Os textos ficam em dados/regras/ajuda.ts. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CalendarClock, ChevronRight, House, KeyRound, MessageCircle, Search, ShoppingCart, Sparkles, User, Wallet, type LucideIcon } from 'lucide-react-native';

import { Botao, Campo, Grupo, Icone, Janela, Linha, Previa, Segmentado, Texto, Vazio, useAviso, EntradaDeTexto } from '@/components/ui';
import { JanelaSuporte } from '@/components/eu/Suporte';
import { PREVIAS, type SecaoDaPrevia } from '@/components/previas/Previas';
import { mandarSugestao, versaoDoApp } from '@/dados/equipe';
import { versaoComBuild } from '@/dados/atualizar';
import { useIALiberada } from '@/dados/homya2';
import { acha, COMO_FACO, FAQ, NOVIDADES, perguntaDo, TIPOS, type Aviso, type ComoFaco, type Resposta, type Tipo } from '@/dados/regras/ajuda';
import { useSessao } from '@/dados/sessao';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';

const POR_ASSUNTO = 4;
const dataCurta = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });

/* uma linha que abre embaixo dela mesma: a pergunta e a resposta, ou o "Como faço…" com o Abrir */
function Abre({ titulo, children, aberta, aoTocar }: { titulo: string; children: React.ReactNode; aberta: boolean; aoTocar: () => void }) {
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: aberta }}
        onPress={aoTocar}
        className="min-h-[52px] flex-row items-center gap-3 px-4 py-3 active:opacity-70">
        <Texto className="flex-1">{titulo}</Texto>
        <View className={cn(aberta ? 'rotate-90' : '')}>
          <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} />
        </View>
      </Pressable>
      {aberta ? <View className="px-4 pb-4">{children}</View> : null}
    </View>
  );
}

const IC_PREVIA: Record<SecaoDaPrevia, LucideIcon> = { eu: User, casa: House, dinheiro: Wallet, compras: ShoppingCart, rotina: CalendarClock };

export function Ajuda() {
  const router = useRouter();
  const { cores } = useTema();
  const [q, setQ] = useState('');
  const [aberto, setAberto] = useState<string | null>(null);
  const [todas, setTodas] = useState<string[]>([]);
  const [janela, setJanela] = useState<'' | 'fale' | 'suporte'>('');
  const [previa, setPrevia] = useState<SecaoDaPrevia | null>(null);
  const comIA = useIALiberada();
  const busca = q.trim();
  const fechar = () => (setQ(''), setAberto(null));
  const tocar = (k: string) => setAberto(a => (a === k ? null : k));

  /* sem busca, os 4 primeiros "Como faço…"; buscando, tudo o que acha, nos dois. A IA só para quem a tem liberada (em testes) */
  const COMO = comIA ? COMO_FACO : COMO_FACO.filter(c => !c.soComIA);
  const como = busca ? COMO.filter(c => acha(busca, `${c.t} ${c.onde} ${c.passos} ${c.kw ?? ''}`)) : COMO.slice(0, 4);
  const assuntos = FAQ.filter(a => comIA || !a.soComIA).map(a => ({ ...a, qs: a.qs.filter(([p, r]) => !busca || acha(busca, `${p} ${r}`)) })).filter(a => a.qs.length);
  const ir = (c: ComoFaco) => {
    if (!c.ir) return;
    fechar();
    router.navigate(c.ir);
  };

  return (
    <>
      <View className="mb-6 min-h-[48px] flex-row items-center gap-2 rounded-full border border-input bg-card px-4">
        <Icone icone={Search} cor="muted-foreground" tamanho={18} />
        <EntradaDeTexto
          value={q}
          onChangeText={t => (setQ(t), setAberto(null))}
          placeholder="Como faço… (ex.: Pix, convite, senha)"
          placeholderTextColor={cores.exemplo}
          accessibilityLabel="Buscar na Ajuda"
          returnKeyType="search"
          autoCorrect={false}
          className="min-w-0 flex-1 py-3 font-regular text-campo text-foreground"
        />
      </View>

      {como.length ? (
        <Grupo rotulo="Como faço…">
          {como.map(c => (
            <Abre key={c.id} titulo={c.t} aberta={aberto === `c:${c.id}`} aoTocar={() => tocar(`c:${c.id}`)}>
              <Texto estilo="detalhe" tom="suave" className="mb-1">
                {c.onde}
              </Texto>
              <Texto estilo="detalhe">{c.passos}</Texto>
              {c.ir ? <Botao titulo="Abrir" tipo="contorno" pequeno className="mt-3 self-start" onPress={() => ir(c)} /> : null}
            </Abre>
          ))}
        </Grupo>
      ) : null}

      {/* a prévia de cada seção, a mesma que abre na primeira vez: para rever quando quiser */}
      {busca ? null : (
        <Grupo rotulo="Como funciona cada seção">
          {(['casa', 'compras', 'dinheiro'] as SecaoDaPrevia[]).map(k => (
            <Linha key={k} icone={IC_PREVIA[k]} titulo={PREVIAS[k].nome} aoTocar={() => setPrevia(k)} />
          ))}
        </Grupo>
      )}

      {assuntos.map(a => {
        const tudo = busca || todas.includes(a.t) || a.qs.length <= POR_ASSUNTO + 1;
        return (
          <View key={a.t} className="mb-6">
            <Grupo rotulo={a.t} className="mb-0">
              {(tudo ? a.qs : a.qs.slice(0, POR_ASSUNTO)).map(([p, r]) => (
                <Abre key={p} titulo={p} aberta={aberto === p} aoTocar={() => tocar(p)}>
                  <Texto estilo="detalhe">{r}</Texto>
                </Abre>
              ))}
            </Grupo>
            {tudo ? null : (
              <Pressable accessibilityRole="button" onPress={() => setTodas(t => [...t, a.t])} className="min-h-[44px] justify-center px-4">
                <Texto estilo="detalhe" tom="destaque">{`Ver todas (${a.qs.length})`}</Texto>
              </Pressable>
            )}
          </View>
        );
      })}

      {busca && !como.length && !assuntos.length ? (
        <Vazio icone={Search} titulo="Nada encontrado" texto="Tente outra palavra, ou mande a sua dúvida para a equipe." />
      ) : null}

      <Grupo nota={`Homya · versão ${versaoComBuild(versaoDoApp())}`}>
        <Linha icone={MessageCircle} titulo="Não achou? Fale com a gente" aoTocar={() => setJanela('fale')} />
        <Linha icone={KeyRound} titulo="Código de suporte" aoTocar={() => setJanela('suporte')} />
      </Grupo>
      <JanelaFale aberta={janela === 'fale'} aoFechar={() => setJanela('')} />
      <JanelaSuporte aberta={janela === 'suporte'} aoFechar={() => setJanela('')} />
      <Previa aberta={!!previa} secao={previa ? PREVIAS[previa].nome : ''} paginas={previa ? PREVIAS[previa].paginas : []} aoFechar={() => setPrevia(null)} />
    </>
  );
}

/* Novidades: os avisos da equipe primeiro (os mesmos do site), depois o que mudou em cada versão */
/* "Nome: frase" mostra o nome em destaque e a frase embaixo, como nos cartões da Seda */
function ItemDaNovidade({ texto }: { texto: string }) {
  const i = texto.indexOf(': ');
  return (
    <View className="gap-0.5 px-4 py-3">
      {i > 0 ? <Texto className="font-media">{texto.slice(0, i)}</Texto> : null}
      <Texto estilo="detalhe" tom={i > 0 ? 'suave' : undefined}>
        {i > 0 ? texto.slice(i + 2).replace(/^./, c => c.toUpperCase()) : texto}
      </Texto>
    </View>
  );
}

export function Novidades({ avisos }: { avisos: Aviso[] }) {
  const [anteriores, setAnteriores] = useState(false);
  return (
    <>
      {avisos.length ? (
        <Grupo rotulo="Avisos da equipe">
          {avisos.slice(0, 5).map(a => (
            <View key={a.id} className="gap-1 px-4 py-3">
              <Texto className="font-semi">{a.title}</Texto>
              <Texto estilo="detalhe">{a.body}</Texto>
              <Texto estilo="detalhe" tom="suave">
                {dataCurta(a.created_at)}
              </Texto>
            </View>
          ))}
        </Grupo>
      ) : null}
      {NOVIDADES.filter(n => !n.antiga).map(n => (
        <Grupo key={n.dia} rotulo={n.titulo ?? `Versão ${n.v} · ${dataCurta(n.dia + 'T12:00:00')}`}>
          {n.itens.map(t => (
            <ItemDaNovidade key={t} texto={t} />
          ))}
        </Grupo>
      ))}
      {NOVIDADES.some(n => n.antiga) ? (
        anteriores ? (
          NOVIDADES.filter(n => n.antiga).map(n => (
            <Grupo key={n.dia} rotulo={`Versão ${n.v} · ${dataCurta(n.dia + 'T12:00:00')}`}>
              {n.itens.map(t => (
                <View key={t} className="flex-row gap-3 px-4 py-3">
                  <Icone icone={Sparkles} tamanho={18} cor="destaque" />
                  <Texto estilo="detalhe" className="flex-1">
                    {t}
                  </Texto>
                </View>
              ))}
            </Grupo>
          ))
        ) : (
          <Grupo>
            <Linha titulo="Versões anteriores" aoTocar={() => setAnteriores(true)} />
          </Grupo>
        )
      ) : null}
    </>
  );
}

/* Fale com a gente: sugestão, problema ou elogio. Vai pela fila: sem internet, sai quando a conexão voltar.
   Relatar um problema (Gus 21/12/2026, print 4-problema-nota): a mesma janela aberta já no problema, com uma pergunta só e o nome
   da tela de onde veio junto da mensagem (onde), além da versão e do aparelho que já iam */
export function JanelaFale({ aberta, aoFechar, problema, onde }: { aberta: boolean; aoFechar: () => void; problema?: boolean; onde?: string }) {
  const { casa, sessao } = useSessao();
  const aviso = useAviso();
  const [tipo, setTipo] = useState<Tipo>(problema ? 'problema' : 'sugestao');
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const fechar = () => (setMsg(''), setErro(null), aoFechar());
  const enviar = () => {
    if (!msg.trim()) return setErro('Escreva a mensagem para a equipe.');
    mandarSugestao(tipo, problema && onde ? `${msg.trim().slice(0, 1940)}\n\n(aberto em: ${onde})` : msg.trim(), casa?.id ?? null);
    fechar();
    aviso('Recebido! Obrigado pela mensagem.');
  };
  return (
    <Janela aberta={aberta} titulo={problema ? 'Relatar um problema' : 'Fale com a gente'} aoFechar={fechar}>
      {problema ? null : (
        <>
          <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
            Sugestões, problemas ou elogios vão direto para quem faz o Homya.
          </Texto>
          <View className="mb-6">
            <Segmentado rotulo="Tipo da mensagem" opcoes={TIPOS} valor={tipo} aoMudar={setTipo} />
          </View>
        </>
      )}
      <Campo
        rotulo={problema ? 'O que aconteceu?' : perguntaDo(tipo)}
        value={msg}
        onChangeText={t => (setMsg(t), setErro(null))}
        placeholder="Escreva aqui"
        multiline
        maxLength={2000}
        textAlignVertical="top"
        erro={erro}
        className="min-h-[140px] rounded-lg"
      />
      <Texto estilo="detalhe" tom="suave" className="mb-6 px-2">
        {`Junto vão o seu apelido e e-mail${sessao?.user.email ? ` (${sessao.user.email})` : ''}, para a gente poder responder, ${problema && onde ? `a tela em que você estava (${onde}), ` : ''}a versão do app (${versaoDoApp()}) e o aparelho. A resposta chega em Ajustes › Novidades.`}
      </Texto>
      <Botao titulo="Enviar" onPress={enviar} />
    </Janela>
  );
}

/* Mensagens da equipe: as respostas às suas mensagens. Só você vê. Abrir conta como visto */
export function Mensagens({ respostas }: { respostas: Resposta[] }) {
  return (
    <>
      {respostas.length ? (
        <Grupo nota="Só você vê estas mensagens.">
          {respostas.map(r => (
            <View key={r.id} className="gap-1 px-4 py-3">
              {r.kind === 'equipe' ? null : (
                <>
                  <Texto estilo="detalhe" tom="suave">{`Você escreveu em ${dataCurta(r.created_at)}`}</Texto>
                  <Texto estilo="detalhe" tom="suave" className="mb-2 italic">
                    {r.message}
                  </Texto>
                </>
              )}
              <Texto className="font-semi">Equipe Homya</Texto>
              <Texto estilo="detalhe">{r.reply}</Texto>
              <Texto estilo="detalhe" tom="suave">
                {dataCurta(r.replied_at)}
              </Texto>
            </View>
          ))}
        </Grupo>
      ) : (
        <Vazio icone={MessageCircle} titulo="Nenhuma resposta ainda" texto="Quando a equipe responder a sua mensagem, ela aparece aqui." />
      )}
    </>
  );
}
