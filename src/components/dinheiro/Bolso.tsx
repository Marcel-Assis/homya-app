/* De qual bolso é o gasto, a conta ou a entrada (v172): Casa (a casa vê), Pessoal (só você) e os bolsos que a pessoa cria,
   como Empresa (só você). Uma linha só no lugar do "Quem vê": o toque abre as opções ali mesmo, e
   "Novo bolso…" abre o nome na própria linha, como o "Novo tipo…". */
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { Briefcase, House, Lock, Plus, Wallet } from 'lucide-react-native';
import { Botao, Campo, EscolhaChave, Escolha, Grupo, Janela, Texto, useAviso } from '@/components/ui';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { useBolsos } from '@/dados/bolsos';
import { usePerfil } from '@/dados/perfil';
import { fraseDoLimite } from '@/dados/regras/planos';
import { lerValor } from '@/dados/regras/compras';
import { useJanelaPlanos } from '@/components/eu/Plus';
import { BOLSO_CASA, BOLSO_PESSOAL, bolsosDe, nomeDoBolsoNovo, dadosDoBolso, nomeDoBolso, semBolsosCriados, totalDoMes, type DadosDinheiro, type Vista } from '@/dados/regras/dinheiro';

const NOVO = '+novo';

/* os bolsos criados pela pessoa: os que estão nos itens e os guardados em pockets (v174), mesmo vazios */
export { nomeDoBolsoNovo };
export function useMeusBolsos(d: Parameters<typeof bolsosDe>[0], eu: string) {
  const { lista } = useBolsos();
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
  // no Grátis, só Pessoal e Casa: Novo bolso… abre o Plus (Gus 02/11)
  const { cheio } = usePerfil();
  const planos = useJanelaPlanos();
  const { criar: guardar } = useBolsos();
  const todos = [...new Set([...bolsos, ...(valor && valor !== BOLSO_CASA ? [valor] : [])])].sort((a, b) => a.localeCompare(b));
  const criar = () => {
    const n = nome.replace(/\s+/g, ' ').trim();
    if (!n) return;
    const b = `${n[0].toUpperCase()}${n.slice(1)}`.slice(0, 30);
    // "Casa" e "Pessoal" já existem: escrever um deles escolhe o que já existe
    if (!/^(casa|pessoal)$/i.test(b) && !todos.includes(b)) guardar(b); // o bolso novo entra em pockets (v174) junto com o item
    aoMudar(/^casa$/i.test(b) ? BOLSO_CASA : /^pessoal$/i.test(b) ? '' : b);
    setNovo(false);
    setNome('');
    aoFechar();
  };
  return (
    <>
      <Escolha
        titulo="Bolso"
      icone={Wallet}
      opcoes={[[BOLSO_CASA, 'Casa'], ['', 'Pessoal'], ...todos.map(b => [b, b] as [string, string]), [NOVO, 'Novo bolso…']]}
      valor={novo ? NOVO : valor}
      mostra={nomeDoBolso(valor)}
      aoEscolher={b => (b === NOVO ? (cheio('bolsos') ? planos.abrir(fraseDoLimite('bolsos')) : setNovo(true)) : (setNovo(false), aoMudar(b), aoFechar()))}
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
      {planos.janela}
    </>
  );
}

/* A chave "Quem vê" (era "De quem é"; agora com as mesmas palavras do Quem vê das tarefas, A casa | Só eu, pente fino de UX, Gus 13/12/2026) no alto da conta, do gasto e da entrada (Gus 12/12/2026, DEC-M-124): Casa · Pessoal · os bolsos criados,
   de um toque, com a frase de quem vê embaixo. No Plus, "Novo" abre o nome ali mesmo; no Grátis não aparece (bolso extra é do Plus).
   Diferente do Quem vê das tarefas, aparece também para quem mora sozinho: o bolso separa a casa do pessoal mesmo assim. */
