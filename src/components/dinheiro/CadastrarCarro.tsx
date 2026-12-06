/* "Cadastrar o carro" (Gus, 31/10): o carro ou a moto em etapas na primeira vez, como o Montar o seu mês. Qual é → quanto marca o
   painel → verba do combustível → gastos que se repetem → pronto. Nada é gravado até o fim; no fim tudo entra pelas funções de sempre
   (cadastrar, anotarKm, novoItem) e o aviso tem um Desfazer só. Mudar o carro depois continua na janela de um passo (JanelaCadastro).
   As regras moram em dados/regras/cadastrarCarro.ts. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check, Circle, Fuel, Gauge, Wrench } from 'lucide-react-native';

import { Campo, Capa, Etapas, Fichas, Grupo, Icone, Linha, QuemVe, Segmentado, Texto, useAviso } from '@/components/ui';
import { useCarro } from '@/dados/carro';
import { useDados } from '@/dados/dados';
import {
  ETAPAS_DO_CARRO,
  GASTOS_MARCADOS,
  gastosSugeridos,
  itemDoGasto,
  kmDoPainel,
  nomeDoCarro,
  outraEtapaDoCarro,
  SUGESTOES_VERBA,
  verbaDigitada,
} from '@/dados/regras/cadastrarCarro';
import { kmTexto, PERIODOS, VEICULO, type Carro } from '@/dados/regras/carro';
import { brl } from '@/lib/datas';

const reais = (v: number) => brl(v).replace(/,00$/, '');
const textoDoMeses = (m: number) => (m % 12 === 0 ? (m === 12 ? 'todo ano' : `a cada ${m / 12} anos`) : `a cada ${m} meses`);

export function CadastrarCarro({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const { cadastrar, anotarKm, novoItem } = useCarro();
  const aviso = useAviso();
  const casa = dados.membros.length > 1;

  const [i, setI] = useState(0);
  const [tipo, setTipo] = useState<'car' | 'moto'>('car');
  const [nome, setNome] = useState('');
  const [soEu, setSoEu] = useState(false);
  const [quemAberta, setQuemAberta] = useState(false);
  const [km, setKm] = useState('');
  const [per, setPer] = useState('week');
  const [un, setUn] = useState<'l' | 'r'>('l');
  const [verba, setVerba] = useState('');
  const [gastos, setGastos] = useState<string[]>(GASTOS_MARCADOS);
  const [erro, setErro] = useState<string | null>(null);
  const etapa = ETAPAS_DO_CARRO[i];
  const V = VEICULO[tipo];
  const K = kmDoPainel(km);
  const B = verbaDigitada(verba, un);
  const porPer = PERIODOS.find(x => x[0] === per)![2];
  const sugeridos = gastosSugeridos(tipo);

  const fechar = () => (setI(0), setErro(null), aoFechar());
  const voltar = () => (setErro(null), setI(n => outraEtapaDoCarro(n, -1)));
  const seguir = () => (setErro(null), setI(n => outraEtapaDoCarro(n, 1)));

  const continuar = () => {
    if (etapa === 'qual') {
      const [, e] = nomeDoCarro(nome, V.ex);
      return e ? setErro(e) : seguir();
    }
    if (etapa === 'km') return Number.isNaN(K) ? setErro('Escreva o km do painel, como 52340.') : seguir();
    if (etapa === 'verba') return Number.isNaN(B) ? setErro(un === 'l' ? 'Escreva os litros, como 40.' : 'Escreva o valor, como 300,00.') : seguir();
    if (etapa === 'gastos') return seguir();
    salvar();
  };

  /* pronto: grava tudo de uma vez, com um Desfazer só */
  const salvar = () => {
    if (!eu) return;
    const [n] = nomeDoCarro(nome, V.ex);
    const r = cadastrar({
      name: n!,
      kind: tipo,
      private: casa && soEu,
      ...(B ? { budget: B, budget_unit: un, budget_period: per } : {}),
    });
    const c = { id: r.id, kind: tipo } as Carro;
    const volta: (() => void)[] = [r.desfazer];
    if (K) volta.push(anotarKm(c, K));
    for (const g of gastos) volta.push(novoItem(c, itemDoGasto(g, tipo), null));
    fechar();
    aviso(`${V.nome} cadastrad${tipo === 'moto' ? 'a' : 'o'}`, { desfazer: () => [...volta].reverse().forEach(f => f()) });
  };
  const pular = () => {
    if (etapa === 'km') setKm('');
    if (etapa === 'verba') setVerba('');
    seguir();
  };

  let pergunta = '';
  let sub = '';
  let corpo: React.ReactNode = null;
  if (etapa === 'qual') {
    pergunta = 'Qual é o seu veículo?';
    sub = 'O nome aparece em Dinheiro e no Hoje, quando vence a troca de óleo ou a revisão.';
    corpo = (
      <>
        <View className="mb-5">
          <Segmentado
            rotulo="Tipo"
            opcoes={[
              ['car', 'Carro'],
              ['moto', 'Moto'],
            ]}
            valor={tipo}
            aoMudar={t => (setTipo(t), setGastos(GASTOS_MARCADOS))}
          />
        </View>
        <Campo rotulo="Nome" value={nome} onChangeText={v => (setNome(v), setErro(null))} placeholder={`Ex.: ${V.ex}`} maxLength={40} returnKeyType="done" />
        {casa ? (
          <Grupo>
            <QuemVe soEu={soEu} aoMudar={setSoEu} aberta={quemAberta} aoAbrir={() => setQuemAberta(x => !x)} />
          </Grupo>
        ) : null}
      </>
    );
  } else if (etapa === 'km') {
    pergunta = 'Quanto marca o painel?';
    sub = 'Com o km de hoje, o Homya calcula quanto você roda por dia e avisa a revisão a cada tantos km.';
    corpo = (
      <Campo
        rotulo="Km do painel"
        value={km}
        onChangeText={v => (setKm(v.replace(/\D/g, '').slice(0, 9)), setErro(null))}
        keyboardType="number-pad"
        placeholder="Ex.: 52340"
      />
    );
  } else if (etapa === 'verba') {
    pergunta = 'Quanto vai para o combustível?';
    sub = 'O limite mostra quanto ainda dá para gastar até o fim do período. Em litros, ele acompanha o preço da bomba.';
    const sug = SUGESTOES_VERBA[un][per];
    corpo = (
      <>
        <View className="mb-4">
          <Segmentado rotulo="Vale para" opcoes={PERIODOS.map(x => [x[0], x[1]] as [string, string])} valor={per} aoMudar={v => (setPer(v), setVerba(''))} />
        </View>
        <View className="mb-5">
          <Segmentado
            rotulo="Como definir"
            opcoes={[
              ['l', 'Em litros'],
              ['r', 'Em reais'],
            ]}
            valor={un}
            aoMudar={v => (setUn(v), setVerba(''))}
          />
        </View>
        <Fichas
          rotulo="Sugestões"
          opcoes={sug.map(x => [String(x), un === 'l' ? `${x} L` : reais(x)] as [string, string])}
          valor={verba}
          aoTocar={v => (setVerba(v), setErro(null))}
          className="mb-5"
        />
        <Campo
          rotulo={un === 'l' ? `Outro (litros ${porPer})` : `Outro (R$ ${porPer})`}
          value={verba}
          onChangeText={v => (setVerba(v), setErro(null))}
          keyboardType="decimal-pad"
          mascara="decimal"
          placeholder="0,00"
        />
      </>
    );
  } else if (etapa === 'gastos') {
    pergunta = 'O que você quer lembrar?';
    sub = 'O Homya avisa uma semana antes, pela data ou pelo km, o que vier primeiro. Você ajusta cada um depois.';
    corpo = (
      <Grupo>
        {sugeridos.map(([t, m, k]) => {
          const on = gastos.includes(t),
            quando = `${textoDoMeses(m)}${k ? ` ou ${kmTexto(k)} km` : ''}`;
          return (
            <Pressable
              key={t}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${t}, ${quando}`}
              onPress={() => setGastos(g => (g.includes(t) ? g.filter(x => x !== t) : [...g, t]))}
              className="min-h-toque flex-row items-center gap-3 px-4 py-2 active:bg-accent">
              <Icone icone={on ? Check : Circle} tamanho={20} cor={on ? 'primary' : 'muted-foreground'} />
              <View className="flex-1">
                <Texto>{t}</Texto>
                <Texto estilo="detalhe" tom="suave">
                  {quando}
                </Texto>
              </View>
            </Pressable>
          );
        })}
      </Grupo>
    );
  } else {
    pergunta = `${tipo === 'moto' ? 'Sua moto está pronta' : 'Seu carro está pronto'}`;
    sub = 'Confira e salve. Abastecer fica a um toque, no + e na página do carro.';
    corpo = (
      <>
        <Capa rotulo={V.nome} className="mb-6">
          <Texto estilo="numero" className="-mt-1 text-capa-texto">
            {nomeDoCarro(nome, V.ex)[0] ?? V.nome}
          </Texto>
          <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
            {casa ? (soEu ? 'Só você vê.' : 'A casa vê e anota os abastecimentos.') : 'Seu, em Dinheiro.'}
          </Texto>
        </Capa>
        <Grupo rotulo="O que vai entrar">
          <Linha icone={Gauge} titulo="Km do painel" valor={K ? kmTexto(K) : 'depois'} />
          <Linha icone={Fuel} titulo="Limite" valor={B ? `${un === 'l' ? `${B} L` : reais(B)} ${porPer}` : 'sem limite'} />
          <Linha icone={Wrench} titulo="Lembretes" valor={gastos.length ? String(gastos.length) : 'nenhum'} />
        </Grupo>
      </>
    );
  }

  return (
    <Etapas
      aberta={aberta}
      i={i}
      n={ETAPAS_DO_CARRO.length}
      pergunta={pergunta}
      sub={sub}
      botao={etapa === 'pronto' ? `Cadastrar ${V.o}` : 'Continuar'}
      aoContinuar={continuar}
      aoVoltar={voltar}
      aoFechar={fechar}
      aoPular={etapa === 'km' || etapa === 'verba' ? pular : undefined}
      erro={erro}>
      {corpo}
    </Etapas>
  );
}
