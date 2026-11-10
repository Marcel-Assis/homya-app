/* Bolsos (Dinheiro › Bolsos, Gus 02/11): Pessoal e Casa ficam fixos; os que a pessoa criou (Empresa…) mudam de nome ou saem.
   Excluir não apaga nada: o que estava no bolso volta para o Pessoal, com Desfazer. Cada bolso criado tem a renda do mês e o
   plano dele (pockets, v174), na janela do bolso. O bolso nasce no + das fichas de Dinheiro
   (vazio, guardado no aparelho) ou ao anotar um gasto, uma conta ou uma entrada (a linha Bolso › Novo bolso…), e mora no próprio item (pocket, v172). */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { House, PieChart, User, Wallet } from 'lucide-react-native';

import { Botao, Campo, Grupo, Janela, Linha, Texto, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { bolsoDe, BOLSO_CASA } from '@/dados/regras/dinheiro';
import { nomeDoBolsoNovo, useMeusBolsos } from '@/components/dinheiro/Bolso';
import { useBolsos } from '@/dados/bolsos';
import { lerValor } from '@/dados/regras/compras';
import { brl } from '@/lib/datas';
import { useRouter } from 'expo-router';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function PaginaBolsos() {
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const { mudarBolso } = useDinheiro();
  const B = useBolsos();
  const aviso = useAviso();
  const router = useRouter();
  const euU = eu ?? '';
  const sozinho = dados.membros.length < 2;
  const bolsos = useMeusBolsos(d, euU);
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
  const [renda, setRenda] = useState('');
  const [erro, setErro] = useState<{ nome?: string; renda?: string }>({});
  const rendaDe = (b: string) => B.cfg(b)?.income ?? null;
  const abrir = (b: string) => {
    const r = rendaDe(b);
    setAberto(b);
    setNome(b);
    setRenda(r ? r.toFixed(2).replace('.', ',') : '');
    setErro({});
  };
  const fechar = () => setAberto(null);

  const salvar = () => {
    if (!aberto) return;
    const r = nomeDoBolsoNovo(nome);
    if ('erro' in r) return setErro({ nome: r.erro });
    const v = renda.trim() ? lerValor(renda) : null;
    if (renda.trim() && (v == null || Number.isNaN(v) || v < 0)) return setErro({ renda: 'Escreva só o valor, como 3.000 ou 2.500,50.' });
    const novo = r.nome;
    const voltas: (() => void)[] = [];
    if ((v ?? null) !== (rendaDe(aberto) ?? null)) voltas.push(B.configurar(aberto, { income: v }));
    let frase = 'Bolso salvo';
    if (novo !== aberto) {
      // o nome de outro bolso junta os dois (como mover tudo para ele): o aviso diz
      const junta = bolsos.includes(novo);
      voltas.push(mudarBolso(aberto, novo), B.renomear(aberto, novo));
      frase = junta ? `${aberto} entrou em ${novo}` : `Bolso renomeado: ${novo}`;
    }
    fechar();
    if (voltas.length) aviso(frase, { desfazer: () => [...voltas].reverse().forEach(f => f()) });
  };
  const excluir = () => {
    if (!aberto) return;
    const velho = aberto;
    const volta = mudarBolso(velho, '');
    const voltaCfg = B.renomear(velho, '');
    const q = conta[velho] || 0;
    fechar();
    aviso(`${velho} excluído${q ? `: ${n(q, 'item voltou', 'itens voltaram')} para o Pessoal` : ''}`, { desfazer: () => (voltaCfg(), volta()) });
  };
  const plano = () => {
    if (!aberto) return;
    const b = aberto;
    fechar();
    router.push({ pathname: '/plano', params: { bolso: b } });
  };

  return (
    <Tela titulo="Bolsos" voltar={['Dinheiro', '/dinheiro']} aba="dinheiro">
      <Grupo rotulo="Sempre" nota={sozinho ? 'Casa: as contas da casa. Pessoal: o que é só seu.' : 'Casa: a casa vê. Pessoal: só você vê.'}>
        <Linha titulo="Pessoal" icone={User} valor={n(conta[''] || 0, 'item', 'itens')} />
        <Linha titulo="Casa" icone={House} valor={n(conta[BOLSO_CASA] || 0, 'item', 'itens')} />
      </Grupo>
      <View className="h-6" />
      {bolsos.length ? (
        <Grupo rotulo="Seus bolsos" nota="Toque para mudar o nome, a renda do mês ou o plano. Só você vê o que está neles.">
          {bolsos.map(b => {
            const r = rendaDe(b);
            return <Linha key={b} titulo={b} icone={Wallet} valor={r ? `${brl(r)} por mês` : n(conta[b] || 0, 'item', 'itens')} aoTocar={() => abrir(b)} />;
          })}
        </Grupo>
      ) : (
        <Texto estilo="detalhe" tom="suave" className="px-4">
          Para criar um bolso, como Empresa, toque no + ao lado das fichas, no alto de Dinheiro.
        </Texto>
      )}

      <Janela aberta={!!aberto} titulo={aberto ?? 'Bolso'} aoFechar={fechar}>
        <Campo
          rotulo="Nome do bolso"
          value={nome}
          onChangeText={v => (setNome(v), setErro({}))}
          placeholder="Empresa"
          maxLength={30}
          returnKeyType="done"
          erro={erro.nome}
        />
        <Campo
          rotulo="Renda do mês do bolso (R$)"
          value={renda}
          onChangeText={v => (setRenda(v), setErro({}))}
          placeholder="0,00"
          keyboardType="decimal-pad"
          mascara="decimal"
          returnKeyType="done"
          onSubmitEditing={salvar}
          erro={erro.renda}
        />
        <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
          O que entra todo mês nesse bolso, como o pró-labore da Empresa. As entradas do mês somam a ela.
        </Texto>
        <Grupo className="mb-4">
          <Linha titulo="Plano do bolso" icone={PieChart} aoTocar={plano} />
        </Grupo>
        <Botao titulo="Salvar" onPress={salvar} />
        <Botao titulo="Excluir" tipo="perigo" className="mt-2" onPress={excluir} />
        <Texto estilo="detalhe" tom="suave" className="mt-3 px-2">
          {`Excluir não apaga nada: ${n(conta[aberto ?? ''] || 0, 'item volta', 'itens voltam')} para o Pessoal.`}
        </Texto>
      </Janela>
    </Tela>
  );
}
