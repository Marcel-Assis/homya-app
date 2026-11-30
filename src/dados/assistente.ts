/* Homya 2.0 — o assistente no app (ADR 0005 e 0006): entende o pedido (IA no servidor, ou o intérprete local sem rede), monta a
   revisão pelo planejador e aplica só o que a pessoa aprovou, pelas MESMAS gravações das telas (useTarefas, useCompromissos,
   useCompras: fila + RLS + Desfazer). Memória, registro e retorno são online e só da pessoa (RPCs da v190, que conferem a flag no
   banco), como a faixa privada dos planos: não entram na fila porque sem rede o servidor não confere a flag nem o dono.
   O texto do pedido nunca é guardado: vai só para a função, que também não o grava. */
import { useCallback, useRef } from 'react';

import { hojeStr } from '@/lib/datas';
import { interpretarLocal } from '../../supabase/functions/assistente/simulado';
import { validarPedido, type Pedido } from '../../supabase/functions/assistente/contrato';
import { useCompras } from './compras';
import { useCompromissos } from './compromissos';
import { useDados } from './dados';
import { novoId } from './fila';
import { formDe } from './regras/tarefas';
import { diaDoAssistente, type DiaDoAssistente } from './regras/assistente/dia';
import type { Operacao, Revisao } from './regras/assistente/operacoes';
import { revisaoDoPedido } from './regras/assistente/revisao';
import { useSessao } from './sessao';
import { supabase } from './supabase';
import { useTarefas } from './tarefas';

export type Fonte = 'ia' | 'simulado' | 'local';
export type Entendido = { execucao: string; pedido: Pedido; revisao: Revisao; fonte: Fonte; diaUsado: DiaDoAssistente };
export type Resultado = { aplicadas: number; falhas: string[]; desfazer: (() => void) | null };
export type Fato = { id: string; categoria: string; chave: string; valor: string; fonte: string; valido_ate: string | null; versao: number; updated_at: string };

const agoraMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes();
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Só quem tem a flag no app_metadata (o admin liga; a pessoa não consegue mudar). O servidor confere de novo. */
export function useAssistenteLiberado() {
  const { sessao } = useSessao();
  return sessao?.user.app_metadata?.homya_assistente === true;
}

