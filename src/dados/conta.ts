/* O cadastro: excluir de vez, dentro do app (a Apple e o Google pedem). Usa a mesma função account do PWA (supabase/functions/account
   no casa-em-dia): a pessoa sai de todas as casas (a casa onde só tem ela é apagada), os avisos do aparelho somem e o login é apagado.
   Precisa de internet: não entra na fila, porque não tem volta e a pessoa precisa ver que deu certo. */
import { supabase } from './supabase';
import { apagarCopias } from './copiaLocal';

export async function excluirCadastro(): Promise<{ ok: true } | { ok: false; erro: string }> {
  const { data, error } = await supabase.functions.invoke('account', { body: { action: 'delete', confirm: 'EXCLUIR' } });
  if (error || !data?.ok) {
    const msg = String(data?.error || error?.message || '');
    return { ok: false, erro: /fetch|network|internet/i.test(msg) ? 'Sem internet. Conecte e tente de novo.' : 'Não deu para excluir agora. Tente de novo em alguns minutos.' };
  }
  const eu = (await supabase.auth.getSession()).data.session?.user.id;
  if (eu) await apagarCopias(eu); // a cópia das casas não fica no aparelho (R1)
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  return { ok: true };
}
