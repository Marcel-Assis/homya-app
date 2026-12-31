/* A janela rápida do + (Gus 21/12/2026, DEC-M-217, prints em project-files/adicionar-um-clique): um toque no + e já se escreve.
   Tarefa · Gasto · Conta · Compra no alto (abre no tipo da aba, regras/adicionar.ts; o Gasto e a Conta levam à página deles,
   DEC-M-256), um campo com o teclado aberto (o toque no + é o
   pedido: a regra de não abrir janela com teclado, de 01/11, vale para janela que abre sozinha), pílulas no lugar de campos e
   Salvar, que fecha e mostra o aviso com Desfazer. O nome escrito passa de um tipo para o outro. "Mais detalhes" abre o
   formulário completo de antes com o que já foi escrito, e o "Mais" embaixo leva aos outros tipos (agenda, anotação…). */
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { BotaoPilula } from '@/components/ui/SedaLista';
import { BotaoSeda } from '@/components/ui/Seda';
import { Campo, ChaveQuemVe, EscolhaChave, useAviso, type CampoRef } from '@/components/ui';
import { PilulasEscolha } from '@/components/ui/PilulasEscolha';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { usePerfil } from '@/dados/perfil';
import { useTarefas } from '@/dados/tarefas';
import { SALVAR_DO_TIPO, temPagina, TITULO_DO_TIPO, type TipoRapido } from '@/dados/regras/adicionar';
import type { Destino, OpcaoCriar } from '@/dados/regras/busca';
import { costumaAcabar } from '@/dados/regras/compras';
import { diasPerto } from '@/dados/regras/pilulasRapidas';
import { colunasDe, comEscolha, formDe, lerTarefaEscrita, type FormTarefa } from '@/dados/regras/tarefas';
import { diaFalado, hojeStr } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';
import { FONTE } from '@/tema/tokens';

/* o que "Mais detalhes" leva ao formulário completo */
/* tarefa: a tarefa já lida, como seria gravada (o nome limpo, o dia, a hora, quem faz e quem vê) */
export type RascunhoRapido = { titulo: string; soEu: boolean; tarefa?: Partial<FormTarefa> };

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
  const { anotarItem } = useCompras();
  const { cheio } = usePerfil();
  const aviso = useAviso();
  const hoje = hojeStr();
  const junto = dados.membros.length > 1;

  const [tipo, setTipo] = useState<'tarefa' | 'compra'>(inicial === 'compra' ? 'compra' : 'tarefa');
  const [nome, setNome] = useState('');
  const [soEu, setSoEu] = useState(soMeu);
  /* na tarefa, só o que a pessoa tocou vale por cima do que foi escrito (comEscolha, como na Nova tarefa); o Quem vê vale sempre */
  const [escolha, setEscolha] = useState<Partial<FormTarefa>>({});
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => setErro(null), [tipo, nome]);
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
      titulo: nome.trim(),
      soEu,
      ...(tipo === 'tarefa' ? { tarefa: { titulo: tarefa.titulo, dia: tarefa.dia, hora: tarefa.hora, repete: tarefa.repete, cada: tarefa.cada, semana: tarefa.semana, diaMes: tarefa.diaMes, quem: tarefa.quem, soEu: tarefa.soEu } } : {}),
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

  const salvarCompra = (texto = nome) => {
    if (!texto.trim()) return setErro('Escreva o que comprar, como Leite.');
    const r = anotarItem(texto);
    if (r.ja) return setErro(`${r.ja.title} já está na lista.`);
    if (!r.desfazer) return;
    if (texto === nome) aoFechar();
    aviso(`${r.titulo} na lista`, { desfazer: r.desfazer });
  };

  const salvar = tipo === 'tarefa' ? salvarTarefa : () => salvarCompra();
  /* o Gasto e a Conta têm página própria: o toque já abre lá, com o nome que foi escrito */
  const trocar = (t: TipoRapido) => (temPagina(t) ? aoDetalhes(t, { titulo: nome.trim(), soEu }) : setTipo(t));
  const faltam = tipo === 'compra' ? costumaAcabar(dados.frequentes, dados.compras, 6) : [];

  return (
    <View>
      {tipos.length > 1 ? (
        <EscolhaChave<TipoRapido>
          rotulo="O que você quer adicionar"
          opcoes={tipos.map(t => ({ v: t, titulo: TITULO_DO_TIPO[t] }))}
          valor={tipo}
          aoMudar={trocar}
          compacta
        />
      ) : null}
      {/* Quem vê no alto, como em todo formulário de criar (DEC-M-124), só quando há com quem dividir; a lista de compras é sempre da casa */}
      {junto && tipo !== 'compra' ? <ChaveQuemVe soEu={soEu} aoMudar={setSoEu} /> : null}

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
