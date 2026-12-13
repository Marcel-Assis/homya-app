/* Homya 2 — a área fechada (só com a flag homya_2): conectar a própria IA ao Homya, ver e desconectar as IAs com acesso, ver os
   blocos que elas podem usar e o que já fizeram. Sem a flag, a página diz que ainda não está liberada (o link pode chegar a qualquer um).
   A ideia (Gus, 03/12): a pessoa não perde tempo configurando a rotina; a IA dela conversa e manda o Homya montar com os blocos prontos. */
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Blocks, Brain, Copy, History, Plug, Unplug } from 'lucide-react-native';

import { Botao, Grupo, Icone, Linha, Texto, Vazio, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { apagarRegistro, desconectar, ENDERECO_CONECTOR, esquecerMemoria, lerAcessos, lerMemoria, lerRegistro, useHomya2Liberado, voltarMemoria, type Acesso, type Lembranca, type Registro } from '@/dados/homya2';
import { FERRAMENTAS } from '../../../../supabase/functions/homya-mcp/blocos';

const quando = (iso: string) => {
  const d = new Date(iso), p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`; // no fuso do aparelho
};
const nomeDoBloco = (b: string) => FERRAMENTAS.find(f => f.name === b)?.title ?? b;

const PASSOS: [string, string][] = [
  ['Claude', 'Configurações › Conectores › Adicionar conector personalizado. Cole o endereço e entre com a sua conta do Homya.'],
  ['ChatGPT', 'Configurações › Apps e conectores › Avançado: ligue o modo desenvolvedor. Depois, Criar, cole o endereço e entre com a sua conta do Homya.'],
  ['Outras IAs', 'Outras IAs que aceitam conectar apps também funcionam com o mesmo endereço.'],
];

export default function PaginaHomya2() {
  const liberado = useHomya2Liberado();
  const aviso = useAviso();
  const [acessos, setAcessos] = useState<Acesso[] | null | 'erro'>(null);
  const [registro, setRegistro] = useState<Registro[] | null | 'erro'>(null);
  const [memoria, setMemoria] = useState<Lembranca[] | null | 'erro'>(null);

  const reler = useCallback(async () => {
    const [a, r, m] = await Promise.all([lerAcessos(), lerRegistro(), lerMemoria()]);
    setAcessos(a ?? 'erro');
    setRegistro(r ?? 'erro');
    setMemoria(m ?? 'erro');
  }, []);
  useEffect(() => { if (liberado) void reler(); }, [liberado, reler]);

  if (!liberado)
    return (
      <Tela titulo="Conectar a sua IA" voltar={['Ajustes', '/voce']}>
        <Vazio icone={Blocks} titulo="Ainda não liberado" texto="Conectar a sua IA ao Homya está em testes com poucas contas. Quando abrir para você, aparece aqui." />
      </Tela>
    );

  const copiar = async () => {
    await Clipboard.setStringAsync(ENDERECO_CONECTOR);
    aviso('Endereço copiado');
  };
  const tirar = async (a: Acesso) => {
    setAcessos(l => (Array.isArray(l) ? l.filter(x => x.clienteId !== a.clienteId) : l));
    if (!(await desconectar(a.clienteId))) { aviso('Não deu para desconectar. Confira a internet.'); void reler(); return; }
    aviso(`${a.nome} desconectado`);
  };
  const limpar = async () => {
    if (!(await apagarRegistro())) { aviso('Não deu para apagar. Confira a internet.'); return; }
    setRegistro([]);
    aviso('Registro apagado');
  };
  /* tocar esquece na hora, com Desfazer (desfazer em vez de confirmar) */
  const esquecer = async (m: Lembranca) => {
    setMemoria(l => (Array.isArray(l) ? l.filter(x => x.id !== m.id) : l));
    if (!(await esquecerMemoria(m.id))) { aviso('Não deu para esquecer. Confira a internet.'); void reler(); return; }
    aviso('Esquecido', { desfazer: () => void voltarMemoria(m).then(() => reler()) });
  };
  const lembrancas = Array.isArray(memoria) ? memoria : [];
  const nomeDaIa = (id: string) => (Array.isArray(acessos) ? acessos.find(a => a.clienteId === id)?.nome : undefined) ?? 'Sua IA';
  const lista = Array.isArray(registro) ? registro : [];

  return (
    <Tela titulo="Conectar a sua IA" voltar={['Ajustes', '/voce']}>
      <Texto estilo="detalhe" tom="suave" className="mb-6">
        Em testes, só para contas escolhidas. Conecte a IA que você já usa e peça em conversa: ela organiza o seu Homya com os blocos abaixo.
      </Texto>

      <Grupo rotulo="Conectar sua IA">
        <Linha
          icone={Plug}
          titulo="Endereço do conector"
          detalhe={ENDERECO_CONECTOR}
          rotuloAcessivel="Copiar o endereço do conector"
          aoTocar={() => void copiar()}
          direita={<Icone icone={Copy} cor="muted-foreground" tamanho={20} />}
        />
      </Grupo>
      <View className="mb-6 gap-3">
        {PASSOS.map(([ia, passo]) => (
          <View key={ia}>
            <Texto className="font-semi">{ia}</Texto>
            <Texto estilo="detalhe" tom="suave">{passo}</Texto>
          </View>
        ))}
      </View>

      <Grupo rotulo="IAs conectadas">
        {acessos === 'erro' ? (
          <Linha titulo="Não deu para ler" detalhe="Toque para tentar de novo" aoTocar={() => void reler()} />
        ) : acessos && !acessos.length ? (
          <Linha titulo="Nenhuma ainda" detalhe="Quando você conectar, ela aparece aqui" />
        ) : (
          (acessos ?? []).map(a => (
            <Linha
              key={a.clienteId}
              titulo={a.nome}
              detalhe={`Desde ${quando(a.desde)}`}
              direita={
                <Pressable accessibilityRole="button" accessibilityLabel={`Desconectar ${a.nome}`} onPress={() => void tirar(a)} className="min-h-toque min-w-toque items-center justify-center">
                  <Icone icone={Unplug} cor="muted-foreground" tamanho={20} />
                </Pressable>
              }
            />
          ))
        )}
      </Grupo>

      <Grupo rotulo="O que a IA lembra" nota="Ela só guarda o que você contou e aprovou num cartão. Toque para esquecer.">
        {memoria === 'erro' ? (
          <Linha titulo="Não deu para ler" detalhe="Toque para tentar de novo" aoTocar={() => void reler()} />
        ) : memoria && !lembrancas.length ? (
          <Linha icone={Brain} titulo="Nada ainda" detalhe='Conte na conversa, por exemplo "não como carne" ou "tenho um gato"' />
        ) : (
          lembrancas.map(m => <Linha key={m.id} titulo={m.valor} detalhe={m.chave} aoTocar={() => void esquecer(m)} />)
        )}
      </Grupo>

      <Grupo rotulo="Blocos que a IA pode usar" nota="Ela só faz o que estes blocos permitem, com as mesmas regras de quem vê o quê do app.">
        {FERRAMENTAS.map(f => (
          <Linha key={f.name} titulo={f.title} detalhe={f.description} />
        ))}
      </Grupo>

      <Grupo rotulo="O que a IA fez">
        {registro === 'erro' ? (
          <Linha titulo="Não deu para ler" detalhe="Toque para tentar de novo" aoTocar={() => void reler()} />
        ) : registro && !lista.length ? (
          <Linha icone={History} titulo="Nada ainda" detalhe="Cada mudança que uma IA fizer aparece aqui" />
        ) : (
          lista.map(r => <Linha key={r.id} titulo={r.resumo} detalhe={`${nomeDaIa(r.cliente)} · ${nomeDoBloco(r.bloco)} · ${quando(r.created_at)}`} />)
        )}
      </Grupo>
      {lista.length ? <Botao titulo="Apagar o registro" tipo="contorno" onPress={() => void limpar()} className="mb-6" /> : null}
    </Tela>
  );
}
