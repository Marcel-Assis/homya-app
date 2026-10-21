/* Casa › Mural, como js/mural.js do PWA: as regras da casa fixadas no alto, o comunicado novo e os recados dos últimos 30 dias.
   Só quem mora junto vê (e o admin pode desligar: flags.mural). Escrever pede a chave "mural" do dependente; mudar as regras, a "house".
   Apagar o seu recado é na hora, com Desfazer. */
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { List, MessageSquare, Trash2 } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { Botao, Campo, Fichas, Grupo, Icone, Janela, Linha, LinhaChave, Segmentado, Texto, Vazio, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useMural, usePode } from '@/dados/pontos';
import type { Recado } from '@/dados/regras/casa';
import { curto, diaLocal, hojeStr, somarDias } from '@/lib/datas';

const IDEIAS = {
  República: [
    'Louça lavada no mesmo dia',
    'Silêncio depois das 22h',
    'Visitas avisadas no grupo com antecedência',
    'Comida na geladeira com nome é de quem colocou',
    'Contas divididas igualmente e pagas até o vencimento',
    'Faxina das áreas comuns em rodízio semanal',
  ],
  Casal: [
    'Quem cozinha não lava a louça',
    'Roupa no cesto, não no chão',
    'Compras grandes (acima de um valor combinado) a gente decide junto',
    'Domingo é dia de planejar a semana',
    'Cama arrumada por quem levantar por último',
  ],
  Família: [
    'Cada um arruma o próprio quarto',
    'Prato na pia vira prato lavado',
    'Avisar quando for chegar tarde',
    'Celular fora da mesa nas refeições',
    'Acabou alguma coisa? Anota na lista de compras',
  ],
};
type Tipo = keyof typeof IDEIAS;
export const DIAS_DO_RECADO = 30;

/* "agora", "há 5 min", "há 3 h", "ontem" ou a data (ago do PWA) */
export function haQuanto(iso: string, agora = new Date()) {
  const m = Math.round((agora.getTime() - new Date(iso).getTime()) / 6e4);
  if (m < 1) return 'agora';
  if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = diaLocal(iso);
  return d === somarDias(hojeStr(agora), -1) ? 'ontem' : curto(d);
}
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/* o valor da linha Mural na Casa */
export function valorDoMural(novos: number, recados: number) {
  return novos ? plural(novos, 'novo', 'novos') : recados ? plural(recados, 'recado', 'recados') : 'Vazio';
}

