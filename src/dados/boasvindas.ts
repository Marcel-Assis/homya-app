/* Boas-vindas: criar a casa ou entrar com o convite (create_household e join_household esperam o servidor, porque o id da
   casa vem dele) e depois gravar o que as respostas pedem, pela fila e já na casa nova (doOnboard e orgApply do PWA):
   morar sozinho(a) (households.lives_alone), Sem pontos (set_hide), os blocos do Hoje desligados (set_tela), as 3 tarefas
   prontas e as necessidades escolhidas, guardadas no aparelho para o Hoje mostrar os primeiros passos. */
import { hojeStr } from '@/lib/datas';
import { gravar } from '@/lib/guardado';
import { pedirConvite } from './convite';
import { chamarFuncao, gravarLinha, novoId } from './fila';
import { NOVATO } from './regras/dicas';
import { supabase } from './supabase';
import { marcarAvisoDoDia2 } from './diaDois';
import { aplicarDe, CINCO, TRES, type Caminho, type Respostas } from './regras/boasvindas';
import { colunasDe, formDe } from './regras/tarefas';
import { mudarNa, telaDe, type Tela } from './regras/telas';

export const chaveMetas = (casa: string) => `homya-metas-${casa}`;

export async function comecarCasa(
  c: Caminho,
  f: { apelido: string; nome: string; codigo: string },
  r: Respostas,
  eu: string,
): Promise<{ id: string } | { erro: string; campo?: 'codigo' }> {
  const q =
    c === 'criar'
      ? supabase.rpc('create_household', {
          p_name: f.nome.trim(),
          p_display_name: f.apelido.trim(),
          p_avatar: '🙂',
        })
      : supabase.rpc('join_household', {
          p_code: f.codigo.trim().toUpperCase(),
          p_display_name: f.apelido.trim(),
          p_avatar: '🙂',
        });
  const res = await q.then(
    x => x,
    () => ({ data: null, error: { message: 'network' }, status: 0 }),
  );
  const id = (res.data as { id?: string } | null)?.id;
  if (res.error || !id) {
    if (res.status === 0) return { erro: 'Sem internet. Conecte e tente de novo.' };
    return c === 'entrar'
      ? {
          erro: 'Esse código não abriu nenhuma casa. Confira com quem te convidou.',
          campo: 'codigo',
        }
      : { erro: 'Não deu para criar a casa agora. Tente de novo.' };
  }
  /* quem entrou por convite também vê os primeiros passos (a casa é nova neste aparelho), na ordem padrão */
  if (c === 'criar') await aplicar(id, r, eu);
  else await gravar(chaveMetas(id), []);
  /* quem mora junto: a janela "Casa criada!" pede o convite uma vez */
  if (c === 'criar' && !aplicarDe(r).sozinho) pedirConvite(id);
  return { id };
}

async function aplicar(casa: string, r: Respostas, eu: string) {
  const a = aplicarDe(r);
  /* quem fez as boas-vindas no app novo nunca vê o "O que mudou" nem as dicas de quem vem do site (src/dados/regras/dicas.ts) */
  chamarFuncao('mark_guide_done', { p_id: NOVATO }, casa);
  if (a.sozinho) gravarLinha('households', { id: casa }, { patch: { lives_alone: true } }, casa);
  /* Sem pontos e os blocos do Hoje valem para a pessoa em todas as casas: junta com o que ela já tinha escolhido */
  if (a.ocultar.length || a.blocosDesligados.length) {
    const [pr, od] = await Promise.all([supabase.rpc('get_prefs'), supabase.rpc('get_orders')]).catch(() => [null, null]);
    if (a.ocultar.length) {
      const antes = (pr?.data as { hide?: string[] } | null)?.hide;
      chamarFuncao(
        'set_hide',
        {
          p_hide: [...new Set([...(Array.isArray(antes) ? antes : []), ...a.ocultar])],
        },
        casa,
      );
    }
    if (a.blocosDesligados.length) {
      let t: Tela = telaDe((od?.data as { telas?: Record<string, Tela> } | null)?.telas, 'hoje');
      for (const k of a.blocosDesligados) t = mudarNa(t, k, false, true);
      chamarFuncao('set_tela', { p_key: 'hoje', p_cfg: t }, casa);
    }
  }
  if (a.tres) {
    const hoje = hojeStr();
    for (const [titulo, repete, cada, semana] of TRES) {
      const f = {
        ...formDe(null, hoje),
        titulo,
        repete,
        cada,
        ...(semana.length ? { semana } : {}),
      };
      gravarLinha(
        'tasks',
        { id: novoId() },
        {
          ins: {
            household_id: casa,
            ...colunasDe(f),
            points: 10,
            created_by: eu,
          },
        },
        casa,
      );
    }
  }
  if (a.cinco)
    for (const title of CINCO)
      gravarLinha('shopping_items', { id: novoId() }, { ins: { household_id: casa, title, quantity: null, added_by: eu, checked: false, checked_at: null, price: null } }, casa);
  void marcarAvisoDoDia2(a.cinco);
  await gravar(chaveMetas(casa), a.metas);
}
