/* De qual bolso é o gasto, a conta ou a entrada (v172): Casa (a casa vê), Pessoal (só você) e os bolsos que a pessoa cria,
   como Empresa ou Ajuda da família (só você). Uma linha só no lugar do "Quem vê": o toque abre as opções ali mesmo, e
   "Novo bolso…" abre o nome na própria linha, como o "Novo tipo…". */
import { useState } from 'react';
import { View } from 'react-native';
import { Wallet } from 'lucide-react-native';
import { Botao, Campo, Escolha } from '@/components/ui';
import { BOLSO_CASA, nomeDoBolso } from '@/dados/regras/dinheiro';

const NOVO = '+novo';

export function EscolhaBolso({
  valor,
  bolsos,
  aoMudar,
  aberta,
  aoAbrir,
  aoFechar,
}: {
  valor: string;
  /* os bolsos criados pela pessoa (bolsosDe) */
  bolsos: string[];
  aoMudar: (b: string) => void;
  aberta: boolean;
  aoAbrir: () => void;
  aoFechar: () => void;
}) {
  const [novo, setNovo] = useState(false);
  const [nome, setNome] = useState('');
  const todos = [...new Set([...bolsos, ...(valor && valor !== BOLSO_CASA ? [valor] : [])])].sort((a, b) => a.localeCompare(b));
  const criar = () => {
    const n = nome.replace(/\s+/g, ' ').trim();
    if (!n) return;
    const b = `${n[0].toUpperCase()}${n.slice(1)}`.slice(0, 30);
    // "Casa" e "Pessoal" já existem: escrever um deles escolhe o que já existe
    aoMudar(/^casa$/i.test(b) ? BOLSO_CASA : /^pessoal$/i.test(b) ? '' : b);
    setNovo(false);
    setNome('');
    aoFechar();
  };
  return (
    <Escolha
      titulo="Bolso"
      icone={Wallet}
      opcoes={[['', 'Pessoal'], [BOLSO_CASA, 'Casa'], ...todos.map(b => [b, b] as [string, string]), [NOVO, 'Novo bolso…']]}
      valor={novo ? NOVO : valor}
      mostra={nomeDoBolso(valor)}
      aoEscolher={b => (b === NOVO ? setNovo(true) : (setNovo(false), aoMudar(b), aoFechar()))}
      aberta={aberta}
      aoAbrir={aoAbrir}
      extra={
        novo ? (
          <View className="pb-1">
            <Campo rotulo="Nome do bolso" value={nome} onChangeText={setNome} placeholder="Empresa, Ajuda da família" maxLength={30} autoFocus onSubmitEditing={criar} />
            <Botao titulo="Criar bolso" tipo="contorno" pequeno onPress={criar} />
          </View>
        ) : null
      }
    />
  );
}

/* a frase embaixo do grupo: quem vê e onde soma */
export function notaDoBolso(b: string, sozinho: boolean, o: 'gasto' | 'conta' | 'entrada' = 'gasto') {
  const n = nomeDoBolso(b);
  if (b === BOLSO_CASA)
    return o === 'entrada'
      ? sozinho ? 'Soma na renda da casa do mês.' : 'A casa vê e a entrada soma na renda da casa do mês.'
      : sozinho ? 'Entra nas contas da casa. Se alguém vier morar com você, a pessoa vê.' : 'Todos da casa veem.';
  return `${o === 'entrada' ? `Soma no bolso ${n}` : `Fica no bolso ${n}`}, fora das contas da casa. Só você vê.`;
}
