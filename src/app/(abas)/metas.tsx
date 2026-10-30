/* Metas (Gus, 30/10): o centro do menu. Cada meta grande ("Morar fora") é um cartão com o anel do %, a data e a parte que mais
   precisa de você agora; tocar abre a página da meta. Embaixo, os modelos prontos, para criar sem montar do zero. */
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Flag, Plus } from 'lucide-react-native';

import { Anel, Grupo, Linha, Texto, Vazio } from '@/components/ui';
import { FioDoAlto } from '@/components/ui/Brilho';
import { Tela } from '@/components/ui/Tela';
import { useMetas } from '@/dados/metas';
import type { Habito } from '@/dados/regras/habitos/base';
import { MODELOS, progressoDaMeta, quandoDaMeta, type Fontes } from '@/dados/regras/metas';
import { hojeStr } from '@/lib/datas';

export default function Metas() {
  const { metas, fontes } = useMetas();
  return (
    <Tela titulo="Metas">
      {metas.length ? (
        metas.map(m => <CartaoMeta key={m.id} m={m} f={fontes} />)
      ) : (
        <Grupo>
          <Vazio icone={Flag} titulo="O que você quer conquistar?" texto="Uma meta junta o dinheiro, as tarefas e os hábitos que levam até ela, e mostra quanto falta." />
        </Grupo>
      )}
      <Grupo rotulo="Começar de um modelo" nota="O modelo já monta as partes; você só ajusta os números.">
        {MODELOS.slice(0, metas.length ? 4 : 8).map(x => (
          <Linha key={x.id} titulo={x.titulo} valor={`${x.partes.length} partes`} aoTocar={() => {}} />
        ))}
        <Linha titulo="Do meu jeito" icone={Plus} aoTocar={() => {}} />
      </Grupo>
    </Tela>
  );
}

function CartaoMeta({ m, f }: { m: Habito; f: Fontes }) {
  const router = useRouter();
  const P = progressoDaMeta(m, f);
  const pct = Math.round(P.pct * 100);
  const q = quandoDaMeta(m.due, hojeStr());
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${m.title}: ${pct}%`}
      onPress={() => router.push({ pathname: '/meta/[id]', params: { id: m.id } })}
      className="mb-4 overflow-hidden rounded-lg border border-border bg-card">
      <FioDoAlto />
      <View className="flex-row items-center gap-4 p-4">
        <Anel pct={P.pct} meio={`${pct}%`} rotulo={`${m.title}: ${pct}%`} tamanho={72} />
        <View className="flex-1">
          <Texto estilo="titulo" numberOfLines={1}>
            {`${m.emoji ? m.emoji + ' ' : ''}${m.title}`}
          </Texto>
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {[q?.ate, `${P.partes.length} partes`].filter(Boolean).join(' · ')}
          </Texto>
          {P.foco ? (
            <Texto estilo="detalhe" tom="destaque" className="mt-1" numberOfLines={1}>
              {`Agora: ${P.foco.titulo}`}
            </Texto>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
