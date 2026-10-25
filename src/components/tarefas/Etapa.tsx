/* A janela de uma etapa do projeto (a página do projeto, Gus 25/10): o nome, o prazo, quem faz e o "fazendo" do Quadro;
   Excluir etapa no fim, com Desfazer. Grava ao salvar, pelo salvar do hábito (as etapas moram em steps). */
import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ClipboardList, Trash2 } from 'lucide-react-native';

import { Botao, Campo, Escolha, Grupo, Janela, Linha, LinhaChave, useAberta, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import type { Habito } from '@/dados/regras/habitos/base';
import { diaDoPrazo, PRAZOS, projetoDaTarefa, trocarEtapa, type Etapa } from '@/dados/regras/projetos';
import { curto, hojeStr } from '@/lib/datas';

export function JanelaEtapa({ g, x, aoFechar }: { g: Habito; x: Etapa | null; aoFechar: () => void }) {
  return (
    <Janela aberta={!!x} titulo="Etapa" aoFechar={aoFechar}>
      {x ? <Form key={x.id} g={g} x={x} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}

function Form({ g, x, aoFechar }: { g: Habito; x: Etapa; aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const { salvar } = useHabitos();
  const aviso = useAviso();
  const { aberta, abrir, fechar } = useAberta();
  const [t, setT] = useState(x.t);
  const [d, setD] = useState<string | null>(x.d ?? null);
  const [u, setU] = useState<string | null>(x.u ?? null);
  const [fazendo, setFazendo] = useState(x.s === 'doing');
  const [erro, setErro] = useState<string | null>(null);
  const hoje = hojeStr();
  const xs = (g.steps as Etapa[]) ?? [];
  const junto = dados.membros.length > 1;
  const gravar = () => {
    const nome = t.trim();
    if (!nome) return setErro('Escreva o que é a etapa, como “Comprar o piso”.');
    const patch: Partial<Etapa> = { t: nome.slice(0, 80), d, u, s: fazendo ? 'doing' : null };
    const mudou = (Object.keys(patch) as (keyof Etapa)[]).some(k => (patch[k] ?? null) !== (x[k] ?? null));
    if (mudou) aviso(`Etapa salva: ${patch.t}`, { desfazer: salvar(g, { steps: trocarEtapa(xs, x.id, patch) }) });
    aoFechar();
  };
  const quem: [string, string][] = [
    ['', 'Qualquer um'],
    ...dados.membros.map(m => [m.user_id, m.user_id === eu ? 'Você' : m.display_name] as [string, string]),
  ];
  return (
    <>
      <Campo rotulo="Etapa" value={t} onChangeText={v => (setT(v), setErro(null))} maxLength={80} erro={erro} />
      <View className="h-4" />
      <Grupo>
        <Escolha<number>
          titulo="Prazo"
          opcoes={[[-1, 'Sem prazo'], ...PRAZOS]}
          valor={null}
          mostra={d ? curto(d) : 'Sem prazo'}
          aoEscolher={n => (setD(n < 0 ? null : diaDoPrazo(n, hoje)), fechar())}
          aberta={aberta === 'prazo'}
          aoAbrir={() => abrir('prazo')}
        />
        {junto ? (
          <Escolha<string> titulo="Quem faz" opcoes={quem} valor={u ?? ''} aoEscolher={v => (setU(v || null), fechar())} aberta={aberta === 'quem'} aoAbrir={() => abrir('quem')} />
        ) : null}
        <LinhaChave titulo="Fazendo agora" ligado={fazendo} aoMudar={setFazendo} />
      </Grupo>
      <Botao titulo="Salvar" onPress={gravar} />
      <View className="mt-6">
        <Botao
          titulo="Excluir etapa"
          tipo="perigo"
          icone={Trash2}
          onPress={() => {
            const desfazer = salvar(g, { steps: xs.filter(e => e.id !== x.id) });
            aoFechar();
            aviso(`Etapa excluída: ${x.t}`, { desfazer });
          }}
        />
      </View>
    </>
  );
}

/* na janela da tarefa que é uma etapa: a linha que leva à página do projeto (fecha a janela salvando, como o X) */
export function AbrirOProjeto({ titulo, aoSair }: { titulo: string; aoSair: () => void }) {
  const { dados } = useDados();
  const router = useRouter();
  const p = projetoDaTarefa(titulo, dados.habitos);
  if (!p) return null;
  return (
    <View className="mt-5">
      <Grupo>
        <Linha
          titulo="Abrir o projeto"
          icone={ClipboardList}
          valor={p.g.title}
          aoTocar={() => (aoSair(), router.navigate({ pathname: '/projeto/[id]', params: { id: p.g.id } }))}
        />
      </Grupo>
    </View>
  );
}
