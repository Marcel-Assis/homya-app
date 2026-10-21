/* Eu: como eu estou? (viewGoals e o perfil do PWA, num lugar só). No alto, a capa com os anéis de todos os seus hábitos, em
   fileiras de 4 (tocar abre o hábito); depois "Hoje" (o que pede algo hoje, com o toque do dia na linha) e o resto em andamento.
   No fim, o raro: Sua semana, Seu mês, os pausados e conquistados, as ideias e Respirar; e você (aparência e conta). */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Calendar, ChartColumn, Check, House, Lightbulb, LogOut, Moon, Plus, Trophy, User, Wind } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { EscolherPaleta } from '@/components/EscolherPaleta';
import { Anel, Botao, Campo, Capa, Fichas, Grupo, Icone, Janela, Linha, Segmentado, Tela, Texto, useAviso } from '@/components/ui';
import { JanelaHabito, type AlvoHabito } from '@/components/eu/JanelaHabito';
import { JanelaIdeias, formDe as formDaIdeia } from '@/components/eu/JanelaIdeias';
import { JanelaSemana, type Periodo } from '@/components/eu/JanelaSemana';
import { LinhaHabito } from '@/components/eu/LinhaHabito';
import { Luta } from '@/components/eu/Luta';
import { Respirar } from '@/components/eu/Respirar';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import type { Habito } from '@/dados/regras/habitos';
import { aba, progresso, rotuloDoAnel } from '@/dados/regras/habitos/progresso';
import { inicio } from '@/dados/regras/habitos';
import { ideias, type Ideia } from '@/dados/regras/habitos/ideias';
import { NOTAS_SEMANA, notaDa, resumoDoMes } from '@/dados/regras/habitos/mes';
import { emojiDe } from '@/dados/regras/habitos/tipos';
import { useSessao } from '@/dados/sessao';
import { useTema, type PrefModo } from '@/tema/TemaProvider';

const MODOS: [PrefModo, string][] = [
  ['auto', 'Automático'],
  ['claro', 'Claro'],
  ['escuro', 'Escuro'],
];

