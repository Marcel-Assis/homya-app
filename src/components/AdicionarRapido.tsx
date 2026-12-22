/* A janela rápida do + (Gus 21/12/2026, DEC-M-217, prints em project-files/adicionar-um-clique): um toque no + e já se escreve.
   Tarefa · Gasto · Compra no alto (abre no tipo da aba, regras/adicionar.ts), um campo com o teclado aberto (o toque no + é o
   pedido: a regra de não abrir janela com teclado, de 01/11, vale para janela que abre sozinha), pílulas no lugar de campos e
   Salvar, que fecha e mostra o aviso com Desfazer. O nome escrito passa de um tipo para o outro. "Mais detalhes" abre o
   formulário completo de antes com o que já foi escrito, e o "Mais" embaixo leva aos outros tipos (hábito, conta, remédio…). */
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CircleCheck, Receipt, ShoppingCart } from 'lucide-react-native';

import { BotaoPilula } from '@/components/ui/SedaLista';
import { BotaoSeda } from '@/components/ui/Seda';
import { Campo, ChaveQuemVe, EscolhaChave, useAviso, type CampoRef } from '@/components/ui';
import { PilulasEscolha } from '@/components/ui/PilulasEscolha';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { GASTO_MAX, useDinheiro } from '@/dados/dinheiro';
import { usePerfil } from '@/dados/perfil';
import { useTarefas } from '@/dados/tarefas';
import { contaDoGasto, lerGastoRapido, SALVAR_DO_TIPO, TIPOS_DE_GASTO_RAPIDOS, TITULO_DO_TIPO, type TipoRapido } from '@/dados/regras/adicionar';
import type { Destino, OpcaoCriar } from '@/dados/regras/busca';
import { costumaAcabar } from '@/dados/regras/compras';
import { BOLSO_CASA, BOLSO_PESSOAL, bolsoParaGravar, contasDoMes, ehDividida, paga, pagamentoDe } from '@/dados/regras/dinheiro';
import { diasPerto } from '@/dados/regras/pilulasRapidas';
import { colunasDe, comEscolha, formDe, lerTarefaEscrita, type FormTarefa } from '@/dados/regras/tarefas';
import { brl, diaFalado, hojeStr, semEmoji, somarDias } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

/* o que "Mais detalhes" leva ao formulário completo */
/* tarefa: a tarefa já lida, como seria gravada (o nome limpo, o dia, a hora, quem faz e quem vê) */
export type RascunhoRapido = { titulo: string; valor: string; soEu: boolean; dia?: string; tipo?: string | null; tarefa?: Partial<FormTarefa> };

const ICONE_DO_TIPO = { tarefa: CircleCheck, gasto: Receipt, compra: ShoppingCart };
const nomeCurto = (nome: string) => nome.split(' ')[0];

