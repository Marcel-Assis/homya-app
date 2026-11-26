/* Excluir cadastro exige confirmação do servidor. Capturar a conta antes do
   pedido: uma resposta tardia não deve limpar os dados de quem entrou depois. */
import { supabase } from './supabase';
import { apagarCopias } from './copiaLocal';

export async function excluirCadastro(): Promise<{ ok: true } | { ok: false; erro: string }> {
  try {
    const sessao = await supabase.auth.getSession();
    const alvo = sessao.data.session;
    if (sessao.error || !alvo) return { ok: false, erro: 'Entre de novo para excluir seu cadastro.' };
    const { data, error } = await supabase.functions.invoke('account', {
      body: { action: 'delete', confirm: 'EXCLUIR' },
      headers: { Authorization: 'Bearer ' + alvo.access_token },
    });
    if (error || !data?.ok) {
      const msg = String(data?.error || error?.message || '');
      return { ok: false, erro: /fetch|network|internet/i.test(msg) ? 'Sem internet. Conecte e tente de novo.' : 'Não deu para confirmar a exclusão agora. Tente de novo ou fale com o suporte.' };
    }
    await apagarCopias(alvo.user.id);
    const atual = await supabase.auth.getSession();
    if (atual.data.session?.user.id === alvo.user.id) {
      const saida = await supabase.auth.signOut({ scope: 'local' });
      if (saida.error) return { ok: false, erro: 'Cadastro excluído, mas não foi possível encerrar a sessão neste aparelho. Saia e entre novamente.' };
    }
    return { ok: true };
  } catch { return { ok: false, erro: 'Não foi possível confirmar a exclusão. Confira a conexão ou fale com o suporte.' }; }
}