export default function Eu() {
  const { casa, casas, escolherCasa, mudarApelido, sair } = useSessao();
  const { dados } = useDados();
  const { ctx } = useHabitos();
  const { prefModo, setPrefModo } = useTema();
  const aviso = useAviso();
  const [janela, setJanela] = useState<'' | 'apelido' | 'casa' | 'ideias' | 'respirar'>('');
  const [habito, setHabito] = useState<AlvoHabito>(null);
  const [semana, setSemana] = useState<Periodo | null>(null);
  const [calma, setCalma] = useState<Habito | null>(null);
  const [luta, setLuta] = useState<Habito | null>(null);
  const [passado, setPassado] = useState(false);
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  if (!casa) return null;

  const A = ctx ? aba(ctx) : null;
  const abrir = (id: string) => setHabito({ id });
  const respirar = (g: Habito | null) => (setCalma(g), setJanela('respirar'));
  const ideia = (x: Ideia) => {
    const { kind, inicial } = formDaIdeia(x);
    setJanela('');
    setHabito({ novo: true, kind, inicial });
  };
  const ativos = A ? A.hoje.length + A.resto.length : 0;
  const sugestoes = ctx
    ? ideias(
        '',
        ctx.habitos.filter(g => g.status === 'active'),
        dados.membros.length <= 1,
        false,
      ).xs.slice(0, 4)
    : [];
  const w = ctx ? inicio('week', ctx.hoje) : '';
  const nota = ctx ? notaDa(dados.notasSemana, ctx.eu, w) : null;
  const mes = ctx ? resumoDoMes(ctx) : null;
  const passados = A ? A.pausados.length + A.conquistados.length : 0;

  const abrirApelido = () => {
    setNome(casa.display_name);
    setErro(null);
    setJanela('apelido');
  };
  const salvarApelido = () => {
    const n = nome.trim();
    if (!n) return setErro('Escreva como a casa te chama, com até 20 letras.');
    if (n.length > 20) return setErro('Use até 20 letras: o apelido aparece no ranking e nas tarefas.');
    const antes = casa.display_name;
    setJanela('');
    if (n === antes) return;
    mudarApelido(n);
    aviso('Apelido salvo', { desfazer: () => mudarApelido(antes) });
  };

  return (
    <Tela titulo="Eu" contexto={casa.display_name}>
      {/* 1. os anéis: tudo o que é seu, à vista */}
      {A && ctx ? (
        <Capa className="mb-6">
          <Texto estilo="rotulo" className="text-capa-texto opacity-75">
            Seus hábitos
          </Texto>
          {A.aneis.length ? (
            <View className="-mx-1 mt-4 flex-row flex-wrap gap-y-4" accessibilityRole="list">
              {A.aneis.map(g => {
                const R = rotuloDoAnel(g, progresso(g, ctx));
                return (
                  <Pressable key={g.id} accessibilityRole="button" accessibilityLabel={R.aria} onPress={() => abrir(g.id)} className="w-1/4 items-center px-1 active:opacity-70">
                    <Anel pct={R.pct} meio={R.feito ? undefined : emojiDe(g)} rotulo={R.aria} sobreCapa />
                    {R.feito ? (
                      <View className="absolute top-[22px]">
                        <Icone icone={Check} tamanho={20} cor="success" />
                      </View>
                    ) : null}
                    <Texto estilo="detalhe" className="mt-1.5 text-center text-micro text-capa-texto" numberOfLines={1}>
                      {R.rot}
                    </Texto>
                    {R.per ? (
                      <Texto estilo="detalhe" className="text-center text-micro text-capa-texto opacity-60" numberOfLines={1}>
                        {R.per}
                      </Texto>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <>
              <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto">
                Nenhum hábito ainda
              </Texto>
              <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
                Água, leitura, sono, treino: o Homya registra e mostra o seu desempenho.
              </Texto>
            </>
          )}
        </Capa>
      ) : null}

      {/* 2. o que pede algo hoje, com o toque do dia */}
      {A && ctx && A.hoje.length ? (
        <Grupo rotulo={`Hoje · ${A.hoje.length}`}>
          {A.hoje.map(g => (
            <LinhaHabito key={g.id} g={g} c={ctx} rapido aoAbrir={() => abrir(g.id)} aoRespirar={() => respirar(g)} aoLutar={() => setLuta(g)} />
          ))}
        </Grupo>
      ) : null}
      {A && ctx ? (
        <Grupo rotulo={A.resto.length ? (A.hoje.length ? 'Em andamento' : 'Seus hábitos') : undefined}>
          {A.resto.map(g => (
            <LinhaHabito key={g.id} g={g} c={ctx} rapido aoAbrir={() => abrir(g.id)} aoRespirar={() => respirar(g)} aoLutar={() => setLuta(g)} />
          ))}
          <Linha titulo="Novo hábito" icone={Plus} aoTocar={() => setHabito({ novo: true })} />
        </Grupo>
      ) : null}

      {/* sem hábito: as ideias de um toque */}
      {A && !ativos && sugestoes.length ? (
        <View className="mb-6">
          <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2">
            Para começar
          </Texto>
          <Fichas rotulo="Ideias para começar" opcoes={sugestoes.map((x, i) => [i, `${x.e} ${x.t}`] as [number, string])} valor={null} aoTocar={i => ideia(sugestoes[i])} />
        </View>
      ) : null}

      {/* 3. o raro, no fim: acompanhamento, pausados, ideias e Respirar (em crise, a um toque) */}
      <Grupo rotulo="Acompanhar">
        <Linha titulo="Sua semana" icone={Calendar} valor={nota ? NOTAS_SEMANA[nota.rating]?.[1] : 'Como foi?'} aoTocar={() => setSemana('w')} />
        <Linha titulo="Seu mês" icone={ChartColumn} valor={mes ? mes.split(' · ')[0] : undefined} aoTocar={() => setSemana('m')} />
        {passados ? <Linha titulo="Pausados e conquistados" icone={Trophy} valor={String(passados)} aoTocar={() => setPassado(!passado)} /> : null}
        {ativos ? <Linha titulo="Ideias para você" icone={Lightbulb} aoTocar={() => setJanela('ideias')} /> : null}
        <Linha titulo="Respirar" icone={Wind} aoTocar={() => respirar(null)} />
      </Grupo>
      {A && ctx && passado && A.pausados.length ? (
        <Grupo rotulo={`Pausados · ${A.pausados.length}`}>
          {A.pausados.map(g => (
            <LinhaHabito key={g.id} g={g} c={ctx} aoAbrir={() => abrir(g.id)} />
          ))}
        </Grupo>
      ) : null}
      {A && ctx && passado && A.conquistados.length ? (
        <Grupo rotulo={`Conquistados · ${A.conquistados.length}`}>
          {A.conquistados.map(g => (
            <LinhaHabito key={g.id} g={g} c={ctx} aoAbrir={() => abrir(g.id)} />
          ))}
        </Grupo>
      ) : null}

      {/* 4. você */}
      <View className="mb-6 mt-2 flex-row items-center gap-4">
        <Avatar nome={casa.display_name} tamanho={60} />
        <View className="flex-1">
          <Texto estilo="titulo" numberOfLines={1}>
            {casa.display_name}
          </Texto>
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {casa.name}
          </Texto>
        </View>
      </View>

      <Grupo rotulo="Aparência" nota="O tema e a cor ficam só neste aparelho.">
        <View className="gap-3 px-4 py-3">
          <View className="flex-row items-center gap-3">
            <Icone icone={Moon} cor="muted-foreground" tamanho={18} />
            <Texto>Tema</Texto>
          </View>
          <Segmentado rotulo="Tema" opcoes={MODOS} valor={prefModo} aoMudar={setPrefModo} />
        </View>
        <EscolherPaleta />
      </Grupo>

      <Grupo rotulo="Sua conta">
        <Linha icone={User} titulo="Apelido" valor={casa.display_name} aoTocar={abrirApelido} />
        <Linha icone={House} titulo="Casa aberta" valor={casa.name} aoTocar={casas.length > 1 ? () => setJanela('casa') : undefined} />
        <Linha icone={LogOut} titulo="Sair" perigo aoTocar={sair} />
      </Grupo>

      <JanelaHabito alvo={habito} aoFechar={() => setHabito(null)} aoRespirar={g => (setHabito(null), respirar(g))} aoLutar={g => (setHabito(null), setLuta(g))} />
      <JanelaSemana aberta={!!semana} inicial={semana ?? 'w'} key={semana ?? 'x'} aoFechar={() => setSemana(null)} aoAbrir={id => (setSemana(null), abrir(id))} />
      <JanelaIdeias aberta={janela === 'ideias'} aoFechar={() => setJanela('')} aoEscolher={ideia} />
      <Respirar aberta={janela === 'respirar'} g={calma} aoFechar={() => (setJanela(''), setCalma(null))} />
      <Luta g={luta} aoFechar={() => setLuta(null)} />

      <Janela aberta={janela === 'apelido'} titulo="Apelido" aoFechar={() => setJanela('')}>
        <Campo
          rotulo="Como a casa te chama"
          value={nome}
          onChangeText={t => {
            setNome(t);
            setErro(null);
          }}
          maxLength={24}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={salvarApelido}
          erro={erro}
        />
        <Botao titulo="Salvar" onPress={salvarApelido} />
      </Janela>

      <Janela aberta={janela === 'casa'} titulo="Casa aberta" aoFechar={() => setJanela('')}>
        <Grupo nota="Vale só neste aparelho: no outro celular, a casa aberta continua a mesma.">
          {casas.map(c => (
            <Linha
              key={c.id}
              icone={House}
              titulo={c.name}
              detalhe={`você é ${c.display_name}`}
              direita={c.id === casa.id ? <Icone icone={Check} /> : null}
              aoTocar={() => {
                escolherCasa(c.id);
                setJanela('');
              }}
            />
          ))}
        </Grupo>
      </Janela>
    </Tela>
  );
}
