/* Botões no próprio aviso (retenção 21/12/2026, print B, DEC-M-206): registra as categorias no aparelho e faz o que o botão pediu
   sem abrir o app. Tudo passa pela fila (chamarFuncao, gravarLinha), como qualquer gravação: sem internet, sai na próxima vez.
   Caminhos: no iPhone, o sistema acorda o app em segundo plano e a resposta chega ao ouvinte; no Android com o app fechado, a
   tarefa em segundo plano (expo-task-manager) recebe a resposta. Os dois chamam fazerAcaoDoAviso. As regras em regras/acaoDoAviso.ts. */
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { hojeStr, somarDias } from '@/lib/datas';
import { carregarFila, chamarFuncao, enviar, gravarLinha, novoId } from './fila';
import { medirNoPainel as medir } from './medicao';
import { CATEGORIAS, chaveDaResposta, ehAcaoDoAviso, passoDoAviso } from './regras/acaoDoAviso';
import { optsAoAdiar } from './regras/tarefas';
import { supabase } from './supabase';

const nativo = Platform.OS === 'ios' || Platform.OS === 'android';
const feitas = new Set<string>();

/* o botão do aviso que não abre o app (os outros toques seguem abrindo a aba, em avisos.ts) */
export const ehBotaoDoAviso = (r: Notifications.NotificationResponse | null) => !!r && ehAcaoDoAviso(r.actionIdentifier);

/* as categorias com os botões, uma vez por abertura (o sistema guarda; registrar de novo só atualiza) */
let registradas = false;
export async function registrarBotoesDoAviso() {
  if (!nativo || registradas) return;
  registradas = true;
  try {
    await Promise.all(
      Object.entries(CATEGORIAS).map(([id, bs]) =>
        Notifications.setNotificationCategoryAsync(
          id,
          bs.map(b => ({ identifier: b.id, buttonTitle: b.titulo, options: { opensAppToForeground: false } })),
        ),
      ),
    );
  } catch {
    registradas = false;
  }
}

/* faz o que o botão pediu; true = entrou na fila */
export async function fazerAcaoDoAviso(acao: string, idDoAviso: string, dados: unknown): Promise<boolean> {
  const passo = passoDoAviso(acao, dados);
  if (!passo) return false;
  const chave = chaveDaResposta(idDoAviso, acao);
  if (feitas.has(chave)) return false;
  feitas.add(chave);
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) return false;
  await carregarFila(uid); // com o app fechado a fila ainda não foi lida
  const hoje = hojeStr();
  if (passo.tipo === 'concluir') {
    chamarFuncao('complete_task', { p_task_id: passo.tarefa, p_today: hoje, p_done_at: new Date().toISOString() }, passo.casa, { cid: novoId() });
  } else if (passo.tipo === 'adiar') {
    /* a regra de repetir fica (optsAoAdiar): precisa da tarefa como está agora */
    /* a leitura vai com a casa do aviso (x-casa), que pode não ser a aberta no aparelho */
    const { data: t } = await supabase.from('tasks').select('due_date, recurrence_days, opts').eq('id', passo.tarefa).setHeader('x-casa', passo.casa).maybeSingle();
    const amanha = somarDias(hoje, 1);
    const opts = t?.due_date ? optsAoAdiar({ due_date: t.due_date, recurrence_days: t.recurrence_days, opts: t.opts as Record<string, unknown> | null }) : null;
    gravarLinha('tasks', { id: passo.tarefa }, { patch: opts ? { due_date: amanha, opts } : { due_date: amanha } }, passo.casa);
  } else {
    /* já paga por alguém: nada. O mês pode ter a linha sem pagar (valor anotado ou deixado no mês): a gravação troca essa linha
       (upsert por conta e mês), e funciona também quando a leitura falhou sem internet */
    const { data: antes } = await supabase.from('bill_payments').select('paid').eq('bill_id', passo.conta).eq('month', passo.mes).setHeader('x-casa', passo.casa).maybeSingle();
    if (antes?.paid) return false;
    const row = { household_id: passo.casa, bill_id: passo.conta, month: passo.mes, amount: passo.valor, paid: true, paid_by: uid, paid_on: hoje, left_unpaid: false };
    gravarLinha('bill_payments', { bill_id: passo.conta, month: passo.mes }, { ins: row, up: 'bill_id,month' }, passo.casa);
  }
  medir('aviso', { b: acao });
  await enviar();
  return true;
}

/* Android com o app fechado: a resposta ao botão chega a esta tarefa (no iPhone não registra: lá o ouvinte recebe) */
const TAREFA = 'homya-botao-do-aviso';
export function ligarBotoesEmSegundoPlano() {
  if (Platform.OS !== 'android') return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const TaskManager = require('expo-task-manager') as typeof import('expo-task-manager');
    if (!TaskManager.isTaskDefined(TAREFA)) {
      TaskManager.defineTask<Notifications.NotificationTaskPayload>(TAREFA, async ({ data }) => {
        const d = data as unknown as { actionIdentifier?: string; notification?: { request?: { identifier?: string; content?: { data?: Record<string, unknown> } } } };
        if (!d || !ehAcaoDoAviso(d.actionIdentifier)) return Notifications.BackgroundNotificationTaskResult.NoData;
        const ok = await fazerAcaoDoAviso(d.actionIdentifier, d.notification?.request?.identifier ?? String(Date.now()), d.notification?.request?.content?.data?.acao);
        return ok ? Notifications.BackgroundNotificationTaskResult.NewData : Notifications.BackgroundNotificationTaskResult.NoData;
      });
    }
    void Notifications.registerTaskAsync(TAREFA).catch(() => {});
  } catch {}
}
