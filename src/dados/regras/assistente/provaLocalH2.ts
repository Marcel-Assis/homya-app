// Prova local de compatibilidade entre intenção v1 e a primeira fatia H2.
// Não é executor, catálogo de IA, permissão, integração de rede ou proposta aplicável.
import { validarPedido, type Intencao } from '../../../../supabase/functions/assistente/contrato';
import { validarConsultaPrimeiraFatia, validarPedidoPrimeiraFatia } from './primeiraFatia';

type Lacuna = 'data_necessaria' | 'atributos_nao_suportados' | 'recorte_incompleto' |
  'referencia_nao_disponivel' | 'tarefa_nao_editavel' | 'data_fora_do_recorte' |
  'edicao_repetida' | 'planejamento_sem_paridade' | 'capacidade_nao_suportada';
type Previa =
  | { estado: 'simulacao'; tipo: 'criar'; titulo: string; dia: string; hora: string | null }
  | { estado: 'simulacao'; tipo: 'reagendar'; titulo: string; de: string; para: string; hora: string | null }
  | { estado: 'informativo'; intencao: Extract<Intencao, {tipo:'orientar'|'pergunta'|'nao_suportado'}> }
  | { estado: 'lacuna'; tipo: Intencao['tipo']; motivo: Lacuna };

/** Referências rN são compartilhadas explicitamente pela fixture confiável, nunca
 * inferidas da posição dos itens nem recebidas do fornecedor. Sem UUID ou recorte opaco,
 * nenhum resultado pode ser aplicado pelo workspace. */
export function simularIntencoesH2(
  entrada: unknown, periodo: unknown, resposta: unknown,
  referencias: ReadonlyMap<string, string>,
): { estado: 'invalido' } | { estado: 'simulado'; previas: Previa[] } {
  const pedido = validarPedido(entrada);
  const consulta = validarPedidoPrimeiraFatia(periodo);
  if (!pedido.ok || !consulta.ok || consulta.pedido.tipo !== 'consultar') return { estado: 'invalido' };
  const { inicio, fim } = consulta.pedido;
  const projecao = validarConsultaPrimeiraFatia(consulta.pedido, resposta);
  const alvos = new Set<string>();
  const previas = pedido.pedido.intencoes.map((i): Previa => {
    const lacuna = (motivo: Lacuna): Previa => ({ estado:'lacuna', tipo:i.tipo, motivo });
    switch (i.tipo) {
      case 'orientar':
      case 'pergunta':
      case 'nao_suportado':
        return { estado:'informativo', intencao:i };
      case 'criar_tarefa':
        if (i.fim !== undefined || i.avisoMin !== undefined || i.recorrencia !== undefined ||
            i.ate !== undefined || i.passos !== undefined) return lacuna('atributos_nao_suportados');
        if (!i.data) return lacuna('data_necessaria');
        if (i.data < inicio || i.data > fim) return lacuna('data_fora_do_recorte');
        return { estado:'simulacao', tipo:'criar', titulo:i.titulo.trim().replace(/\s+/g,' '), dia:i.data, hora:i.hora ?? null };
      case 'adiar_item': {
        if (projecao.estado !== 'completo') return lacuna('recorte_incompleto');
        if (!i.para) return lacuna('data_necessaria');
        if (i.para < inicio || i.para > fim) return lacuna('data_fora_do_recorte');
        const ref = referencias.get(i.ref);
        const alvo = projecao.itens.find(item => item.ref === ref);
        if (!alvo) return lacuna('referencia_nao_disponivel');
        if (alvo.tipo !== 'tarefa' || alvo.estado !== 'aberta') return lacuna('tarefa_nao_editavel');
        if (i.para <= alvo.dia) return lacuna('data_fora_do_recorte');
        if (alvos.has(alvo.ref)) return lacuna('edicao_repetida');
        alvos.add(alvo.ref);
        return { estado:'simulacao', tipo:'reagendar', titulo:alvo.titulo, de:alvo.dia, para:i.para, hora:alvo.hora };
      }
      case 'replanejar_dia':
        // H2 ainda não projeta prioridade e duração de tarefas. Não inventar esses valores.
        return lacuna('planejamento_sem_paridade');
      default:
        return lacuna('capacidade_nao_suportada');
    }
  });
  return { estado:'simulado', previas };
}
