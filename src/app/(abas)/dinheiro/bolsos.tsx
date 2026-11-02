/* Bolsos (Dinheiro › Bolsos, Gus 02/11): Pessoal e Casa ficam fixos; os que a pessoa criou (Empresa…) mudam de nome ou saem.
   Excluir não apaga nada: o que estava no bolso volta para o Pessoal, com Desfazer. O bolso nasce ao anotar um gasto, uma conta
   ou uma entrada (a linha Bolso › Novo bolso…), porque mora no próprio item (pocket, v172). */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { House, User, Wallet } from 'lucide-react-native';

import { Botao, Campo, Grupo, Janela, Linha, Texto, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { bolsoDe, bolsosDe, BOLSO_CASA } from '@/dados/regras/dinheiro';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function PaginaBolsos() {
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const { mudarBolso } = useDinheiro();
  const aviso = useAviso();
  const euU = eu ?? '';
  const sozinho = dados.membros.length < 2;
  const bolsos = useMemo(() => bolsosDe(d, euU), [d, euU]);
  // quantos itens moram em cada bolso: os gastos, as contas e as entradas da pessoa
  const conta = useMemo(() => {
    const t: Record<string, number> = {};
    const add = (x: { private?: boolean | null; pocket?: string | null }) => (t[bolsoDe(x)] = (t[bolsoDe(x)] || 0) + 1);
    d.gastos.filter(x => x.user_id === euU).forEach(add);
    d.contas.filter(c => !c.created_by || c.created_by === euU).forEach(add);
    d.extras.filter(x => x.user_id === euU).forEach(add);
    d.idas.filter(x => x.created_by === euU && x.private).forEach(add); // a compra da casa é de todos: conta só a de outro bolso
    return t;
  }, [d, euU]);
  const [aberto, setAberto] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const abrir = (b: string) => (setAberto(b), setNome(b), setErro(null));
  const fechar = () => setAberto(null);

  const salvar = () => {
    if (!aberto) return;
    const t = nome.replace(/\s+/g, ' ').trim();
    if (!t) return setErro('Escreva o nome do bolso, como Empresa.');
    const novo = `${t[0].toUpperCase()}${t.slice(1)}`.slice(0, 30);
    if (/^(casa|pessoal|tudo)$/i.test(novo)) return setErro(`${novo} já existe. Escolha outro nome.`);
    if (novo === aberto) return fechar();
    // o nome de outro bolso junta os dois (como mover tudo para ele): o aviso diz
    const junta = bolsos.includes(novo);
    const desfazer = mudarBolso(aberto, novo);
    fechar();
    aviso(junta ? `${aberto} entrou em ${novo}` : `Bolso renomeado: ${novo}`, { desfazer });
  };
  const excluir = () => {
    if (!aberto) return;
    const desfazer = mudarBolso(aberto, '');
    const q = conta[aberto] || 0;
    fechar();
    aviso(`${aberto} excluído${q ? `: ${n(q, 'item voltou', 'itens voltaram')} para o Pessoal` : ''}`, { desfazer });
  };

  return (
    <Tela titulo="Bolsos" voltar={['Dinheiro', '/dinheiro']} aba="dinheiro">
      <Grupo rotulo="Sempre" nota={sozinho ? 'Casa: as contas da casa. Pessoal: o que é só seu.' : 'Casa: a casa vê. Pessoal: só você vê.'}>
        <Linha titulo="Pessoal" icone={User} valor={n(conta[''] || 0, 'item', 'itens')} />
        <Linha titulo="Casa" icone={House} valor={n(conta[BOLSO_CASA] || 0, 'item', 'itens')} />
      </Grupo>
      <View className="h-6" />
      {bolsos.length ? (
        <Grupo rotulo="Seus bolsos" nota="Toque para mudar o nome ou excluir. Só você vê o que está neles.">
          {bolsos.map(b => (
            <Linha key={b} titulo={b} icone={Wallet} valor={n(conta[b] || 0, 'item', 'itens')} aoTocar={() => abrir(b)} />
          ))}
        </Grupo>
      ) : (
        <Texto estilo="detalhe" tom="suave" className="px-4">
          Para criar um bolso, como Empresa, anote um gasto e escolha Bolso › Novo bolso.
        </Texto>
      )}

      <Janela aberta={!!aberto} titulo={aberto ?? 'Bolso'} aoFechar={fechar}>
        <Campo
          rotulo="Nome do bolso"
          value={nome}
          onChangeText={v => (setNome(v), setErro(null))}
          placeholder="Empresa"
          maxLength={30}
          returnKeyType="done"
          onSubmitEditing={salvar}
          erro={erro ?? undefined}
        />
        <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
          {`Muda o nome em ${n(conta[aberto ?? ''] || 0, 'item', 'itens')}. Excluir não apaga nada: tudo volta para o Pessoal.`}
        </Texto>
        <Botao titulo="Salvar" onPress={salvar} />
        <Botao titulo="Excluir" tipo="perigo" className="mt-2" onPress={excluir} />
      </Janela>
    </Tela>
  );
}
