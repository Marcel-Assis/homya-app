/* Eu: como eu estou? Você no alto (o círculo com a sua inicial e a casa), os hábitos de hoje (fase 4), a aparência
   (tema e as 6 paletas da marca) e a sua conta.
   O apelido é o exemplo da fila: muda na hora, mesmo sem internet, e chega ao banco quando ela volta. */
import { useState } from 'react';
import { View } from 'react-native';
import { Check, House, LogOut, Moon, User } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { EscolherPaleta } from '@/components/EscolherPaleta';
import { Botao, Campo, Capa, Grupo, Icone, Janela, Linha, Segmentado, Tela, Texto, useAviso } from '@/components/ui';
import { useSessao } from '@/dados/sessao';
import { useTema, type PrefModo } from '@/tema/TemaProvider';

const MODOS: [PrefModo, string][] = [
  ['auto', 'Automático'],
  ['claro', 'Claro'],
  ['escuro', 'Escuro'],
];

export default function Eu() {
  const { casa, casas, escolherCasa, mudarApelido, sair } = useSessao();
  const { prefModo, setPrefModo } = useTema();
  const aviso = useAviso();
  const [janela, setJanela] = useState<'' | 'apelido' | 'casa'>('');
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  if (!casa) return null;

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
    <Tela titulo="Eu" contexto="Você">
      <View className="mb-6 flex-row items-center gap-4">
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

      <Capa className="mb-6">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          Hábitos de hoje
        </Texto>
        <Texto estilo="titulo" className="mt-2 font-regular text-capa-texto">
          Seus hábitos chegam na fase 4
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
          Água, leitura, corrida e os outros, em anéis, com o toque do dia.
        </Texto>
      </Capa>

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
              direita={c.id === casa.id ? <Icone icone={Check} cor="destaque" /> : null}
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