export function AdicionarRapido({
  inicial,
  soMeu,
  tipos,
  outros,
  aoIr,
  aoDetalhes,
  aoFechar,
}: {
  inicial: TipoRapido;
  /* aberto do Pessoal: nasce Só eu (DEC-M-039) */
  soMeu: boolean;
  /* os tipos que esta pessoa vê (sem Finanças, sem o Gasto) */
  tipos: TipoRapido[];
  /* os outros tipos do Criar, já na ordem (o "Mais") */
  outros: OpcaoCriar[];
  aoIr: (d: Destino) => void;
  aoDetalhes: (tipo: TipoRapido, r: RascunhoRapido) => void;
  aoFechar: () => void;
}) {
  const { cores } = useSeda();
  const { dados, eu } = useDados();
  const { criar } = useTarefas();
  const { anotarGasto, pagarMes } = useDinheiro();
  const { anotarItem } = useCompras();
  const { cheio } = usePerfil();
  const aviso = useAviso();
  const hoje = hojeStr();
  const junto = dados.membros.length > 1;

  const [tipo, setTipo] = useState<TipoRapido>(inicial);
  const [nome, setNome] = useState('');
  const [valor, setValor] = useState('');
  const [soEu, setSoEu] = useState(soMeu);
  const [dia, setDia] = useState(hoje);
  /* na tarefa, só o que a pessoa tocou vale por cima do que foi escrito (comEscolha, como na Nova tarefa); o Quem vê vale sempre */
  const [escolha, setEscolha] = useState<Partial<FormTarefa>>({});
  const [tipoGasto, setTipoGasto] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => setErro(null), [tipo, nome, valor]);
  /* o teclado abre sozinho no campo do tipo (o toque no + é o pedido). Pelo ref e depois da folha subir: na web a janela põe o foco
     no fundo escurecido ao abrir, e o autoFocus se perdia (um espaço digitado fechava a janela) */
  const campo = useRef<CampoRef>(null);
  useEffect(() => {
    const t = setTimeout(() => campo.current?.focus(), 350);
    return () => clearTimeout(t);
  }, [tipo]);

  /* a tarefa como vai ser gravada: o escrito ("lavar o carro sexta 18h com Ana") e, por cima, as pílulas tocadas e o Quem vê */
  const escrita = tipo === 'tarefa' && eu ? lerTarefaEscrita(nome, dados.membros, eu, hoje) : null;
  const tarefa = comEscolha({ ...formDe(null, hoje), titulo: nome }, escrita, { ...escolha, soEu, ...(soEu ? { quem: '' } : {}) }, cheio('rotinas'));
  const escolher = (p: Partial<FormTarefa>) => setEscolha(x => ({ ...x, ...p }));

  const detalhes = () =>
    aoDetalhes(tipo, {
      titulo: tipo === 'gasto' && !nome.trim() && tipoGasto ? semEmoji(tipoGasto) : nome.trim(),
      valor,
      soEu,
      ...(tipo === 'tarefa' ? { tarefa: { titulo: tarefa.titulo, dia: tarefa.dia, hora: tarefa.hora, repete: tarefa.repete, cada: tarefa.cada, semana: tarefa.semana, diaMes: tarefa.diaMes, quem: tarefa.quem, soEu: tarefa.soEu } } : tipo === 'gasto' ? { dia, tipo: tipoGasto } : {}),
    });

  const salvarTarefa = () => {
    if (!eu) return;
    /* no Grátis, passado o limite de tarefas por fazer, a janela completa mostra o Plus (JanelaTarefa) */
    if (cheio('tasks')) return detalhes();
    const f = tarefa;
    if (!f.titulo.trim()) return setErro('Escreva o nome da tarefa, como “Lavar a louça”.');
    const r = criar(f);
    if (!r) return;
    const c = colunasDe(f);
    const com = !f.soEu && f.quem && f.quem !== eu ? dados.membros.find(m => m.user_id === f.quem)?.display_name : null;
    aoFechar();
    aviso(`${c.title}: para ${diaFalado(c.due_date, hoje)}${c.due_time ? ` às ${c.due_time}` : ''}${f.soEu ? ' · só você vê' : com ? ` · com ${com}` : ''}`, { desfazer: r.desfazer });
  };

  const salvarGasto = () => {
    if (cheio('gastos')) return detalhes();
    const g = lerGastoRapido(valor, nome, tipoGasto, GASTO_MAX);
    if (!g.ok) return setErro(g.erro);
    /* "paguei a luz" com a Luz do mês ainda por pagar: marca a conta como paga, sem um gasto que somaria com ela (DEC-M-225);
       só a conta do mesmo Quem vê (o gasto "Só eu" nunca vira pagamento que a casa vê) */
    const k = `${dia.slice(0, 7)}-01`;
    const abertas = contasDoMes(dados.contas, k, dados.pagamentos).filter(c => !ehDividida(c) && !!c.private === soEu && !paga(pagamentoDe(c, k, dados.pagamentos)));
    const conta = nome.trim() ? contaDoGasto(nome, abertas, eu ?? '') : null;
    if (conta) {
      const volta = pagarMes(conta, k, g.valor, true, { dia });
      aoFechar();
      return aviso(`${conta.title} paga: ${brl(g.valor)}`, { desfazer: volta });
    }
    const desfazer = anotarGasto({ title: g.titulo, amount: g.valor, category: g.tipo, day: dia, ...bolsoParaGravar(soEu ? BOLSO_PESSOAL : BOLSO_CASA) });
    aoFechar();
    aviso(`Gasto anotado: ${brl(g.valor)}${soEu ? ' · só você vê' : ''}`, { desfazer });
  };

  const salvarCompra = (texto = nome) => {
    if (!texto.trim()) return setErro('Escreva o que comprar, como Leite.');
    const r = anotarItem(texto);
    if (r.ja) return setErro(`${r.ja.title} já está na lista.`);
    if (!r.desfazer) return;
    if (texto === nome) aoFechar();
    aviso(`${r.titulo} na lista`, { desfazer: r.desfazer });
  };

  const salvar = tipo === 'tarefa' ? salvarTarefa : tipo === 'gasto' ? salvarGasto : () => salvarCompra();
  /* o dia muda de sentido com o tipo: a tarefa olha para a frente (Hoje, Amanhã, Sábado), o gasto para trás (Hoje, Ontem) */
  const trocar = (t: TipoRapido) => (setTipo(t), setDia(hoje));
  const faltam = tipo === 'compra' ? costumaAcabar(dados.frequentes, dados.compras, 6) : [];

  return (
    <View>
      {tipos.length > 1 ? (
        <EscolhaChave<TipoRapido>
          rotulo="O que você quer adicionar"
          opcoes={tipos.map(t => ({ v: t, titulo: TITULO_DO_TIPO[t], icone: ICONE_DO_TIPO[t] }))}
          valor={tipo}
          aoMudar={trocar}
        />
      ) : null}
      {/* Quem vê no alto, como em todo formulário de criar (DEC-M-124), só quando há com quem dividir; a lista de compras é sempre da casa */}
      {junto && tipo !== 'compra' ? <ChaveQuemVe soEu={soEu} aoMudar={setSoEu} /> : null}

      {tipo === 'gasto' ? (
        <>
          <Campo
            rotulo="Quanto (R$)"
            value={valor}
            onChangeText={setValor}
            mascara="decimal"
            placeholder="0,00"
            className="h-16 font-semi text-[32px]"
            ref={campo}
            erro={erro && /quanto|valor/i.test(erro) ? erro : undefined}
          />
          <Campo
            rotulo="Em quê (se quiser)"
            value={nome}
            onChangeText={setNome}
            placeholder={tipoGasto ? semEmoji(tipoGasto) : 'Padaria'}
            maxLength={80}
            returnKeyType="done"
            onSubmitEditing={salvar}
            erro={erro && !/quanto|valor/i.test(erro) ? erro : undefined}
          />
          <PilulasEscolha<string>
            rotulo="Tipo"
            opcoes={TIPOS_DE_GASTO_RAPIDOS.map(t => ({ v: t, titulo: semEmoji(t) }))}
            valor={tipoGasto}
            aoEscolher={v => setTipoGasto(x => (x === v ? null : v))}
          />
          <PilulasEscolha<string>
            rotulo="Quando"
            opcoes={[
              { v: hoje, titulo: 'Hoje' },
              { v: somarDias(hoje, -1), titulo: 'Ontem' },
            ]}
            valor={dia}
            aoEscolher={setDia}
          />
        </>
      ) : (
        <Campo
          key={tipo}
          rotulo={tipo === 'tarefa' ? 'O quê' : 'O que comprar'}
          value={nome}
          onChangeText={setNome}
          placeholder={tipo === 'tarefa' ? 'Lavar a louça' : 'Leite'}
          maxLength={80}
          ref={campo}
          returnKeyType="done"
          onSubmitEditing={salvar}
          erro={erro ?? undefined}
          dica={tipo === 'tarefa' && !nome.trim() ? 'Pode escrever tudo: “lavar o carro sexta 18h”' : undefined}
        />
      )}

      {tipo === 'tarefa' ? (
        <>
          {/* as pílulas mostram o que vai ser gravado: um dia escrito ("sexta") acende a dele ou nenhuma */}
          <PilulasEscolha<string> rotulo="Quando" opcoes={diasPerto(hoje).map(d => ({ v: d.dia, titulo: d.titulo }))} valor={tarefa.dia} aoEscolher={v => escolher({ dia: v })} />
          {junto && !soEu ? (
            <PilulasEscolha<string>
              rotulo="Quem faz"
              opcoes={[
                ...[...dados.membros]
                  .sort((a, b) => (a.user_id === eu ? -1 : b.user_id === eu ? 1 : 0))
                  .map(m => ({ v: m.user_id, titulo: m.user_id === eu ? 'Você' : nomeCurto(m.display_name), rosto: { nome: m.display_name, uid: m.user_id, emoji: m.avatar } })),
                { v: '', titulo: 'Qualquer um' },
              ]}
              valor={tarefa.quem}
              aoEscolher={v => escolher({ quem: v })}
            />
          ) : null}
        </>
      ) : null}

      {tipo === 'compra' && faltam.length ? (
        <>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Costuma acabar · um toque põe na lista</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.fileira} style={s.bloco}>
            {faltam.map(f => (
              <BotaoPilula key={f.id} titulo={`+ ${f.title}`} rotulo={`Pôr ${f.title} na lista`} aoTocar={() => salvarCompra(f.title)} />
            ))}
          </ScrollView>
        </>
      ) : null}

      <BotaoSeda titulo={SALVAR_DO_TIPO[tipo]} onPress={salvar} />
      {/* a compra não tem formulário maior: o resto (quantidade, preço, mercado) fica na própria lista de Compras */}
      {tipo !== 'compra' ? (
        <View style={s.detalhes}>
          <BotaoPilula titulo="Mais detalhes" rotulo={`Mais detalhes da ${TITULO_DO_TIPO[tipo].toLowerCase()}`} aoTocar={detalhes} />
        </View>
      ) : (
        <View style={s.detalhes} />
      )}

      {outros.length ? (
        <>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]} accessibilityRole="header">
            Mais
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.fileira}>
            {outros.map(o => (
              <BotaoPilula key={o.id} titulo={o.titulo} rotulo={`Criar: ${o.titulo}`} aoTocar={() => aoIr(o.ir)} />
            ))}
          </ScrollView>
        </>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  rotulo: { fontFamily: FONTE.media, fontSize: tam(14), marginBottom: tam(8), marginLeft: 2, marginTop: tam(4) },
  fileira: { gap: tam(8), paddingRight: tam(16) },
  bloco: { marginBottom: tam(16) },
  detalhes: { alignItems: 'center', marginTop: tam(8), marginBottom: tam(16) },
});
