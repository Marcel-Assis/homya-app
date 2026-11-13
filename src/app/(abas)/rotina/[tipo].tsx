/* O modelo de um tipo de dia (Gus, 12/11): a linha do tempo do acordar ao dormir, com as coisas de cada bloco e o que ele mostra do
   app. Tocar num bloco abre a janela dele; "Adicionar ao dia" põe um bloco novo. Mudar aqui vale para os próximos dias deste tipo;
   o que já foi marcado nos dias de antes continua como estava. Editar (no alto) muda o nome e o ícone, ou exclui o tipo. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarClock, Plus } from 'lucide-react-native';

import { Botao, Campo, Fichas, Grupo, Icone, Janela, Texto, Vazio, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { porItem } from '@/lib/porItem';
import { useDados } from '@/dados/dados';
import { useGravarRotina, useRotina } from '@/dados/rotina';
import { duracaoTexto, ICONES_DO_DIA, limitesDoTipo, linhaDoDia, type Bloco, type TipoDia } from '@/dados/regras/rotina';
import { JanelaBloco } from '@/components/rotina/JanelaBloco';
import { LinhaDoTempo } from '@/components/rotina/LinhaDoTempo';
import { NOME_DO_ICONE } from '@/components/rotina/icones';

function PaginaTipo() {
  const { tipo: id } = useLocalSearchParams<{ tipo: string }>();
  const router = useRouter();
  const { cfg } = useRotina();
  const { gravar } = useGravarRotina();
  const { dados } = useDados();
  const aviso = useAviso();
  const [bloco, setBloco] = useState<Bloco | 'novo' | null>(null);
  const [editar, setEditar] = useState(false);
  const [nome, setNome] = useState('');
  const [icone, setIcone] = useState('casa');
  const voltar: [string, '/rotina'] = ['Rotina', '/rotina'];
  const t = cfg?.tipos.find(x => x.id === id) ?? null;
  if (!cfg || !t)
    return (
      <Tela titulo="Tipo de dia" voltar={voltar} aba="eu">
        <Grupo>
          <Vazio icone={CalendarClock} titulo="Não existe mais" texto="Este tipo de dia foi excluído." />
        </Grupo>
      </Tela>
    );

  const trocarTipo = (novo: TipoDia, frase: string) => {
    const volta = gravar({ ...cfg, tipos: cfg.tipos.map(x => (x.id === t.id ? novo : x)) });
    aviso(frase, { desfazer: volta });
  };
  const salvarBloco = (b: Bloco) => {
    const existe = t.blocos.some(x => x.id === b.id);
    /* um bloco só recebe as tarefas sem hora */
    const blocos = (existe ? t.blocos.map(x => (x.id === b.id ? b : x)) : [...t.blocos, b]).map(x => (b.qd && x.id !== b.id ? { ...x, qd: undefined } : x));
    trocarTipo({ ...t, blocos }, existe ? `${b.t}: salvo` : `${b.t}: no dia de ${t.nome}`);
  };
  const excluirBloco = (b: Bloco) => trocarTipo({ ...t, blocos: t.blocos.filter(x => x.id !== b.id) }, `${b.t}: saiu do dia`);
  const linha = linhaDoDia(t);
  const { acordar, dormir } = limitesDoTipo(t);
  const usado = cfg.escalas.some(e => [...(e.ciclo ?? []), ...(e.semana ?? [])].includes(t.id)) || Object.values(cfg.trocas ?? {}).includes(t.id);
  const nomeDoLigado = (b: Bloco) => {
    const l = b.liga;
    if (!l) return null;
    if (l.k === 'mercado') return 'Lista do mercado';
    if (l.k === 'habito') return dados.habitos.find(g => g.id === l.id)?.title ?? null;
    if (l.k === 'meta') return dados.habitos.find(g => g.id === l.id)?.title ?? null;
    return dados.tarefas.find(x => x.id === l.id)?.title ?? null;
  };

  return (
    <Tela
      titulo={t.nome}
      voltar={voltar}
      aba="eu"
      direita={
        <Pressable accessibilityRole="button" onPress={() => (setNome(t.nome), setIcone(t.icone), setEditar(true))} className="min-h-toque justify-center px-2">
          <Texto estilo="botao" tom="destaque">
            Editar
          </Texto>
        </Pressable>
      }>
      <Texto estilo="detalhe" tom="suave" className="-mt-2 mb-4">
        {t.arq ? 'Rotina antiga: fora da escala de agora.' : `Vale em todo dia de ${t.nome} da escala. ${duracaoTexto(dormir - acordar)} acordado.`}
      </Texto>

      <LinhaDoTempo linha={linha} iconeDoTipo={t.icone} acordar={acordar} nomeDoLigado={nomeDoLigado} aoTocar={setBloco} />

      <Pressable
        accessibilityRole="button"
        onPress={() => setBloco('novo')}
        className="mb-2 min-h-[56px] flex-row items-center justify-center gap-2 rounded-[20px] border-[1.5px] border-dashed border-input active:opacity-70">
        <Icone icone={Plus} cor="destaque" tamanho={20} />
        <Texto className="font-media text-destaque">Adicionar ao dia</Texto>
      </Pressable>
      <Texto estilo="detalhe" tom="suave" className="mb-6 px-4">
        O que tem círculo você marca no Hoje, só nos dias de {t.nome}. Mudou aqui, vale para os próximos; os dias que passaram ficam como foram.
      </Texto>

      <JanelaBloco bloco={bloco} aoFechar={() => setBloco(null)} aoSalvar={salvarBloco} aoExcluir={excluirBloco} />
      <Janela
        aberta={editar}
        titulo="Editar o dia"
        aoFechar={() => setEditar(false)}
        aoSalvar={() => {
          const n = nome.trim().slice(0, 24);
          if (n && (n !== t.nome || icone !== t.icone)) trocarTipo({ ...t, nome: n, icone }, `${n}: salvo`);
          setEditar(false);
        }}>
        <Campo rotulo="Nome do dia" value={nome} onChangeText={setNome} maxLength={24} placeholder="Trabalho, Folga, Plantão" />
        <Texto estilo="rotulo" tom="suave" className="mb-2 px-1">
          Ícone
        </Texto>
        <Fichas rotulo="Ícone do dia" opcoes={ICONES_DO_DIA.map(k => [k, NOME_DO_ICONE[k]] as [string, string])} valor={icone} aoTocar={setIcone} />
        <View className="mt-8">
          {usado ? (
            <Texto estilo="detalhe" tom="suave" className="mb-2 px-1">
              Este dia está na escala. Para tirá-lo, troque a escala em Rotina: ele vai para Rotinas antigas, com tudo dentro.
            </Texto>
          ) : (
            <Botao
              titulo="Excluir este tipo de dia"
              tipo="perigo"
              onPress={() => {
                const volta = gravar({ ...cfg, tipos: cfg.tipos.filter(x => x.id !== t.id) });
                setEditar(false);
                router.navigate('/rotina');
                aviso(`${t.nome}: excluído`, { desfazer: volta });
              }}
            />
          )}
        </View>
      </Janela>
    </Tela>
  );
}

export default porItem(PaginaTipo, 'tipo');