export function useAssistente() {
  const liberado = useAssistenteLiberado();
  const { dados } = useDados();
  const tarefas = useTarefas();
  const compromissos = useCompromissos();
  const compras = useCompras();
  const aplicando = useRef<string | null>(null);

  const entender = useCallback(
    async (texto: string, memoria: Fato[] = []): Promise<Entendido> => {
      const hoje = hojeStr(), agora = agoraMin();
      const d = diaDoAssistente(hoje, agora, dados.tarefas, dados.compromissos, dados.compras);
      let pedido: Pedido | null = null, fonte: Fonte = 'local';
      try {
        const { data, error } = await supabase.functions.invoke('assistente', {
          body: { texto, hoje, agora: hhmm(agora), itens: d.refs.map(({ ref, titulo, origem }) => ({ ref, titulo, origem })), memoria: memoria.slice(0, 20).map(f => ({ chave: f.chave, valor: f.valor })) },
        });
        const v = !error ? validarPedido(data?.pedido) : null; // a resposta do servidor também passa pelo contrato
        if (v?.ok) { pedido = v.pedido; fonte = data.fonte === 'ia' ? 'ia' : 'simulado'; }
      } catch { /* sem rede: o intérprete local responde */ }
      if (!pedido) pedido = interpretarLocal(texto, hoje);
      return { execucao: novoId(), pedido, revisao: revisaoDoPedido(pedido, d), fonte, diaUsado: d };
    },
    [dados.tarefas, dados.compromissos, dados.compras],
  );

  /* aplica uma operação pela gravação da tela dela; devolve o Desfazer ou um motivo de falha */
  const uma = useCallback(
    async (o: Operacao, hoje: string): Promise<(() => void) | string> => {
      const a = o.args;
      switch (o.ferramenta) {
        case 'tarefa.reagendar': {
          const t = tarefas.tarefas.find(x => x.id === o.alvo);
          if (!t) return 'a tarefa não está mais na lista';
          const des = tarefas.salvar(t, { ...formDe(t, hoje), dia: String(a.data), hora: a.hora ? String(a.hora) : '' });
          return des ?? (() => {});
        }
        case 'tarefa.criar': {
          const r = tarefas.criar({ ...formDe(null, hoje), titulo: String(a.titulo), dia: String(a.data ?? hoje), hora: a.hora ? String(a.hora) : '', soEu: true });
          return r ? r.desfazer : 'sem casa aberta para criar a tarefa';
        }
        case 'compromisso.criar': {
          const des = compromissos.criar({ titulo: String(a.titulo), dia: String(a.dia), hora: String(a.hora ?? ''), ate: '', todoAno: false, soEu: true });
          return des ?? 'sem casa aberta para criar o compromisso';
        }
        case 'compra.adicionar': {
          const r = compras.anotarItem(String(a.nome), a.quantidade && Number(a.quantidade) > 1 ? `${a.quantidade} un` : null);
          if (r.ja) return () => {}; // já estava na lista: nada a desfazer
          return r.desfazer ?? 'não deu para pôr na lista';
        }
        case 'compra.marcar_comprado': {
          const i = dados.compras.find(x => x.id === o.alvo);
          if (!i) return 'o item não está mais na lista';
          return i.checked ? () => {} : compras.alternar(i);
        }
        case 'memoria.salvar': {
          const { data, error } = await supabase.rpc('assistente_memoria_salvar', {
            p_id: null as unknown as string, p_categoria: String(a.categoria), p_chave: String(a.chave), p_valor: String(a.valor),
            p_valido_ate: (a.ate ? String(a.ate) : null) as unknown as string, p_versao: 1, p_fonte: 'assistente_confirmado',
          });
          if (error || !data) return error?.code === '23505' ? 'isso já está na memória' : 'não deu para guardar na memória';
          const id = (data as { id: string }).id;
          return () => { void supabase.rpc('assistente_memoria_apagar', { p_id: id }); };
        }
        default:
          return 'essa ação ainda não é feita pelo assistente';
      }
    },
    [tarefas, compromissos, compras, dados.compras],
  );

  /** Aplica só as operações aprovadas. Repetir a mesma execução não aplica de novo (idempotente no aparelho e no registro). */
  const aplicar = useCallback(
    async (e: Entendido, aprovadas: Operacao[]): Promise<Resultado> => {
      if (!liberado || aplicando.current === e.execucao) return { aplicadas: 0, falhas: [], desfazer: null };
      aplicando.current = e.execucao;
      const hoje = hojeStr();
      const desfazeres: (() => void)[] = [];
      const falhas: string[] = [];
      for (const o of aprovadas) {
        try {
          const r = await uma(o, hoje);
          if (typeof r === 'string') falhas.push(`${o.frase}: ${r}`);
          else desfazeres.push(r);
        } catch {
          falhas.push(`${o.frase}: não deu certo`);
        }
      }
      const intencoes = [...new Set(e.pedido.intencoes.map(i => i.tipo).filter(t => t !== 'pergunta' && t !== 'nao_suportado'))];
      // o registro guarda só tipos e contagens, nunca o texto; sem rede, fica sem registro (a mudança já foi pela fila)
      if (intencoes.length)
        void supabase.rpc('assistente_registrar', { p_id: e.execucao, p_dia: hoje, p_intencoes: intencoes, p_aplicadas: desfazeres.length, p_falhas: falhas.length }).then(() => {}, () => {});
      return {
        aplicadas: desfazeres.length,
        falhas,
        desfazer: desfazeres.length
          ? () => {
              [...desfazeres].reverse().forEach(f => f());
              void supabase.rpc('assistente_feedback', { p_id: e.execucao, p_resultado: null as unknown as string, p_motivo: null as unknown as string, p_desfeita: true }).then(() => {}, () => {});
            }
          : null,
      };
    },
    [liberado, uma],
  );

  return { liberado, entender, aplicar };
}

/** O retorno depois de aplicar (I01): só o resultado e o motivo, sem texto livre. */
export async function darRetorno(execucao: string, resultado: 'resolveu' | 'em_parte' | 'nao', motivo?: 'errou_o_pedido' | 'plano_ruim' | 'faltou_algo' | 'outro') {
  const { error } = await supabase.rpc('assistente_feedback', { p_id: execucao, p_resultado: resultado, p_motivo: (motivo ?? null) as unknown as string, p_desfeita: false });
  return !error;
}

/* Memória pessoal (F03, M-02, M-14): ler e apagar valem mesmo sem a flag (direito do titular); criar e mudar pedem a flag. */
export async function lerMemoria(): Promise<Fato[] | null> {
  const { data, error } = await supabase.from('memory_facts').select('id,categoria,chave,valor,fonte,valido_ate,versao,updated_at').order('updated_at', { ascending: false }).limit(300);
  return error ? null : (data as Fato[]);
}
export async function salvarFato(f: { id?: string; categoria: string; chave: string; valor: string; valido_ate?: string | null; versao?: number }) {
  const { data, error } = await supabase.rpc('assistente_memoria_salvar', {
    p_id: (f.id ?? null) as unknown as string, p_categoria: f.categoria, p_chave: f.chave, p_valor: f.valor,
    p_valido_ate: (f.valido_ate ?? null) as unknown as string, p_versao: f.versao ?? 1, p_fonte: 'usuario',
  });
  if (!error) return { ok: true as const, fato: data as unknown as Fato };
  const erro = error.code === '23505' ? 'Já existe um item com esse nome.' : error.code === '40001' ? 'Mudou em outro aparelho. Abra de novo.' : error.code === '54000' ? 'A memória está cheia. Apague itens antigos.' : 'Não deu para salvar. Confira a conexão.';
  return { ok: false as const, erro };
}
export async function apagarFato(id: string) {
  const { data, error } = await supabase.rpc('assistente_memoria_apagar', { p_id: id });
  return !error && data === true;
}