type Pagina = 'inicio' | 'regras' | 'escrever';
export function JanelaMural({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const [pg, setPg] = useState<Pagina>('inicio');
  const fechar = () => {
    setPg('inicio');
    aoFechar();
  };
  const titulo = pg === 'regras' ? 'Regras da casa' : pg === 'escrever' ? 'Comunicado da casa' : 'Mural da casa';
  return (
    <Janela aberta={aberta} titulo={titulo} aoFechar={fechar} aoVoltar={pg === 'inicio' ? undefined : () => setPg('inicio')}>
      {!aberta ? null : pg === 'inicio' ? <Inicio ir={setPg} /> : pg === 'regras' ? <Regras aoPronto={() => setPg('inicio')} /> : <Escrever aoPronto={() => setPg('inicio')} />}
    </Janela>
  );
}

function Inicio({ ir }: { ir: (p: Pagina) => void }) {
  const { recados, regras, marcarVisto, apagar } = useMural();
  const { pode } = usePode();
  const { dados, eu } = useDados();
  const aviso = useAviso();
  /* abriu: os recados deixam de ser novos */
  useEffect(() => marcarVisto(), [marcarVisto]);
  const nome = (u: string) => (u === eu ? 'Você' : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const membro = (u: string) => dados.membros.find(m => m.user_id === u);
  const tirar = (p: Recado) => aviso('Comunicado apagado', { desfazer: apagar(p) });
  return (
    <>
      <Grupo>
        <Linha icone={List} titulo="Regras da casa" valor={regras.length ? plural(regras.length, 'regra', 'regras') : pode('house') ? 'Escrever' : 'Nenhuma'} aoTocar={() => ir('regras')} />
      </Grupo>
      {pode('mural') ? <Botao titulo="Escrever comunicado" icone={MessageSquare} className="mb-6" onPress={() => ir('escrever')} /> : null}
      {recados.length ? (
        <Grupo nota={`Os comunicados ficam ${DIAS_DO_RECADO} dias no mural e só quem mora na casa vê.`}>
          {recados.map(p => {
            const m = membro(p.user_id);
            return (
              <View key={p.id} className="flex-row gap-3 px-4 py-3">
                <Avatar nome={m?.display_name ?? '?'} tamanho={32} foto={m?.photo} borda={m?.border} />
                <View className="flex-1">
                  <View className="flex-row items-baseline gap-2">
                    <Texto className="font-semi" numberOfLines={1}>
                      {nome(p.user_id)}
                    </Texto>
                    <Texto estilo="detalhe" tom="suave">
                      {haQuanto(p.created_at)}
                    </Texto>
                  </View>
                  <Texto>{p.body}</Texto>
                </View>
                {p.user_id === eu ? (
                  <Pressable accessibilityRole="button" accessibilityLabel="Apagar comunicado" onPress={() => tirar(p)} className="min-h-toque min-w-toque items-center justify-center">
                    <Icone icone={Trash2} tamanho={18} cor="muted-foreground" />
                  </Pressable>
                ) : null}
              </View>
            );
          })}
        </Grupo>
      ) : (
        <Vazio
          icone={MessageSquare}
          titulo="Nenhum comunicado"
          texto={pode('mural') ? 'Escreva o primeiro: todos da casa veem.' : 'Quando alguém escrever um comunicado, ele aparece aqui.'}
        />
      )}
    </>
  );
}

function Escrever({ aoPronto }: { aoPronto: () => void }) {
  const { escrever } = useMural();
  const { dados, eu } = useDados();
  const aviso = useAviso();
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const outros = dados.membros.filter(m => m.user_id !== eu).map(m => m.display_name);
  const enviar = () => {
    if (!texto.trim()) return setErro('Escreva o comunicado para a casa.');
    escrever(texto);
    aviso(outros.length ? 'Comunicado enviado para a casa' : 'Comunicado salvo no mural');
    aoPronto();
  };
  return (
    <>
      <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
        Todo mundo da casa recebe no celular (se tiver as notificações ligadas) e vê no sino.
      </Texto>
      <Campo
        rotulo="Comunicado"
        value={texto}
        onChangeText={t => {
          setTexto(t);
          setErro(null);
        }}
        multiline
        maxLength={500}
        placeholder="Ex.: O técnico da internet vem quinta às 14h, alguém consegue ficar em casa?"
        className="min-h-[120px] rounded-lg"
        textAlignVertical="top"
        erro={erro}
        aviso={erro ? null : outros.length ? `Vai para ${outros.join(', ')}.` : null}
      />
      <Botao titulo="Enviar para a casa" onPress={enviar} />
    </>
  );
}

function Regras({ aoPronto }: { aoPronto: () => void }) {
  const { regras, salvarRegras } = useMural();
  const { pode } = usePode();
  const { dados } = useDados();
  const aviso = useAviso();
  const [texto, setTexto] = useState(regras.join('\n'));
  const [tipo, setTipo] = useState<Tipo>('República');
  const [avisar, setAvisar] = useState(true);
  if (!pode('house'))
    return regras.length ? (
      <Grupo nota="Só os responsáveis mudam as regras.">
        {regras.map((r, i) => (
          <Linha key={i} titulo={`${i + 1}. ${r}`} />
        ))}
      </Grupo>
    ) : (
      <Vazio icone={List} titulo="Sem regras ainda" texto="Quando um responsável escrever os combinados da casa, eles aparecem aqui." />
    );
  const tem = new Set(texto.split('\n').map(x => x.trim().toLowerCase()));
  const ideias = IDEIAS[tipo].filter(r => !tem.has(r.toLowerCase()));
  const salvar = () => {
    salvarRegras(texto, avisar && dados.membros.length > 1);
    aviso('Regras salvas');
    aoPronto();
  };
  return (
    <>
      <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
        Uma regra por linha. A casa toda vê; só os responsáveis mudam.
      </Texto>
      <Campo
        rotulo="Regras"
        value={texto}
        onChangeText={setTexto}
        multiline
        maxLength={3000}
        placeholder={'Ex.:\nLouça lavada no mesmo dia\nSilêncio depois das 22h'}
        className="min-h-[180px] rounded-lg"
        textAlignVertical="top"
      />
      <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
        Ideias para começar
      </Texto>
      <Segmentado rotulo="Tipo de casa" opcoes={(Object.keys(IDEIAS) as Tipo[]).map(k => [k, k] as [Tipo, string])} valor={tipo} aoMudar={setTipo} />
      <View className="h-3" />
      {ideias.length ? (
        <Fichas
          rotulo="Ideias"
          opcoes={ideias.map(r => [r, `+ ${r}`] as [string, string])}
          valor={null}
          aoTocar={r => setTexto(t => (t.trim() ? `${t.trimEnd()}\n${r}` : r))}
        />
      ) : (
        <Texto estilo="detalhe" tom="suave" className="px-2">
          Todas as ideias já estão na lista.
        </Texto>
      )}
      <View className="h-6" />
      {dados.membros.length > 1 ? (
        <Grupo>
          <LinhaChave titulo="Avisar a casa que as regras mudaram" ligado={avisar} aoMudar={setAvisar} />
        </Grupo>
      ) : null}
      <Botao titulo="Salvar regras" onPress={salvar} />
    </>
  );
}
