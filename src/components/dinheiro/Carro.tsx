/* As janelas do carro (js/carro.js do PWA): cadastrar ou mudar o carro (ou a moto), abastecer (ou mudar um abastecimento), a verba
   do combustível, o km de hoje e o gasto que se repete (novo, ou aberto: quando vence, quanto custou cada vez, Marcar como feita).
   Campos na ordem o quê → quando → quem → como; o botão principal no fim dos campos; Excluir embaixo, com Desfazer. */
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Bell, Calendar, Fuel, Gauge, Repeat, Undo2, User } from 'lucide-react-native';

import { Botao, Campo, Escolha, Grupo, Icone, Janela, MaisOpcoes, PilulasEscolha, PilulasProntas, QuemVe, Segmentado, Texto, useAviso } from '@/components/ui';
import { useCarro } from '@/dados/carro';
import { useDados } from '@/dados/dados';
import { lerValor } from '@/dados/regras/compras';
import { avisoPouco } from '@/dados/regras/dinheiro';
import { SUGESTOES_VERBA } from '@/dados/regras/cadastrarCarro';
import {
  COMBUSTIVEIS,
  nomeCombustivel,
  combustivel,
  PERIODOS,
  avisoDoKm,
  detalheDoItem,
  etanol,
  historico,
  kmAgora,
  kmTexto,
  lerData,
  palavraUnidade,
  preco,
  precoBomba,
  proximaVez,
  qtd,
  sugestoes,
  unidade,
  veiculo,
  type Abastecimento,
  type Carro,
  type ItemCarro,
} from '@/dados/regras/carro';
import { brl, curto, hojeStr, nomeMes, somarDias } from '@/lib/datas';

const escrito = (v: number | null | undefined) => (v == null ? '' : v.toFixed(2).replace('.', ','));
const numero = (t: string) => {
  const s = t.trim(),
    n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s);
  return s && Number.isFinite(n) && n > 0 ? n : null;
};
const kmDe = (t: string) => {
  const n = parseInt(t.replace(/\D/g, ''), 10);
  return t.trim() && Number.isFinite(n) ? n : null;
};

