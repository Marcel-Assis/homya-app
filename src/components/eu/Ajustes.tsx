/* Ajustes (SHEETS.prefs do PWA) e Aparência. "O que você usa": desligar uma parte some com ela só para você, em todos os aparelhos;
   o que já existe continua guardado e volta ao ligar. Notificações: a chave deste aparelho (dados/avisos.ts); na web, o site segue com as dele. */
import { View } from 'react-native';
import { Bell, ChartColumn, Moon, Trophy, Wallet } from 'lucide-react-native';

import { EscolherPaleta } from '@/components/EscolherPaleta';
import { Grupo, Icone, Janela, Linha, LinhaChave, Segmentado, Texto } from '@/components/ui';
import { useAvisos } from '@/dados/avisos';
import { usePerfil } from '@/dados/perfil';
import { useTema, type PrefModo } from '@/tema/TemaProvider';

const MODOS: [PrefModo, string][] = [
  ['auto', 'Automático'],
  ['claro', 'Claro'],
  ['escuro', 'Escuro'],
];

export function JanelaAjustes({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { ocultos, ocultar } = usePerfil();
  const on = (k: string) => !ocultos.includes(k);
  return (
    <Janela aberta={aberta} titulo="Ajustes" aoFechar={aoFechar}>
      <Grupo rotulo="O que você usa" nota="Desligado, some só para você, em todos os aparelhos. O que já existe fica guardado e volta ao ligar.">
        <LinhaChave titulo="Dinheiro" icone={Wallet} ligado={on('bills')} aoMudar={v => ocultar('bills', v)} />
        <LinhaChave titulo="Hábitos" icone={ChartColumn} ligado={on('goals')} aoMudar={v => ocultar('goals', v)} />
        <LinhaChave titulo="Pontos e ranking" icone={Trophy} ligado={on('game')} aoMudar={v => ocultar('game', v)} />
      </Grupo>
      <Notificacoes />
    </Janela>
  );
}

/* a mesma regra do site: o que chega, o limite do dia e o silêncio da noite valem para todos os aparelhos */
const NOTA_AVISOS = 'Lembretes, contas que vencem e o que a casa fez. O que chega e o silêncio da noite são os mesmos do site. Desligar vale só para este celular.';

function Notificacoes() {
  const { estado, mudar, abrirAjustesDoCelular } = useAvisos();
  if (estado === 'carregando') return null;
  if (estado === 'indisponivel')
    return (
      <Grupo nota="Neste aparelho os avisos chegam pelo site, no homya.app. No app instalado da loja, eles chegam aqui.">
        <Linha titulo="Notificações" icone={Bell} valor="Pelo site" />
      </Grupo>
    );
  if (estado === 'bloqueado')
    return (
      <Grupo nota="As notificações do Homya estão desligadas nos ajustes do celular. Toque para abrir e ligar.">
        <Linha titulo="Notificações" icone={Bell} valor="Desligadas no celular" aoTocar={abrirAjustesDoCelular} />
      </Grupo>
    );
  return (
    <Grupo nota={NOTA_AVISOS}>
      <LinhaChave titulo="Notificações" icone={Bell} ligado={estado === 'ligado'} aoMudar={mudar} />
    </Grupo>
  );
}

export function JanelaAparencia({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { prefModo, setPrefModo } = useTema();
  return (
    <Janela aberta={aberta} titulo="Aparência" aoFechar={aoFechar}>
      <Grupo nota="O tema e a cor ficam só neste aparelho.">
        <View className="gap-3 px-4 py-3">
          <View className="flex-row items-center gap-3">
            <Icone icone={Moon} cor="muted-foreground" tamanho={18} />
            <Texto>Tema</Texto>
          </View>
          <Segmentado rotulo="Tema" opcoes={MODOS} valor={prefModo} aoMudar={setPrefModo} />
        </View>
        <EscolherPaleta />
      </Grupo>
    </Janela>
  );
}
