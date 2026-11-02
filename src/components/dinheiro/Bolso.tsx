/* De qual bolso é o gasto, a conta ou a entrada (v172): Casa (a casa vê), Pessoal (só você) e os bolsos que a pessoa cria,
   como Empresa (só você). Uma linha só no lugar do "Quem vê": o toque abre as opções ali mesmo, e
   "Novo bolso…" abre o nome na própria linha, como o "Novo tipo…". */
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { Wallet } from 'lucide-react-native';
import { Botao, Campo, Escolha, Grupo, Janela, Texto } from '@/components/ui';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { gravar, ler } from '@/lib/guardado';
import { BOLSO_CASA, BOLSO_PESSOAL, bolsosDe, nomeDoBolsoNovo, dadosDoBolso, nomeDoBolso, semBolsosCriados, totalDoMes, type DadosDinheiro, type Vista } from '@/dados/regras/dinheiro';

const NOVO = '+novo';

/* ---------- o bolso criado pelo + das fichas, ainda sem nada dentro ----------
   O bolso mora em cada item (pocket, v172), então um bolso vazio não tem onde ficar no banco: ele fica guardado no aparelho,
   por casa e por pessoa, até o primeiro gasto, conta ou entrada entrar nele (aí ele passa a sair dos itens, bolsosDe). */
const chaveNovos = (casa: string, eu: string) => `homya-bolsos-novos-${casa}-${eu}`;
const novos: Record<string, string[]> = {};
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());
function mudarNovos(chave: string, f: (xs: string[]) => string[]) {
  novos[chave] = f(novos[chave] ?? []);
  avisar();
  gravar(chave, novos[chave].length ? novos[chave] : null);
}
const vazio: string[] = [];
/* os bolsos vazios guardados no aparelho, e como criar, renomear ou tirar um deles */
export function useBolsosNovos() {
  const { casaId, eu } = useDados();
  const chave = casaId && eu ? chaveNovos(casaId, eu) : '';
  useEffect(() => {
    if (chave && !(chave in novos)) ler<string[]>(chave, []).then(xs => !(chave in novos) && ((novos[chave] = Array.isArray(xs) ? xs : []), avisar()));
  }, [chave]);
  const lista = useSyncExternalStore(
    f => (ouvintes.add(f), () => ouvintes.delete(f)),
    () => (chave ? (novos[chave] ?? vazio) : vazio),
    () => vazio,
  );
  return {
    lista,
    criar: (b: string) => chave && mudarNovos(chave, xs => [...xs.filter(x => x !== b), b]),
    renomear: (velho: string, novo: string) => chave && mudarNovos(chave, xs => (xs.includes(velho) ? [...xs.filter(x => x !== velho && x !== novo), ...(novo ? [novo] : [])] : xs)),
  };
}
/* os bolsos criados pela pessoa: os que estão nos itens e os vazios que ela acabou de criar */
export { nomeDoBolsoNovo };
export function useMeusBolsos(d: Parameters<typeof bolsosDe>[0], eu: string) {
  const { lista } = useBolsosNovos();
  return useMemo(() => [...new Set([...bolsosDe(d, eu), ...lista])].sort((a, b) => a.localeCompare(b)), [d, eu, lista]);
}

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
            <Campo rotulo="Nome do bolso" value={nome} onChangeText={setNome} placeholder="Empresa, Viagem, Freela" maxLength={30} autoFocus onSubmitEditing={criar} />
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
  const bolsos = useMeusBolsos(d0, eu);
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
  const bolsos = useMeusBolsos(dd, eu ?? '');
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

/* o + das fichas dos bolsos em Dinheiro (Gus 02/11: o + cria um bolso, não um gasto): só o nome. O bolso entra nas fichas na
   hora, já aberto, e fica guardado no aparelho até o primeiro gasto, conta ou entrada entrar nele */
export function JanelaNovoBolso({ aberta, bolsos, aoFechar, aoCriar }: { aberta: boolean; bolsos: string[]; aoFechar: () => void; aoCriar: (b: string) => void }) {
  const { criar } = useBolsosNovos();
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    if (!aberta) (setNome(''), setErro(null));
  }, [aberta]);
  const salvar = () => {
    const r = nomeDoBolsoNovo(nome);
    if ('erro' in r) return setErro(r.erro);
    // o nome de um bolso que já existe só abre ele
    const ja = bolsos.find(b => b.toLowerCase() === r.nome.toLowerCase());
    if (!ja) criar(r.nome);
    aoCriar(ja ?? r.nome);
  };
  return (
    <Janela aberta={aberta} titulo="Novo bolso" aoFechar={aoFechar}>
      <Campo
        rotulo="Nome do bolso"
        value={nome}
        onChangeText={v => (setNome(v), setErro(null))}
        placeholder="Empresa, Viagem, Freela"
        maxLength={30}
        returnKeyType="done"
        onSubmitEditing={salvar}
        erro={erro ?? undefined}
      />
      <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
        Gastos, contas e entradas desse bolso ficam fora das contas da casa. Só você vê.
      </Texto>
      <Botao titulo="Criar bolso" onPress={salvar} />
    </Janela>
  );
}