function Rotulo({ children }: { children: string }) {
  return (
    <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
      {children}
    </Texto>
  );
}
function Nota({ children }: { children: string }) {
  return (
    <Texto estilo="detalhe" tom="suave" className="mb-5 mt-2 px-2">
      {children}
    </Texto>
  );
}
/* fichas de um toque (as sugestões) */
function Fichas({ opcoes, valor, aoEscolher }: { opcoes: [string, string][]; valor: string; aoEscolher: (v: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-4 mb-5 grow-0" contentContainerClassName="gap-2 px-4">
      {opcoes.map(([v, l]) => (
        <Pressable
          key={v}
          accessibilityRole="button"
          accessibilityState={{ selected: valor === v }}
          onPress={() => aoEscolher(v)}
          className={`min-h-toque justify-center rounded-full border px-4 ${valor === v ? 'border-primary bg-secondary' : 'border-border bg-card active:bg-accent'}`}>
          <Texto estilo="detalhe" className={valor === v ? 'font-semi text-secondary-foreground' : 'font-media'}>
            {l}
          </Texto>
        </Pressable>
      ))}
    </ScrollView>
  );
}
const dias = (hoje: string): [string, string][] => [
  [hoje, 'Hoje'],
  [somarDias(hoje, -1), 'Ontem'],
  [somarDias(hoje, -2), 'Anteontem'],
];

/* ---------- cadastrar ou mudar o carro ---------- */
export function JanelaCadastro({ aberta, carro, aoFechar, aoCriar }: { aberta: boolean; carro: Carro | null; aoFechar: () => void; aoCriar?: () => void }) {
  return (
    <Janela aberta={aberta} titulo={carro ? veiculo(carro).nome : 'Carro ou moto'} aoFechar={aoFechar}>
      {aberta ? <Cadastro key={carro?.id ?? 'novo'} carro={carro} aoFechar={aoFechar} aoCriar={aoCriar} /> : null}
    </Janela>
  );
}
function Cadastro({ carro, aoFechar, aoCriar }: { carro: Carro | null; aoFechar: () => void; aoCriar?: () => void }) {
  const { dados, eu } = useDados();
  const { cadastrar, mudarCarro, excluirCarro } = useCarro();
  const aviso = useAviso();
  const [tipo, setTipo] = useState<'car' | 'moto'>(carro?.kind === 'moto' ? 'moto' : 'car');
  const [nome, setNome] = useState(carro?.name ?? '');
  const [soEu, setSoEu] = useState(!!carro?.private);
  const [quemAberta, setQuemAberta] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const V = veiculo({ kind: tipo } as Carro),
    casa = dados.membros.length > 1;
  const salvar = () => {
    const n = nome.replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!n) return setErro(`Escreva um nome, como ${V.ex.split(',')[0]}.`);
    const priv = casa ? soEu : !!carro?.private;
    if (carro && priv && !carro.private && carro.created_by && carro.created_by !== eu) return setErro(`Só quem cadastrou ${V.o} pode deixar só para si.`);
    if (!carro) {
      const r = cadastrar({ name: n, kind: tipo, private: priv });
      aoFechar();
      aoCriar?.();
      return aviso(`${V.nome} cadastrad${tipo === 'moto' ? 'a' : 'o'}`, { desfazer: r.desfazer });
    }
    aoFechar();
    if (n !== carro.name || priv !== !!carro.private || tipo !== (carro.kind || 'car'))
      aviso('Alterações salvas', { desfazer: mudarCarro(carro, { name: n, kind: tipo, private: priv }) });
  };
  return (
    <View>
      <View className="mb-5">
        <Segmentado
          rotulo="Tipo"
          opcoes={[
            ['car', 'Carro'],
            ['moto', 'Moto'],
          ]}
          valor={tipo}
          aoMudar={setTipo}
        />
      </View>
      <Campo rotulo="Nome" value={nome} onChangeText={v => (setNome(v), setErro(null))} placeholder={`Ex.: ${V.ex}`} maxLength={40} erro={erro} />
      {casa ? (
        <>
          <Grupo className="mb-2">
            <QuemVe soEu={soEu} aoMudar={setSoEu} aberta={quemAberta} aoAbrir={() => setQuemAberta(x => !x)} />
          </Grupo>
          <Nota>{soEu ? `Só você vê ${V.o}, os abastecimentos e os gastos.` : 'Todos da casa veem e anotam os abastecimentos.'}</Nota>
        </>
      ) : null}
      <Botao titulo={carro ? 'Salvar' : 'Cadastrar'} onPress={salvar} />
      {carro ? (
        <Botao
          titulo={`Excluir ${V.o}`}
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            aoFechar();
            aviso(`${carro.name} excluído, com o histórico`, { desfazer: excluirCarro(carro) });
          }}
        />
      ) : null}
    </View>
  );
}

