/* De qual bolso é o gasto, a conta ou a entrada (v172): Casa (a casa vê), Pessoal (só você) e os bolsos que a pessoa cria,
   como Empresa (só você). Uma linha só no lugar do "Quem vê": o toque abre as opções ali mesmo, e
   "Novo bolso…" abre o nome na própria linha, como o "Novo tipo…". */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Wallet } from 'lucide-react-native';
import { Botao, Campo, Escolha, Grupo } from '@/components/ui';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { BOLSO_CASA, BOLSO_PESSOAL, bolsosDe, dadosDoBolso, nomeDoBolso, semBolsosCriados, totalDoMes, type DadosDinheiro, type Vista } from '@/dados/regras/dinheiro';

const NOVO = '+novo';

export function EscolhaBolso({
  valor,
  bolsos,
  aoMudar,
  aberta,
  aoAbrir,
  aoFechar,
  novoInicial,
}: {
  valor: string;
  /* os bolsos criados pela pessoa (bolsosDe) */
  bolsos: string[];
  aoMudar: (b: string) => void;
  aberta: boolean;
  aoAbrir: () => void;
  aoFechar: () => void;
  /* já começa no nome do bolso novo (o + das fichas dos bolsos); sem teclado ao abrir: a pessoa toca no campo */
  novoInicial?: boolean;
}) {
  const [novo, setNovo] = useState(!!novoInicial);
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
            <Campo rotulo="Nome do bolso" value={nome} onChangeText={setNome} placeholder="Empresa, Viagem, Freela" maxLength={30} autoFocus={!novoInicial} onSubmitEditing={criar} />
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

/* o filtro dos bolsos em Dinheiro e nas Análises: Pessoal · Casa · os criados (Empresa…) · Tudo. Devolve os dados já recortados
   e a vista para as contas de sempre. Morando junto, Pessoal é a vista "eu" (o seu e a sua parte da casa) sem os bolsos criados;
   sozinho(a), é só o pessoal, com a renda que sobra depois da Casa (k: o mês dessa conta; sem ele, sem renda). */
export function useFiltroDeBolso(d0: DadosDinheiro, eu: string, varios: boolean, k: string | null, hoje: string, inicio: Vista, bolsoInicial?: string | null) {
  const [vistaSel, setVista] = useState<Vista>(inicio);
  const [bolsoSel, setBolso] = useState<string | null>(bolsoInicial ?? null);
  const bolsos = useMemo(() => bolsosDe(d0, eu), [d0, eu]);
  const temPessoal = !varios && (d0.gastos.some(x => x.private) || d0.contas.some(c => !!c.private) || d0.extras.some(x => x.private));
  const bolso = bolsoSel != null && (bolsoSel === BOLSO_PESSOAL ? !varios : bolsos.includes(bolsoSel)) ? bolsoSel : null;
  const vista: Vista = bolso != null ? 'tudo' : varios || vistaSel !== 'eu' ? vistaSel : 'tudo';
  const livre = useMemo(() => (bolso === BOLSO_PESSOAL && k ? totalDoMes(d0, k, eu, hoje, 'casa').sobra : undefined), [bolso, d0, k, eu, hoje]);
  const d = useMemo(
    () => (bolso != null ? dadosDoBolso(d0, bolso, eu, livre) : vista === 'eu' && bolsos.length ? semBolsosCriados(d0) : d0),
    [d0, bolso, eu, livre, vista, bolsos.length],
  );
  const filtros: [string, string][] = [
    ...(varios ? [['eu', 'Pessoal'] as [string, string]] : temPessoal || bolsos.length ? [['b:', 'Pessoal'] as [string, string]] : []),
    ['casa', 'Casa'],
    ...bolsos.map((b): [string, string] => [`b:${b}`, b]),
    ['tudo', 'Tudo'],
  ];
  const filtro = bolso != null ? `b:${bolso}` : vista;
  const mudar = (v: string) => (v.startsWith('b:') ? setBolso(v.slice(2)) : (setBolso(null), setVista(v as Vista)));
  return { d, vista, bolso, bolsos, filtros, filtro, mudar, setVista };
}

/* a linha Bolso sozinha num grupo, para as compras (Registrar compra e Finalizar do Mercado): vem em Casa; a frase abre com ela */
export function GrupoBolso({ valor, aoMudar, className }: { valor: string; aoMudar: (b: string) => void; className?: string }) {
  const { dados, eu } = useDados();
  const dd = useDadosDinheiro();
  const bolsos = useMemo(() => bolsosDe(dd, eu ?? ''), [dd, eu]);
  const [aberta, setAberta] = useState(false);
  const sozinho = dados.membros.length < 2;
  const nota = !aberta
    ? undefined
    : valor === BOLSO_CASA
      ? sozinho ? 'Entra no mercado da casa, em Dinheiro.' : 'Entra no mercado da casa. Todos da casa veem.'
      : `Entra no bolso ${nomeDoBolso(valor)}, fora do mercado da casa.${sozinho ? '' : ' Só você vê a compra no Histórico.'}`;
  return (
    <Grupo nota={nota} className={className}>
      <EscolhaBolso valor={valor} bolsos={bolsos} aoMudar={aoMudar} aberta={aberta} aoAbrir={() => setAberta(x => !x)} aoFechar={() => setAberta(false)} />
    </Grupo>
  );
}
