/* "Montar" cada área na primeira vez (Gus 25/12/2026: "acho que seria melhor um onboarding pulável de cada área"; prints 4-por-area-v2
   em project-files/comecar-sem-preguica, aprovados 04:48Z). A folha sobe ao abrir Casa, Compras ou Finanças vazias, com o pacote pronto
   daquela área já marcado: a pessoa tira o que não tem, troca um valor ou um dia se quiser e toca em Montar. Os valores são só um
   ponto de partida ("+ Outra conta", "+ Outra tarefa", as fichas de mais comuns e colar as linhas da planilha). Pular não perde nada:
   a área fica com a linha "Montar" no alto até ter a primeira coisa. Tudo entra pelas funções de sempre, com um Desfazer só.
   No Grátis, o que passa do limite do que se repete entra uma vez só, e o aviso diz isso. As regras moram em dados/regras/comecar.ts. */
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { BotaoSeda, Campo, JanelaSeda, useAviso } from '@/components/ui';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { ehDependente } from '@/dados/regras/casa';
import { useDicas } from '@/dados/dicas';
import { useDinheiro } from '@/dados/dinheiro';
import { useMercado } from '@/dados/mercado';
import { usePerfil } from '@/dados/perfil';
import { comprasDaEntrada, contasDaEntrada, quandoDaTarefa, type TarefaPronta } from '@/dados/regras/boasvindas';
import {
  comContaColada,
  areaVazia,
  BICHOS,
  CHAVE_MONTAR,
  colunasDoPacote,
  comConta,
  comTarefa,
  contaEscrita,
  CONTAS_DO_PACOTE,
  erroDaContaPronta,
  ITENS_DO_PACOTE,
  MAIS_CONTAS,
  MAIS_TAREFAS,
  MERCADO_DO_MES,
  tarefaEscrita,
  tarefasDoPacote,
  totalDasContas,
  trocarBicho,
  type Area,
  type Bicho,
  type ContaPronta,
} from '@/dados/regras/comecar';
import { formDaConta, lerReais } from '@/dados/regras/montarMes';
import { limite, usado } from '@/dados/regras/planos';
import { useTarefas } from '@/dados/tarefas';
import { brl, hojeStr, mesChave } from '@/lib/datas';

import { Caixa, Grupo, LinhaMarcar, Link, Nota, Pilulas } from './Pecas';

const reais = (v: number) => brl(v).replace(/,00$/, '');
const DIAS: [string, string][] = [
  ['1', 'Seg'],
  ['2', 'Ter'],
  ['3', 'Qua'],
  ['4', 'Qui'],
  ['5', 'Sex'],
  ['6', 'Sáb'],
  ['0', 'Dom'],
];

/* abre sozinha uma vez, na primeira visita à área vazia (marca como vista ao abrir); `abrir` é a linha "Montar" do alto */
export function useMontarArea(area: Area) {
  const { dados, eu, carregando, doBanco } = useDados();
  const { mostra, marcar } = useDicas();
  /* quem é dependente na casa não monta (o banco recusaria as tarefas e as contas): nem a folha nem a linha do alto */
  const pode = !ehDependente(dados.membros.find(m => m.user_id === eu));
  const vazia = pode && areaVazia(area, dados);
  const primeira = !carregando && doBanco && vazia && mostra(CHAVE_MONTAR[area]);
  const [aberta, setAberta] = useState(false);
  useEffect(() => {
    if (!primeira) return;
    setAberta(true);
    marcar(CHAVE_MONTAR[area]);
  }, [primeira, area, marcar]);
  return { aberta, vazia, abrir: () => setAberta(true), fechar: () => setAberta(false) };
}

export function MontarArea({ area, aberta, aoFechar }: { area: Area; aberta: boolean; aoFechar: () => void }) {
  if (!aberta) return null;
  return area === 'casa' ? <MontarCasa aoFechar={aoFechar} /> : area === 'compras' ? <MontarCompras aoFechar={aoFechar} /> : <MontarFinancas aoFechar={aoFechar} />;
}