/* ---------- abastecer ---------- */
export function JanelaAbastecer({ alvo, carro, aoFechar }: { alvo: { l: Abastecimento | null } | null; carro: Carro; aoFechar: () => void }) {
  const el = alvo?.l?.fuel === 'k';
  return (
    <Janela aberta={!!alvo} titulo={alvo?.l ? (el ? 'Recarga' : 'Abastecimento') : 'Abastecer'} aoFechar={aoFechar}>
      {alvo ? <Abastecer key={alvo.l?.id ?? 'novo'} l={alvo.l} c={carro} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
/* inicial: "gasolina 200" anotado no Novo gasto vira abastecimento com o valor, o dia e o combustível do nome */
export function Abastecer({ l, c, aoFechar, inicial }: { l: Abastecimento | null; c: Carro; aoFechar: () => void; inicial?: { valor: number | null; dia: string; titulo: string } }) {
  const { dados, eu } = useDados();
  const { abastecer, mudarAbastecimento, excluirAbastecimento } = useCarro();
  const aviso = useAviso();
  const hoje = hojeStr(),
    ls = dados.abastecimentos;
  const doNome = inicial && (/etanol|[áa]lcool/i.test(inicial.titulo) ? 'e' : /diesel/i.test(inicial.titulo) ? 'd' : null);
  const [fuel, setFuel] = useState(l?.fuel ?? doNome ?? combustivel(c, ls));
  const [valor, setValor] = useState(escrito(l?.amount ?? inicial?.valor));
  const [litros, setLitros] = useState(l && Number(l.price) > 0 ? String(Math.round((l.amount / Number(l.price)) * 100) / 100).replace('.', ',') : '');
  const [cheio, setCheio] = useState(l ? l.full_tank !== false : true);
  const [km, setKm] = useState(l?.km != null ? String(l.km) : '');
  const [dia, setDia] = useState(l?.on_day ?? inicial?.dia ?? hoje);
  const [quem, setQuem] = useState(l?.paid_by ?? l?.created_by ?? eu ?? '');
  const [erro, setErro] = useState<{ campo: 'valor' | 'litros' | 'km'; frase: string } | null>(null);
  const f = fuel,
    eletrico = f === 'k',
    uw = palavraUnidade(f);
  const v = lerValor(valor),
    lt = numero(litros),
    ultimo = preco(c, ls, f);
  const p = v && !Number.isNaN(v) && v > 0 && lt ? Math.round((v / lt) * 1000) / 1000 : ultimo;
  const E = etanol(c, ls);
  // o que a conta diz enquanto digita: o preço do litro, ou os litros pelo preço do último abastecimento
  const linhaPreco = (() => {
    if (!(v && !Number.isNaN(v) && v > 0 && p > 0)) return null;
    const base = lt
      ? `${eletrico ? 'kWh' : 'Litro'} a R$ ${precoBomba(p)}.`
      : `Cerca de ${qtd(v / p, f)} a R$ ${precoBomba(p)} o ${uw}, o preço ${eletrico ? 'da última recarga' : 'do último abastecimento'}.`;
    if (!E) return base;
    const razao = E.proprio ? E.ke! / E.kg! : 0.7;
    if (f === 'e') {
      const pg = preco(c, ls, 'g');
      if (!pg) return base;
      const lim = Math.round(pg * razao * 100) / 100;
      return `${base} ${p <= lim ? 'O etanol compensa.' : `A gasolina rende mais (o etanol compensa até ${brl(lim)}).`}`;
    }
    if (f === 'g' && preco(c, ls, 'e')) return `${base} Com a gasolina a R$ ${precoBomba(p)}, o etanol compensa até ${brl(Math.round(p * razao * 100) / 100)}.`;
    return base;
  })();
  const K = kmDe(km),
    avisoKm = avisoDoKm(c, ls, dados.itensCarro, K, dia, l?.id),
    L = kmAgora(c, ls, dados.itensCarro, hoje);
  const salvar = () => {
    if (!(v && !Number.isNaN(v) && v > 0) || v >= 100000) return setErro({ campo: 'valor', frase: 'Escreva quanto deu, como 200,00.' });
    if (litros.trim() && !lt) return setErro({ campo: 'litros', frase: eletrico ? 'Escreva os kWh, como 40 ou 38,5.' : 'Escreva os litros, como 40 ou 38,5.' });
    if (!(p > 0)) return setErro({ campo: 'litros', frase: eletrico ? 'Escreva quantos kWh foram, como 40.' : 'Escreva quantos litros foram, como 40.' });
    if (p >= 50) return setErro({ campo: lt ? 'litros' : 'valor', frase: `Confira: daria ${brl(p)} o ${uw}.` });
    if (K != null && K >= 10000000) return setErro({ campo: 'km', frase: 'Escreva o km do painel, como 52340.' });
    const row = { fuel: f, amount: Math.round(v * 100) / 100, price: p, full_tank: cheio, km: K, on_day: dia, paid_by: quem || eu || '' };
    aoFechar();
    if (l) {
      const mudou = (Object.keys(row) as (keyof typeof row)[]).some(k => (row[k] ?? null) !== ((l as Record<string, unknown>)[k] ?? null));
      if (mudou) aviso('Alterações salvas', { desfazer: mudarAbastecimento(l, row) });
      return;
    }
    const semKm = cheio && K == null ? `. Sem o km, ${eletrico ? 'esta recarga fica fora do km por kWh' : 'este tanque fica fora do km por litro'}` : '';
    aviso(`${eletrico ? 'Recarga salva' : 'Abastecimento salvo'}: ${qtd(row.amount / p, f)}${semKm}`, { desfazer: abastecer(c, row) });
  };
  const membros = dados.membros;
  return (
    <View>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Campo
            rotulo="Quanto deu (R$)"
            value={valor}
            onChangeText={x => (setValor(x), setErro(null))}
            mascara="decimal"
            placeholder="0,00"
            erro={erro?.campo === 'valor' ? erro.frase : null}
            aviso={erro?.campo === 'valor' ? undefined : avisoPouco(valor)}
          />
        </View>
        <View className="w-28">
          <Campo
            rotulo={eletrico ? 'kWh' : 'Litros'}
            value={litros}
            onChangeText={x => (setLitros(x), setErro(null))}
            mascara="decimal"
            placeholder="40"
            maxLength={6}
            erro={erro?.campo === 'litros' ? erro.frase : null}
          />
        </View>
      </View>
      {linhaPreco ? (
        <Texto estilo="detalhe" tom="suave" className="-mt-2 mb-4 px-2" accessibilityLiveRegion="polite">
          {linhaPreco}
        </Texto>
      ) : null}
      {/* formulários simples (DEC-M-116): valor e litros à vista; combustível, tanque cheio, dia e quem pagou já vêm escolhidos em
          pílulas; o km do painel fica em Mais detalhes (o resumo lembra que, com o tanque cheio, ele mede o consumo) */}
      <PilulasProntas
        itens={[
          {
            id: 'comb',
            rotulo: 'Combustível',
            icone: Fuel,
            valor: nomeCombustivel(f),
            conteudo: fechar => <PilulasEscolha rotulo="Combustível" opcoes={COMBUSTIVEIS.map(([v, titulo]) => ({ v, titulo }))} valor={f} aoEscolher={v => (fechar(), setFuel(v))} />,
          },
          {
            id: 'cheio',
            rotulo: eletrico ? 'Carregou até 100%' : 'Encheu o tanque',
            icone: Gauge,
            valor: cheio ? (eletrico ? 'Carga completa' : 'Tanque cheio') : eletrico ? 'Carga parcial' : 'Não encheu',
            conteudo: fechar => (
              <PilulasEscolha
                rotulo={eletrico ? 'Carregou até 100%' : 'Encheu o tanque'}
                opcoes={[
                  { v: 's', titulo: 'Sim' },
                  { v: 'n', titulo: 'Não' },
                ]}
                valor={cheio ? 's' : 'n'}
                aoEscolher={v => (fechar(), setCheio(v === 's'))}
              />
            ),
          },
          {
            id: 'quando',
            rotulo: 'Quando',
            icone: Calendar,
            valor: (dias(hoje).find(x => x[0] === dia)?.[1] ?? curto(dia)),
            conteudo: fechar => (
              <PilulasEscolha
                rotulo="Quando"
                opcoes={(dias(hoje).some(x => x[0] === dia) ? dias(hoje) : [...dias(hoje).slice(0, 2), [dia, curto(dia)] as [string, string]]).map(([v, titulo]) => ({ v, titulo }))}
                valor={dia}
                aoEscolher={v => (fechar(), setDia(v))}
              />
            ),
          },
          membros.length > 1
            ? {
                id: 'quem',
                rotulo: 'Quem pagou',
                icone: User,
                valor: quem === eu ? 'Você pagou' : `${membros.find(m => m.user_id === quem)?.display_name.split(' ')[0] ?? 'Alguém'} pagou`,
                conteudo: fechar => (
                  <PilulasEscolha
                    rotulo="Quem pagou"
                    opcoes={membros.map(m => ({ v: m.user_id, titulo: m.user_id === eu ? 'Você' : m.display_name.split(' ')[0], rosto: { nome: m.display_name, uid: m.user_id, emoji: m.avatar } }))}
                    valor={quem}
                    aoEscolher={v => (fechar(), setQuem(v))}
                  />
                ),
              }
            : null,
        ]}
      />
      <MaisOpcoes
        key={erro?.campo === 'km' ? 'aberta' : 'fechada'}
        resumo={cheio ? `Km do painel, para medir o km por ${uw}` : 'Km do painel'}
        valor={km.trim() ? `${km} km` : undefined}
        aberta={erro?.campo === 'km'}>
      <Campo
        rotulo={cheio ? 'Km do painel' : 'Km do painel (opcional)'}
        value={km}
        onChangeText={x => (setKm(x.replace(/\D/g, '').slice(0, 9)), setErro(null))}
        keyboardType="number-pad"
        placeholder={L ? `Cerca de ${kmTexto(L.km)}` : 'Ex.: 52340'}
        erro={erro?.campo === 'km' ? erro.frase : null}
        aviso={avisoKm ?? undefined}
      />
      <Nota>
        {cheio
          ? K != null
            ? `Com o km de ${eletrico ? 'duas cargas completas' : 'dois tanques cheios'}, o Homya calcula o km por ${uw}.`
            : `Para medir o km por ${uw}, anote o km do painel.`
          : `O km por ${uw} é medido de ${eletrico ? 'uma carga completa à outra' : 'um tanque cheio ao outro'}.`}
      </Nota>
      </MaisOpcoes>
      <View className="h-2" />
      <Botao titulo={l ? 'Salvar' : eletrico ? 'Salvar recarga' : 'Salvar abastecimento'} onPress={salvar} />
      {l ? (
        <Botao
          titulo={eletrico ? 'Excluir recarga' : 'Excluir abastecimento'}
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            aoFechar();
            aviso(eletrico ? 'Recarga excluída' : 'Abastecimento excluído', { desfazer: excluirAbastecimento(l) });
          }}
        />
      ) : null}
    </View>
  );
}

/* ---------- a verba do combustível ---------- */
export function JanelaVerba({ aberta, carro, aoFechar }: { aberta: boolean; carro: Carro; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Limite do combustível" aoFechar={aoFechar}>
      {aberta ? <Verba c={carro} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function Verba({ c, aoFechar }: { c: Carro; aoFechar: () => void }) {
  const { dados } = useDados();
  const { mudarCarro } = useCarro();
  const aviso = useAviso();
  const ls = dados.abastecimentos,
    f = ls.some(l => l.car_id === c.id && l.fuel === 'k') && ls.filter(l => l.car_id === c.id).every(l => l.fuel === 'k') ? 'k' : 'g';
  const [per, setPer] = useState(PERIODOS.some(p => p[0] === c.budget_period) ? c.budget_period! : 'week');
  const [perAberta, setPerAberta] = useState(false);
  const [un, setUn] = useState(c.budget_unit === 'r' ? 'r' : 'l');
  const [v, setV] = useState(c.budget ? (c.budget_unit === 'r' ? escrito(c.budget) : String(c.budget).replace('.', ',')) : '');
  const [erro, setErro] = useState<string | null>(null);
  const litros = un === 'l',
    p = preco(c, ls),
    n = litros ? numero(v) : lerValor(v);
  const sug = SUGESTOES_VERBA[litros ? (f === 'k' ? 'k' : 'l') : 'r'][per];
  const porPer = PERIODOS.find(x => x[0] === per)![2];
  const salvar = () => {
    if (!(n && !Number.isNaN(n) && n > 0) || n >= 100000)
      return setErro(litros ? `Escolha ${f === 'k' ? 'os kWh, como 80' : 'os litros, como 40'}.` : 'Escolha um valor, como 300,00.');
    const budget = litros ? Math.round(n * 10) / 10 : Math.round(n * 100) / 100;
    aoFechar();
    aviso(`Limite: ${litros ? qtd(budget, f) : brl(budget)} ${porPer}`, { desfazer: mudarCarro(c, { budget, budget_unit: un, budget_period: per }) });
  };
  return (
    <View>
      <Grupo className="mb-5">
        <Escolha
          titulo="Vale para"
          icone={Repeat}
          opcoes={PERIODOS.map(x => [x[0], x[1]] as [string, string])}
          valor={per}
          aoEscolher={v => (setPer(v), setPerAberta(false))}
          aberta={perAberta}
          aoAbrir={() => setPerAberta(x => !x)}
        />
      </Grupo>
      <Rotulo>Como definir</Rotulo>
      <View className="mb-2">
        <Segmentado
          rotulo="Como definir"
          opcoes={[
            ['l', f === 'k' ? 'Em kWh' : 'Em litros'],
            ['r', 'Em reais'],
          ]}
          valor={un}
          aoMudar={x => (setUn(x), setV(''))}
        />
      </View>
      <Nota>
        {litros
          ? `Quantos ${f === 'k' ? 'kWh' : 'litros'} ${porPer}? O valor em reais acompanha o preço do ${palavraUnidade(f)}.`
          : `Quanto gastar ${porPer} com ${f === 'k' ? 'recarga' : 'combustível'}?`}
      </Nota>
      <Fichas
        opcoes={sug.map(x => [litros ? String(x) : escrito(x), litros ? `${x} ${unidade(f)}` : brl(x).replace(/,00$/, '')] as [string, string])}
        valor={v}
        aoEscolher={x => (setV(x), setErro(null))}
      />
      <Campo
        rotulo={litros ? `Outro (${f === 'k' ? 'kWh' : 'litros'})` : 'Outro (R$)'}
        value={v}
        onChangeText={x => (setV(x), setErro(null))}
        mascara="decimal"
        placeholder={litros ? '0' : '0,00'}
        erro={erro}
        aviso={erro || litros ? undefined : avisoPouco(v)}
      />
      {litros && n && !Number.isNaN(n) && p ? (
        <Nota>{`${qtd(n, f)} a ${brl(p)} dá cerca de ${brl(n * p)} ${porPer}. Se o ${palavraUnidade(f)} subir, o limite sobe junto.`}</Nota>
      ) : null}
      <Botao titulo="Salvar limite" onPress={salvar} />
      {c.budget ? (
        <Botao
          titulo="Tirar o limite"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            aoFechar();
            aviso('Limite tirado', { desfazer: mudarCarro(c, { budget: null }) });
          }}
        />
      ) : null}
    </View>
  );
}

/* ---------- o km de hoje ---------- */
export function JanelaKm({ aberta, carro, aoFechar }: { aberta: boolean; carro: Carro; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Km de hoje" aoFechar={aoFechar}>
      {aberta ? <Km c={carro} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function Km({ c, aoFechar }: { c: Carro; aoFechar: () => void }) {
  const { dados } = useDados();
  const { anotarKm } = useCarro();
  const aviso = useAviso();
  const hoje = hojeStr();
  const [km, setKm] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const K = kmDe(km);
  const salvar = () => {
    if (K == null || K >= 10000000) return setErro('Escreva o km do painel, como 52340.');
    aoFechar();
    aviso(`Km de hoje: ${kmTexto(K)}`, { desfazer: anotarKm(c, K) });
  };
  return (
    <View>
      <Campo
        rotulo="Km do painel"
        value={km}
        onChangeText={x => (setKm(x.replace(/\D/g, '').slice(0, 9)), setErro(null))}
        keyboardType="number-pad"
        placeholder="Ex.: 52340"
        erro={erro}
        aviso={avisoDoKm(c, dados.abastecimentos, dados.itensCarro, K, hoje) ?? undefined}
      />
      <Nota>Anotar o km de vez em quando deixa a conta certa: é por ela que o Homya avisa a revisão a cada tantos km.</Nota>
      <Botao titulo="Salvar" onPress={salvar} />
    </View>
  );
}

/* ---------- o gasto que se repete ---------- */
const MESES: [string, string][] = [
  ['3', '3 meses'],
  ['6', '6 meses'],
  ['12', '1 ano'],
  ['24', '2 anos'],
];
const AVISAR: [string, string][] = [
  ['0', 'No dia'],
  ['7', '1 semana'],
  ['30', '1 mês'],
];
export function JanelaItem({ alvo, carro, aoFechar, aoFeita }: { alvo: { it: ItemCarro | null } | null; carro: Carro; aoFechar: () => void; aoFeita: (it: ItemCarro) => void }) {
  return (
    <Janela aberta={!!alvo} titulo={alvo?.it ? alvo.it.title : `Novo gasto ${veiculo(carro).d}`} aoFechar={aoFechar}>
      {alvo ? <Item key={alvo.it?.id ?? 'novo'} it={alvo.it} c={carro} aoFechar={aoFechar} aoFeita={aoFeita} /> : null}
    </Janela>
  );
}
function Item({ it, c, aoFechar, aoFeita }: { it: ItemCarro | null; c: Carro; aoFechar: () => void; aoFeita: (it: ItemCarro) => void }) {
  const { dados, eu } = useDados();
  const { novoItem, mudarItem, excluirItem, tirarVez } = useCarro();
  const aviso = useAviso();
  const hoje = hojeStr();
  const atual = it ? (dados.itensCarro.find(x => x.id === it.id) ?? it) : null;
  const [titulo, setTitulo] = useState(it?.title ?? '');
  const [meses, setMeses] = useState(it ? (it.every_months ? String(it.every_months) : '') : '6');
  const [km, setKm] = useState(it?.every_km ? String(it.every_km) : '');
  const [avisar, setAvisar] = useState(String(it?.warn_days ?? 7));
  const [ultData, setUltData] = useState('');
  const [ultValor, setUltValor] = useState('');
  const [erros, setErros] = useState<Partial<Record<'titulo' | 'km' | 'data' | 'valor', string>>>({});
  const jaTem = dados.itensCarro.filter(i => i.car_id === c.id && i.active !== false).map(i => i.title);
  const sug = sugestoes(c, dados.abastecimentos).filter(([t]) => !jaTem.includes(t));
  const linha = () => {
    const e: typeof erros = {};
    const t = titulo.replace(/\s+/g, ' ').trim().slice(0, 60),
      m = meses ? +meses : null,
      k = km.trim() ? kmDe(km) : null;
    if (!t) e.titulo = 'Escreva o que é, como Troca de óleo.';
    if (k != null && (k < 100 || k > 500000)) e.km = 'Escreva o km, como 10000.';
    if (m == null && k == null && !e.km) e.km = 'Escolha a cada quantos meses ou quantos km.';
    return { e, row: { title: t, every_months: m, every_km: k, warn_days: +avisar || 0 } };
  };
  const salvar = () => {
    const { e, row } = linha();
    const d = ultData.trim() ? lerData(ultData, hoje) : null,
      v = ultValor.trim() ? lerValor(ultValor) : null;
    if (!it && ultData.trim() && !d) e.data = 'Escreva o dia, como 10/03 ou 10/03/2025.';
    if (!it && v != null && (Number.isNaN(v) || v < 0 || v >= 1000000)) e.valor = 'Escreva o valor, como 280,00.';
    setErros(e);
    if (Object.keys(e).length) return;
    aoFechar();
    if (!it) return aviso(`Gasto ${veiculo(c).d} salvo`, { desfazer: novoItem(c, row, d ? { d, v: v && !Number.isNaN(v) ? Math.round(v * 100) / 100 : 0, by: eu } : null) });
    const mudou = (Object.keys(row) as (keyof typeof row)[]).some(k => (row[k] ?? null) !== ((it as Record<string, unknown>)[k] ?? null));
    if (mudou) aviso('Alterações salvas', { desfazer: mudarItem(it, row) });
  };
  const n = atual ? proximaVez(atual, c, dados.abastecimentos, dados.itensCarro, hoje) : null;
  const [txt, estado] = atual ? detalheDoItem(atual, n) : ['', 'normal'];
  const vezes = atual ? historico(atual).reverse() : [];
  return (
    <View>
      {atual ? (
        <Texto estilo="detalhe" tom={estado === 'atrasado' ? 'atrasado' : estado === 'hoje' ? 'atencao' : 'suave'} className="mb-4 px-2">
          {`${txt[0].toUpperCase()}${txt.slice(1)}`}
        </Texto>
      ) : null}
      <Campo
        rotulo="O quê"
        value={titulo}
        onChangeText={x => (setTitulo(x), setErros(y => ({ ...y, titulo: undefined })))}
        placeholder="Ex.: Troca de óleo"
        maxLength={60}
        erro={erros.titulo}
      />
      {!it && sug.length ? (
        <Fichas
          opcoes={sug.map(([t]) => [t, t] as [string, string])}
          valor={titulo}
          aoEscolher={t => {
            const s = sug.find(x => x[0] === t)!;
            setTitulo(t);
            setMeses(String(s[1]));
            setKm(s[2] ? String(s[2]) : '');
            setErros({});
          }}
        />
      ) : null}
      {/* formulários simples (DEC-M-116): a cada quantos meses e o aviso já vêm escolhidos em pílulas; km e a última vez em Mais detalhes */}
      <PilulasProntas
        nota="O que vier primeiro: a data ou o km (pela média de km por dia)."
        itens={[
          {
            id: 'meses',
            rotulo: 'A cada quantos meses',
            icone: Repeat,
            valor: meses ? `A cada ${MESES.find(x => x[0] === meses)?.[1] ?? `${meses} meses`}` : 'Só pelo km',
            conteudo: fechar => (
              <PilulasEscolha
                rotulo="A cada quantos meses"
                opcoes={(MESES.some(x => x[0] === meses) || !meses ? MESES : [...MESES.slice(0, 3), [meses, `${meses} meses`] as [string, string]]).map(([v, titulo]) => ({ v, titulo }))}
                valor={meses}
                aoEscolher={v => (fechar(), setMeses(v))}
              />
            ),
          },
          {
            id: 'avisar',
            rotulo: 'Avisar com quanto tempo',
            icone: Bell,
            valor: avisar === '0' ? 'Avisar no dia' : `Avisar ${(AVISAR.find(x => x[0] === avisar)?.[1] ?? `${avisar} dias`).toLowerCase()} antes`,
            conteudo: fechar => (
              <PilulasEscolha
                rotulo="Avisar com quanto tempo"
                opcoes={(AVISAR.some(x => x[0] === avisar) ? AVISAR : [...AVISAR.slice(0, 2), [avisar, `${avisar} dias`] as [string, string]]).map(([v, titulo]) => ({ v, titulo }))}
                valor={avisar}
                aoEscolher={v => (fechar(), setAvisar(v))}
              />
            ),
          },
        ]}
      />
      <MaisOpcoes
        key={erros.km || erros.data || erros.valor ? 'com-erro' : 'detalhes'}
        resumo={it ? 'A cada quantos km' : 'Km, última vez e quanto custou'}
        valor={km.trim() ? `${km} km` : undefined}
        aberta={!!(erros.km || erros.data || erros.valor)}>
      <Campo
        rotulo="Ou a cada (km, opcional)"
        value={km}
        onChangeText={x => (setKm(x.replace(/\D/g, '').slice(0, 7)), setErros(y => ({ ...y, km: undefined })))}
        keyboardType="number-pad"
        placeholder="Ex.: 10000"
        erro={erros.km}
      />

      {!it ? (
        <>
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Campo
                rotulo="Última vez (opcional)"
                value={ultData}
                onChangeText={x => (setUltData(x), setErros(y => ({ ...y, data: undefined })))}
                placeholder="10/03"
                mascara="data"
                erro={erros.data}
              />
            </View>
            <View className="flex-1">
              <Campo
                rotulo="Quanto custou (R$)"
                value={ultValor}
                onChangeText={x => (setUltValor(x), setErros(y => ({ ...y, valor: undefined })))}
                mascara="decimal"
                placeholder="0,00"
                erro={erros.valor}
                aviso={erros.valor ? undefined : avisoPouco(ultValor)}
              />
            </View>
          </View>
          <Nota>Com a última vez, o Homya já sabe quando vence a próxima.</Nota>
        </>
      ) : null}
      </MaisOpcoes>

      {!it ? (
        <Botao titulo="Salvar" onPress={salvar} />
      ) : (
        <>
          <Grupo rotulo="Quanto custou" nota={vezes.length ? undefined : 'Marque como feita para guardar quanto custou.'}>
            {vezes.map((x, i) => (
              <View key={`${x.d}${i}`} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
                <View className="flex-1">
                  <Texto>{`${nomeMes(x.d.slice(0, 8) + '01').slice(0, 3)}/${x.d.slice(0, 4)}`}</Texto>
                  {x.km != null || x.w ? (
                    <Texto estilo="detalhe" tom="suave">
                      {[x.w, x.km != null ? `${kmTexto(Number(x.km))} km` : null].filter(Boolean).join(' · ')}
                    </Texto>
                  ) : null}
                </View>
                {x.v ? <Texto estilo="detalhe">{brl(Number(x.v))}</Texto> : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Tirar a vez de ${curto(x.d)} do histórico`}
                  onPress={() => aviso('Registro apagado', { desfazer: tirarVez(atual!, x) })}
                  className="min-h-toque min-w-toque items-center justify-center">
                  <Icone icone={Undo2} tamanho={18} cor="muted-foreground" />
                </Pressable>
              </View>
            ))}
          </Grupo>
          <Botao titulo="Marcar como feita" onPress={() => (aoFechar(), aoFeita(atual!))} />
          <Botao titulo="Salvar" tipo="contorno" className="mt-2" onPress={salvar} />
          <Botao
            titulo="Excluir"
            tipo="perigo"
            className="mt-2"
            onPress={() => {
              aoFechar();
              aviso(`${it.title} excluído`, { desfazer: excluirItem(it) });
            }}
          />
        </>
      )}
    </View>
  );
}
