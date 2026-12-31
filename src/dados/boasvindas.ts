/* Boas-vindas: criar a casa ou entrar com o convite (create_household e join_household esperam o servidor, porque o id da
   casa vem dele) e depois gravar o que as respostas pedem, pela fila e já na casa nova (doOnboard e orgApply do PWA):
   morar sozinho(a) (households.lives_alone), Sem pontos (set_hide), os blocos do Hoje desligados (set_tela), as tarefas da casa
   que a pessoa marcou (com dias, hora e o revezamento, v197) e as necessidades escolhidas, guardadas no aparelho para o Hoje
   mostrar os primeiros passos. O convite agora é um passo das boas-vindas (não abre mais a janela "Casa criada!"). */
import { hojeStr } from '@/lib/datas';
import { gravar, ler } from '@/lib/guardado';
import { chamarFuncao, gravarLinha, novoId } from './fila';
import { NOVATO } from './regras/dicas';
import { supabase } from './supabase';
import { PRESENTE_LIGADO } from './regras/planos';
import { marcarAvisoDoDia2 } from './diaDois';
import { aplicarDe, CINCO, colunasDaTarefaPronta, type Caminho, type ContaNova, type Divisao, type Origem, type Respostas, type TarefaPronta } from './regras/boasvindas';
import { tipoDaConta } from './regras/plano';
import { mudarNa, telaDe, type Tela } from './regras/telas';

export const chaveMetas = (casa: string) => `homya-metas-${casa}`;

/* o que a entrada em 3 telas cria (12/12/2026): as contas escritas ou tocadas e o que falta comprar */
export type Extras = { contas?: ContaNova[]; compras?: string[] };
export type ContaCriada = ContaNova & { id: string };
export type CasaCriada = { id: string; nome: string; codigo: string | null; contas: ContaCriada[] };

export async function comecarCasa(
  c: Caminho,
  f: { apelido: string; nome: string; codigo: string },
  r: Respostas & { tarefas: TarefaPronta[]; divisao: Divisao } & Extras,
  eu: string,
): Promise<CasaCriada | { erro: string; campo?: 'codigo' }> {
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
  const casa = res.data as { id?: string; name?: string; invite_code?: string } | null;
  const id = casa?.id;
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
  let contas: ContaCriada[] = [];
  if (c === 'criar') contas = await aplicar(id, r, eu);
  else await gravar(chaveMetas(id), []);
  return { id, nome: casa?.name ?? f.nome.trim(), codigo: casa?.invite_code ?? null, contas };
}

async function aplicar(casa: string, r: Respostas & { tarefas: TarefaPronta[]; divisao: Divisao } & Extras, eu: string): Promise<ContaCriada[]> {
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
  const hoje = hojeStr();
  for (const t of r.tarefas.filter(x => x.marcada))
    gravarLinha('tasks', { id: novoId() }, { ins: { household_id: casa, ...colunasDaTarefaPronta(t, r.divisao, a.sozinho, hoje, eu), points: 10, created_by: eu } }, casa);
  if (a.cinco)
    for (const title of CINCO)
      gravarLinha('shopping_items', { id: novoId() }, { ins: { household_id: casa, title, quantity: null, added_by: eu, checked: false, checked_at: null, price: null } }, casa);
  /* as contas da entrada nascem da casa e sem dono: a 3ª tela pergunta quem paga cada uma */
  const contas: ContaCriada[] = (r.contas ?? []).map(x => ({ ...x, id: novoId() }));
  for (const x of contas)
    gravarLinha(
      'bills',
      { id: x.id },
      {
        ins: {
          household_id: casa,
          title: x.titulo,
          private: false,
          amount: x.valor,
          variable: x.valor == null,
          due_day: x.diaVence,
          category: tipoDaConta(x.titulo),
          recurring: true,
          month: null,
          currency: null,
          installments: null,
          start_month: x.inicio,
          active: true,
          created_by: eu,
        },
      },
      casa,
    );
  for (const title of r.compras ?? [])
    gravarLinha('shopping_items', { id: novoId() }, { ins: { household_id: casa, title, quantity: null, added_by: eu, checked: false, checked_at: null, price: null } }, casa);
  void marcarAvisoDoDia2(a.cinco);
  await gravar(chaveMetas(casa), a.metas);
  /* os objetivos também vão para o banco, para a semana com a IA sugerir pelo objetivo (v203); ligada só com o ok da pessoa em Sua semana */
  chamarFuncao('set_semana_ia', { p_ligada: false, p_objetivos: a.metas }, casa);
  return contas;
}

/* "Eu pago" na 3ª tela: a conta fica com quem criou a casa */
export function ficarComAConta(conta: string, casa: string, eu: string) {
  gravarLinha('bills', { id: conta }, { patch: { assigned_to: eu } }, casa);
}

/* "Como você conheceu o Homya?" (opcional): uma resposta por pessoa, pela fila; o app não lê de volta (v197) */
export function gravarComoConheceu(o: Origem, casa: string) {
  chamarFuncao('set_como_conheceu', { p_resposta: o }, casa);
}

/* o presente de 14 dias do Plus (Gus 06/12/2026, DEC-M-052, v202): no fim das boas-vindas de quem cria a casa, no app da loja e com os
   planos ligados. Espera o servidor, como create_household, e não vai pela fila: a tela precisa da resposta (até quando vale) e o banco
   decide se a pessoa ainda pode ganhar (uma vez por pessoa e por casa). Sem internet, fica um pendente no aparelho e o Hoje tenta de
   novo ao abrir (tentarPresentePendente). Na web não abre: lá não há compra. */
const PENDENTE = 'homya-presente-pendente';
export async function abrirPresente(web: boolean): Promise<{ ate: string } | null> {
  if (web || !PRESENTE_LIGADO) return null;
  try {
    const { data: fl, error: e1 } = await supabase.from('app_config').select('value').eq('key', 'flags').maybeSingle();
    if (e1) throw e1;
    if ((fl?.value as Record<string, unknown> | null)?.planos !== true) return null;
    const { data, error } = await supabase.rpc('abrir_presente');
    if (error) throw error;
    await gravar(PENDENTE, false);
    const r = data as { ok?: boolean; ate?: string } | null;
    return r?.ok && r.ate ? { ate: r.ate } : null;
  } catch {
    await gravar(PENDENTE, true);
    return null;
  }
}
/** O presente que não abriu por falta de internet: tenta de novo (uma vez por abertura do Hoje). true = abriu agora. */
export async function tentarPresentePendente(web: boolean): Promise<boolean> {
  if (web || !PRESENTE_LIGADO || !(await ler<boolean>(PENDENTE, false))) return false;
  return !!(await abrirPresente(web));
}

/** O presente pedido na tela do Plus (Gus 10/12/2026, DEC-M-064: "Começar 14 dias de presente"): a mesma função do banco, que decide se
 *  a pessoa ainda pode ganhar. Diz por que não abriu, para a tela seguir para a loja (já usou, já tem o Plus) ou pedir para tentar de novo. */
export async function pedirPresente(): Promise<{ ate: string } | { motivo: 'ja_usou' | 'ja_tem_plus' | 'sem_rede' }> {
  try {
    const { data, error } = await supabase.rpc('abrir_presente');
    if (error) throw error;
    const r = data as { ok?: boolean; ate?: string; motivo?: string } | null;
    if (r?.ok && r.ate) return { ate: r.ate };
    return { motivo: r?.motivo === 'ja_tem_plus' ? 'ja_tem_plus' : 'ja_usou' };
  } catch {
    return { motivo: 'sem_rede' };
  }
}