/* o rodapé: o botão que monta e o Pular */
function Rodape({ titulo, aoMontar, aoPular, disabled }: { titulo: string; aoMontar: () => void; aoPular: () => void; disabled?: boolean }) {
  return (
    <View>
      <BotaoSeda titulo={titulo} onPress={aoMontar} disabled={disabled} />
      <Link titulo="Pular" aoTocar={aoPular} rotulo="Pular e montar depois" />
    </View>
  );
}

/* ---------- Casa: as tarefas ---------- */
function MontarCasa({ aoFechar }: { aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const { criarLinhas } = useTarefas();
  const { ligados, plano } = usePerfil();
  const aviso = useAviso();
  const hoje = hojeStr();
  const [bicho, setBicho] = useState<Bicho>('nenhum');
  const [lista, setLista] = useState<TarefaPronta[]>(() => tarefasDoPacote('nenhum'));
  const [dias, setDias] = useState<string | null>(null);
  const [outra, setOutra] = useState('');
  const [escrevendo, setEscrevendo] = useState(false);
  const marcadas = lista.filter(t => t.marcada);
  const mais = MAIS_TAREFAS.filter(m => !lista.some(t => t.titulo === m.titulo));
  /* quem mora junto (ou vai morar: a casa ainda sem a outra pessoa) reveza; quem disse que mora sozinho(a), não */
  const sozinho = !!dados.casa.sozinho && dados.membros.length < 2;

  const tocar = (id: string) => setLista(L => L.map(t => (t.id === id ? { ...t, marcada: !t.marcada } : t)));
  const trocarDia = (id: string, d: string) =>
    setLista(L =>
      L.map(t => {
        if (t.id !== id) return t;
        const n = Number(d);
        const semana = t.semana.includes(n) ? t.semana.filter(x => x !== n) : [...t.semana, n];
        return { ...t, semana: semana.length ? semana : t.semana, marcada: true };
      }),
    );
  const escolherBicho = (b: Bicho) => {
    setLista(L => trocarBicho(L, bicho, b));
    setBicho(b);
  };
  const porOutra = () => {
    if (!outra.trim()) return setEscrevendo(false);
    setLista(L => comTarefa(L, tarefaEscrita(outra, L.length)));
    setOutra('');
    setEscrevendo(false);
  };
  const montar = () => {
    if (!eu || !marcadas.length) return;
    /* no Grátis, até 3 tarefas se repetem: as outras entram uma vez, para hoje (nada se perde) */
    const folga = Math.max(0, limite('rotinas', ligados, plano) - usado('rotinas', eu, dados, hoje));
    const cols = marcadas.map((t, k) => colunasDoPacote(t, sozinho, hoje, eu, k < folga));
    const umaVez = Math.max(0, marcadas.length - folga);
    const desfazer = criarLinhas(cols as Parameters<typeof criarLinhas>[0]);
    aoFechar();
    aviso(
      umaVez
        ? `${marcadas.length} tarefas na casa. No Grátis, ${umaVez === 1 ? '1 entrou' : `${umaVez} entraram`} uma vez só; no Homya Plus, todas se repetem`
        : `${marcadas.length === 1 ? '1 tarefa' : `${marcadas.length} tarefas`} na casa. Elas já estão no Hoje`,
      { desfazer: desfazer ?? undefined },
    );
  };

  return (
    <JanelaSeda
      aberta
      titulo="Montar a Casa"
      aoFechar={aoFechar}
      fixo={<Rodape titulo={marcadas.length ? `Montar com ${marcadas.length === 1 ? '1 tarefa' : `${marcadas.length} tarefas`}` : 'Marque uma tarefa'} aoMontar={montar} aoPular={aoFechar} disabled={!marcadas.length} />}>
      <Nota>{sozinho ? 'Quais tarefas a casa tem? As mais comuns já vêm marcadas.' : 'Quais tarefas a casa tem? As mais comuns já vêm marcadas, e quem mora junto reveza.'}</Nota>
      <Pilulas rotulo="Tem bicho em casa?" opcoes={BICHOS} marcadas={[bicho]} aoTocar={v => escolherBicho(v as Bicho)} />
      <Caixa>
        {lista.map(t => (
          <LinhaMarcar
            key={t.id}
            titulo={t.titulo}
            detalhe={quandoDaTarefa(t)}
            marcada={t.marcada}
            aoMarcar={() => tocar(t.id)}
            aoDetalhe={() => setDias(d => (d === t.id ? null : t.id))}
            embaixo={dias === t.id ? <Pilulas rotulo={`Dias de ${t.titulo}`} opcoes={DIAS} marcadas={t.semana.map(String)} aoTocar={d => trocarDia(t.id, d)} /> : null}
          />
        ))}
        {escrevendo ? (
          <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
            <Campo rotulo="Outra tarefa" value={outra} onChangeText={setOutra} placeholder="Ex.: Trocar a água do filtro" autoFocus returnKeyType="done" onSubmitEditing={porOutra} onBlur={porOutra} maxLength={80} />
          </View>
        ) : (
          <LinhaMarcar titulo="+ Outra tarefa" detalhe="nome e dias do seu jeito" marcada={false} aoMarcar={() => setEscrevendo(true)} />
        )}
      </Caixa>
      {mais.length ? (
        <>
          <Grupo>Mais tarefas comuns</Grupo>
          <Pilulas rotulo="Mais tarefas comuns" opcoes={mais.map(m => [m.id, `+ ${m.titulo}`])} marcadas={[]} aoTocar={id => setLista(L => comTarefa(L, MAIS_TAREFAS.find(m => m.id === id)!))} />
        </>
      ) : null}
      <Nota>Toque nos dias embaixo do nome para trocar. Depois, tudo muda em Casa.</Nota>
    </JanelaSeda>
  );
}

/* ---------- Compras: a lista e o mercado do mês ---------- */
function MontarCompras({ aoFechar }: { aoFechar: () => void }) {
  const { dados } = useDados();
  const { anotarItem } = useCompras();
  const { mudarVerba } = useMercado();
  const aviso = useAviso();
  const [texto, setTexto] = useState('');
  const [fichas, setFichas] = useState<string[]>(() => ITENS_DO_PACOTE.filter(i => i[1]).map(i => i[0]));
  const [mercado, setMercado] = useState<string>(dados.mercado.valor ? 'outro' : String(MERCADO_DO_MES[0]));
  const [outro, setOutro] = useState(dados.mercado.valor ? String(dados.mercado.valor).replace('.', ',') : '');
  const [erro, setErro] = useState<string | null>(null);
  const itens = comprasDaEntrada(texto, fichas);
  const alternar = (v: string) => setFichas(L => (L.includes(v) ? L.filter(x => x !== v) : [...L, v]));

  const montar = () => {
    const v = mercado === 'outro' ? lerReais(outro) : Number(mercado);
    if (mercado === 'outro' && Number.isNaN(v)) return setErro('Escreva só o número, como 800.');
    const volta: (() => void)[] = [];
    for (const t of itens) {
      const r = anotarItem(t);
      if (r.desfazer) volta.push(r.desfazer);
    }
    if (v) volta.push(mudarVerba(v, 'month'));
    aoFechar();
    aviso(`${itens.length ? `${itens.length === 1 ? '1 item' : `${itens.length} itens`} na lista.` : 'Lista pronta.'}${v ? ` O mercado do mês ficou em ${reais(v)}.` : ''}`, {
      desfazer: volta.length ? () => [...volta].reverse().forEach(f => f()) : undefined,
    });
  };

  return (
    <JanelaSeda aberta titulo="Montar as Compras" aoFechar={aoFechar} fixo={<Rodape titulo={itens.length ? 'Montar a lista' : 'Montar'} aoMontar={montar} aoPular={aoFechar} />}>
      <Nota>O que sempre falta? Vira a lista da casa. Escreva qualquer item ou toque.</Nota>
      <Campo rotulo="Escreva do seu jeito" value={texto} onChangeText={setTexto} placeholder="leite, pão, café…" returnKeyType="done" />
      <Pilulas rotulo="Itens comuns" opcoes={ITENS_DO_PACOTE.map(([n]) => [n, n])} marcadas={fichas} aoTocar={alternar} />
      <Grupo>Quanto vocês gastam no mercado por mês?</Grupo>
      <Pilulas
        rotulo="Mercado do mês"
        opcoes={[...MERCADO_DO_MES.map(v => [String(v), reais(v)] as [string, string]), ['outro', 'Outro valor']]}
        marcadas={[mercado]}
        aoTocar={v => (setMercado(v), setErro(null))}
      />
      {mercado === 'outro' ? <Campo rotulo="Quanto por mês" value={outro} onChangeText={t => (setOutro(t), setErro(null))} keyboardType="decimal-pad" placeholder="Ex.: 800" erro={erro} /> : null}
      <Nota>Esse valor vira o limite do mercado em Finanças, sem perguntar de novo lá.</Nota>
    </JanelaSeda>
  );
}

/* ---------- Finanças: as contas ---------- */
function MontarFinancas({ aoFechar }: { aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const { salvarConta } = useDinheiro();
  const { ligados, plano } = usePerfil();
  const aviso = useAviso();
  const [lista, setLista] = useState<ContaPronta[]>(CONTAS_DO_PACOTE);
  const [erros, setErros] = useState<Record<number, string>>({});
  const [outra, setOutra] = useState('');
  const [escrevendo, setEscrevendo] = useState(false);
  const [diaDe, setDiaDe] = useState<number | null>(null);
  const [colando, setColando] = useState(false);
  const [colado, setColado] = useState('');
  const total = totalDasContas(lista);
  const marcadas = lista.filter(c => c.marcada);
  const mais = useMemo(() => MAIS_CONTAS.filter(m => !lista.some(c => c.titulo === m.titulo)), [lista]);

  const mudar = (k: number, p: Partial<ContaPronta>) => {
    setLista(L => L.map((c, j) => (j === k ? { ...c, ...p } : c)));
    setErros(e => ({ ...e, [k]: '' }));
  };
  const porOutra = () => {
    if (outra.trim()) setLista(L => comConta(L, contaEscrita(outra)));
    setOutra('');
    setEscrevendo(false);
  };
  /* "luz 180 dia 10" por linha, pela mesma leitura do Anotar (sem a Mya) */
  const lerColado = () => {
    const lidas = contasDaEntrada(colado, []);
    setLista(L => lidas.reduce((acc, c) => comContaColada(acc, { titulo: c.titulo, valor: c.valor != null ? String(c.valor).replace('.', ',') : '', dia: String(c.diaVence), varia: c.valor == null, marcada: true }), L));
    setColado('');
    setColando(false);
    aviso(lidas.length ? `${lidas.length === 1 ? '1 conta lida' : `${lidas.length} contas lidas`}. Confira os valores` : 'Não achei contas nesse texto. Escreva uma por linha, como "luz 180 dia 10"');
  };
  const montar = () => {
    if (!eu || !marcadas.length) return;
    const e: Record<number, string> = {};
    lista.forEach((c, k) => {
      const x = erroDaContaPronta(c);
      if (x) e[k] = x[1];
    });
    if (Object.keys(e).length) return setErros(e);
    const mes = mesChave();
    /* no Grátis, até 3 contas se repetem: as outras entram só neste mês, e o aviso diz isso */
    const folga = Math.max(0, limite('bills', ligados, plano) - usado('bills', eu, dados, hojeStr()));
    const forms = marcadas.map(c => formDaConta(c, mes)).map((f, k) => (k < folga ? f : { ...f, repete: '0' as const }));
    const soNoMes = Math.max(0, forms.length - folga);
    const volta = forms.map(f => salvarConta(f).desfazer);
    aoFechar();
    aviso(
      soNoMes
        ? `${forms.length} contas na casa. No Grátis, ${soNoMes === 1 ? '1 entrou' : `${soNoMes} entraram`} só neste mês; no Homya Plus, todas se repetem`
        : `${forms.length === 1 ? '1 conta' : `${forms.length} contas`} na casa, ${reais(total)} por mês`,
      { desfazer: () => [...volta].reverse().forEach(f => f()) },
    );
  };

  return (
    <JanelaSeda
      aberta
      titulo="Montar as Finanças"
      aoFechar={aoFechar}
      fixo={<Rodape titulo={marcadas.length ? `Montar · ${reais(total)} por mês` : 'Marque uma conta'} aoMontar={montar} aoPular={aoFechar} disabled={!marcadas.length} />}>
      <Nota>Quais contas a casa paga? Os valores são só um ponto de partida: toque e escreva o seu.</Nota>
      <Grupo>{`Contas · ${reais(total)} por mês`}</Grupo>
      <Caixa>
        {lista.map((c, k) => (
          <LinhaMarcar
            key={c.titulo}
            titulo={c.titulo}
            detalhe={`dia ${c.dia || '?'}${c.varia ? ' · muda todo mês' : ''} · trocar o dia`}
            aoDetalhe={() => setDiaDe(diaDe === k ? null : k)}
            marcada={c.marcada}
            aoMarcar={() => mudar(k, { marcada: !c.marcada })}
            valor={c.valor}
            aoValor={v => mudar(k, { valor: v, marcada: true })}
            erro={erros[k] || null}
            embaixo={
              diaDe === k ? (
                <Campo
                  rotulo={`Dia em que ${c.titulo} vence`}
                  value={c.dia}
                  onChangeText={v => mudar(k, { dia: v.replace(/\D/g, '').slice(0, 2) })}
                  keyboardType="number-pad"
                  maxLength={2}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={() => setDiaDe(null)}
                />
              ) : undefined
            }
          />
        ))}
        {escrevendo ? (
          <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
            <Campo rotulo="Outra conta" value={outra} onChangeText={setOutra} placeholder="Ex.: Escola das crianças" autoFocus returnKeyType="done" onSubmitEditing={porOutra} onBlur={porOutra} maxLength={60} />
          </View>
        ) : (
          <LinhaMarcar titulo="+ Outra conta" detalhe="nome, valor e dia do seu jeito" marcada={false} aoMarcar={() => setEscrevendo(true)} />
        )}
      </Caixa>
      {mais.length ? (
        <>
          <Grupo>Mais contas comuns</Grupo>
          <Pilulas rotulo="Mais contas comuns" opcoes={mais.map(m => [m.titulo, `+ ${m.titulo}`])} marcadas={[]} aoTocar={t => setLista(L => comConta(L, MAIS_CONTAS.find(m => m.titulo === t)!))} />
        </>
      ) : null}
      {colando ? (
        <View>
          <Campo rotulo="Cole da sua planilha, uma conta por linha" value={colado} onChangeText={setColado} multiline placeholder={'luz 180 dia 10\ninternet 120 dia 15'} />
          <BotaoSeda titulo="Ler as contas" onPress={lerColado} contorno disabled={!colado.trim()} />
        </View>
      ) : (
        <Link titulo="Já tem numa planilha? Colar as linhas" aoTocar={() => setColando(true)} />
      )}
    </JanelaSeda>
  );
}