/* a escolha do bolso saiu (Gus 22/12/2026, DEC-M-228: no Homya tudo é da casa; o dinheiro pessoal vai para o Nivo): tudo nasce na Casa */
export function ChaveBolso(_p: { valor: string; bolsos: string[]; aoMudar: (b: string) => void; nota: string }) {
  return null;
}
export function ChaveBolsoAntiga({ valor, bolsos, aoMudar, nota }: { valor: string; bolsos: string[]; aoMudar: (b: string) => void; nota: string }) {
  const [novo, setNovo] = useState(false);
  const [nome, setNome] = useState('');
  const { cheio } = usePerfil();
  const { criar: guardar } = useBolsos();
  const todos = [...new Set([...bolsos, ...(valor && valor !== BOLSO_CASA ? [valor] : [])])].sort((a, b) => a.localeCompare(b));
  const criar = () => {
    const n = nome.replace(/\s+/g, ' ').trim();
    if (!n) return;
    const b = `${n[0].toUpperCase()}${n.slice(1)}`.slice(0, 30);
    if (!/^(casa|pessoal)$/i.test(b) && !todos.includes(b)) guardar(b);
    aoMudar(/^casa$/i.test(b) ? BOLSO_CASA : /^pessoal$/i.test(b) ? '' : b);
    setNovo(false);
    setNome('');
  };
  return (
    <>
      <EscolhaChave<string>
        rotulo="Quem vê"
        opcoes={[
          { v: BOLSO_CASA, titulo: 'A casa', icone: House },
          { v: '', titulo: 'Só eu', icone: Lock },
          ...todos.map(b => ({ v: b, titulo: b, icone: Briefcase })),
          ...(cheio('bolsos') ? [] : [{ v: NOVO, titulo: 'Novo', icone: Plus }]),
        ]}
        valor={novo ? NOVO : valor}
        aoMudar={b => (b === NOVO ? setNovo(true) : (setNovo(false), aoMudar(b)))}
        nota={novo ? undefined : nota}
        notaIcone={valor === BOLSO_CASA ? House : Lock}
      />
      {novo ? (
        <View className="-mt-2 mb-4">
          <Campo rotulo="Nome do bolso" value={nome} onChangeText={setNome} placeholder="Empresa, Viagem, Freela" maxLength={30} autoFocus onSubmitEditing={criar} />
          <Botao titulo="Criar bolso" tipo="contorno" pequeno onPress={criar} />
        </View>
      ) : null}
    </>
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

/* o filtro dos bolsos em Finanças e nas Análises: Pessoal · Casa · os criados (Empresa…) · Tudo. Devolve os dados já recortados
   e a vista para as contas de sempre. Morando junto, Pessoal é a vista "eu" (o seu e a sua parte da casa) sem os bolsos criados;
   sozinho(a), é só o pessoal, com a renda que sobra depois da Casa (k: o mês dessa conta; sem ele, sem renda). */
export function useFiltroDeBolso(d0: DadosDinheiro, eu: string, varios: boolean, k: string | null, hoje: string, inicio: Vista, bolsoInicial?: string | null) {
  const [vistaSel, setVista] = useState<Vista>(inicio);
  const [bolsoSel, setBolso] = useState<string | null>(bolsoInicial ?? null);
  const bolsos = useMeusBolsos(d0, eu);
  const { cfg: cfgDe } = useBolsos();
  const temPessoal = !varios && (d0.gastos.some(x => x.private) || d0.contas.some(c => !!c.private) || d0.extras.some(x => x.private));
  const bolso = bolsoSel != null && (bolsoSel === BOLSO_PESSOAL ? !varios : bolsos.includes(bolsoSel)) ? bolsoSel : null;
  const vista: Vista = bolso != null ? 'tudo' : varios || vistaSel !== 'eu' ? vistaSel : 'tudo';
  const livre = useMemo(() => (bolso === BOLSO_PESSOAL && k ? totalDoMes(d0, k, eu, hoje, 'casa').sobra : undefined), [bolso, d0, k, eu, hoje]);
  const d = useMemo(
    () => (bolso != null ? dadosDoBolso(d0, bolso, eu, livre, cfgDe(bolso)) : vista === 'eu' && bolsos.length ? semBolsosCriados(d0) : d0),
    [d0, bolso, eu, livre, vista, bolsos.length, cfgDe],
  );
  /* a Casa primeiro (redesenho aprovado pelo Gus em 10/12/2026: o foco do Homya é a casa); Pessoal e Tudo seguem ao lado */
  const filtros: [string, string][] = [
    ['casa', 'Casa'],
    ...(varios ? [['eu', 'Pessoal'] as [string, string]] : temPessoal || bolsos.length ? [['b:', 'Pessoal'] as [string, string]] : []),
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
      ? sozinho ? 'Entra no mercado da casa, em Finanças.' : 'Entra no mercado da casa. Todos da casa veem.'
      : `Entra no bolso ${nomeDoBolso(valor)}, fora do mercado da casa.${sozinho ? '' : ' Só você vê a compra no Histórico.'}`;
  return (
    <Grupo nota={nota} className={className}>
      <EscolhaBolso valor={valor} bolsos={bolsos} aoMudar={aoMudar} aberta={aberta} aoAbrir={() => setAberta(x => !x)} aoFechar={() => setAberta(false)} />
    </Grupo>
  );
}

/* o + das fichas dos bolsos em Finanças (Gus 02/11: o + cria um bolso, não um gasto): só o nome. O bolso entra nas fichas na
   hora, já aberto, e fica guardado em pockets (v174), mesmo vazio */
export function JanelaNovoBolso({ aberta, bolsos, aoFechar, aoCriar }: { aberta: boolean; bolsos: string[]; aoFechar: () => void; aoCriar: (b: string) => void }) {
  const { criar } = useBolsos();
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

/* a renda do mês de um bolso criado (Empresa…): o que entra todo mês nele, como o pró-labore. Só o valor; a sobra do bolso sai
   dela mais as entradas do mês. Vazio tira a renda */
export function JanelaRendaDoBolso({ bolso, aberta, aoFechar }: { bolso: string | null; aberta: boolean; aoFechar: () => void }) {
  const { cfg, configurar } = useBolsos();
  const aviso = useAviso();
  const atual = bolso ? (cfg(bolso)?.income ?? null) : null;
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    if (aberta) (setValor(atual ? atual.toFixed(2).replace('.', ',') : ''), setErro(null));
  }, [aberta, atual]);
  const salvar = () => {
    if (!bolso) return;
    const v = valor.trim() ? lerValor(valor) : null;
    if (valor.trim() && (v == null || Number.isNaN(v) || v < 0)) return setErro('Escreva só o valor, como 3.000 ou 2.500,50.');
    if ((v ?? null) === (atual ?? null)) return aoFechar();
    const desfazer = configurar(bolso, { income: v });
    aoFechar();
    aviso(v ? `Renda de ${bolso} salva` : `Renda de ${bolso} tirada`, { desfazer });
  };
  return (
    <Janela aberta={aberta} titulo={bolso ? `Renda de ${bolso}` : 'Renda do bolso'} aoFechar={aoFechar}>
      <Campo
        rotulo="Quanto entra por mês (R$)"
        value={valor}
        onChangeText={v => (setValor(v), setErro(null))}
        placeholder="0,00"
        keyboardType="decimal-pad"
        mascara="decimal"
        returnKeyType="done"
        onSubmitEditing={salvar}
        erro={erro ?? undefined}
      />
      <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
        O que entra todo mês nesse bolso, como o que você tira da Empresa. A sobra do bolso é essa renda, mais o que entrar no mês, menos o que sair. Só você vê.
      </Texto>
      <Botao titulo="Salvar" onPress={salvar} />
    </Janela>
  );
}
