/* Avisos no celular: as regras sem tela (testadas em __tests__/avisos.test.ts).
   A função push do banco manda o mesmo aviso ao site e ao app, com o endereço do PWA ("./?aba=compras&casa=…");
   aqui ele vira a aba do app novo e a casa que o aviso fala. */

/* as abas do PWA e onde elas moram no app novo (o public/sw.js repete esta lista para os avisos do navegador; Tarefas e Hábitos ficam no Hoje e no Eu; o placar, o mural e as anotações na Casa) */
export const ABAS: Record<string, string> = {
  hoje: '/',
  tarefas: '/',
  compras: '/compras',
  contas: '/financas',
  bills: '/financas',
  objetivos: '/eu',
  goals: '/eu',
  placar: '/casa',
  anotacoes: '/casa',
  mya: '/pedir',
  plus: '/eu/plus',
};

export type Destino = { rota: string; casa: string | null };

export function destinoDoAviso(url: unknown, vez = 'aviso'): Destino {
  if (typeof url !== 'string' || !url) return { rota: '/', casa: null };
  const q = url.includes('?') ? url.slice(url.indexOf('?') + 1).split('#')[0] : '';
  const p = new Map(
    q
      .split('&')
      .filter(Boolean)
      .map(par => {
        const [k, v = ''] = par.split('=');
        return [decodeURIComponent(k), decodeURIComponent(v)] as [string, string];
      }),
  );
  const c = p.get('casa') || null, casa = c && /^[0-9a-f-]{36}$/i.test(c) ? c : null;
  /* as ideias da Mya (DEC-M-108): abrem a conversa com o pedido pronto (vez: cada toque é um envio novo); no Grátis, o Plus */
  const pedido = (p.get('pedido') ?? '').trim().slice(0, 300);
  if (p.get('aba') === 'mya' && pedido)
    return { rota: `/pedir?pedido=${encodeURIComponent(pedido)}&vez=${encodeURIComponent(vez)}${p.get('de') === 'eu' ? '&de=eu' : ''}`, casa };
  /* fechar o dia (DEC-M-128): o Hoje abre a folha (vez: cada toque abre de novo) */
  if ((p.get('aba') ?? 'hoje') === 'hoje' && p.get('fechar') === '1') return { rota: `/?fechar=${encodeURIComponent(vez)}`, casa };
  /* o resumo da semana de domingo (DEC-M-247): o Resumo na parte da casa, na semana do aviso (de = a segunda-feira) */
  if (p.get('aba') === 'resumo') {
    const de = p.get('de') ?? '';
    return { rota: `/resumo?tipo=semana&parte=casa${/^\d{4}-\d{2}-\d{2}$/.test(de) ? `&de=${de}` : ''}`, casa };
  }
  return { rota: ABAS[p.get('aba') ?? ''] ?? '/', casa };
}

/* o código do aparelho que o serviço de avisos da Expo dá (o banco confere o mesmo formato em save_app_push) */
export const tokenValido = (t: unknown): t is string => typeof t === 'string' && t.length <= 200 && /^Expo(nent)?PushToken\[[^\]]+\]$/.test(t);

/* Na web (homya.app): a chave pública do Web Push, a mesma do PWA antigo e do cofre do banco (push_config), para quem já
   recebia continuar recebendo sem pedir de novo. É pública: vai para o navegador de todo mundo. */
export const CHAVE_DO_PUSH_WEB = 'BCBiIoWICFPci2NbvAFCtHUBJNcy0iN-iCI4zOwOZMeUFPsH11ph4ALTHYDAFZV_ITvpLGgNpvTrDeyItB1KUbY';

/* a chave em base64 de endereço, em bytes, como o pushManager.subscribe pede */
export function bytesDaChave(b64: string): Uint8Array {
  const s = (b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/* o que a web deste aparelho deixa: 'pode' (Chrome, Android, computador, iPhone com o Homya na Tela de Início), 'instalar'
   (iPhone no Safari: o iOS só manda aviso ao site aberto pela Tela de Início) ou 'nao' (navegador sem Web Push) */
export type WebPush = 'pode' | 'instalar' | 'nao';
export function webPushDoAparelho(a: { temPush: boolean; iphone: boolean; instalado: boolean }): WebPush {
  if (a.temPush) return 'pode';
  return a.iphone && !a.instalado ? 'instalar' : 'nao';
}

/* O estado das notificações neste aparelho (useAvisos): 'bloqueado' = a pessoa (ou o navegador) negou e só os ajustes liberam;
   'instalar' = iPhone no Safari, que só avisa com o Homya na Tela de Início; 'indisponivel' = navegador ou aparelho sem avisos. */
export type EstadoAvisos = 'carregando' | 'ligado' | 'desligado' | 'bloqueado' | 'instalar' | 'indisponivel';

/* Ligar as notificações à vista (Gus, 12/11): antes da correção dos avisos e da chave no PWA, muita gente ficou com eles desligados
   sem saber que dá para ligar. Um aviso no alto do Hoje e do Seu perfil, num toque:
   - 'ligar': ainda não deu a permissão (ou deu e o aparelho não está inscrito): o toque pede a permissão e liga;
   - 'liberar': negou antes: só os ajustes do celular ou do site liberam (o toque mostra onde);
   - 'instalar': iPhone no Safari: só no Seu perfil (no Hoje o aviso de instalar já aparece e diz o mesmo).
   Quem desligou de propósito na chave dos Ajustes não vê nada (a escolha é dela). No Hoje, o X esconde por DIAS_SEM_PEDIR_AVISOS;
   no Seu perfil o aviso fica até ligar, porque ali a pessoa foi procurar os ajustes. */
export const DIAS_SEM_PEDIR_AVISOS = 14;
export type PedidoDeAvisos = 'ligar' | 'liberar' | 'instalar' | null;

export function pedidoDeAvisos(p: {
  estado: EstadoAvisos;
  /* desligou na chave de Ajustes › Notificações, neste aparelho */
  escolheuDesligar: boolean;
  lugar: 'hoje' | 'perfil';
  /* quando tocou no X do Hoje, em ms */
  dispensado?: number | null;
  agora: number;
  /* a conta é nova e ainda não viu o pedido depois do 1º "pagou" (cedoParaPedir): o Hoje não pede ainda */
  cedo?: boolean;
}): PedidoDeAvisos {
  if (p.lugar === 'hoje' && p.cedo) return null;
  if (p.lugar === 'hoje' && p.dispensado && p.agora - p.dispensado < DIAS_SEM_PEDIR_AVISOS * 864e5) return null;
  if (p.estado === 'bloqueado') return 'liberar';
  if (p.estado === 'instalar') return p.lugar === 'perfil' ? 'instalar' : null;
  if (p.estado === 'desligado') return p.escolheuDesligar ? null : 'ligar';
  return null;
}

/* Avisos depois do 1º "pagou" (Gus 12/12/2026, P0 da avaliação, print a1): quem acabou de chegar não recebe o pedido de avisos de
   cara. O pedido vem quando a pessoa marca a primeira conta como paga, com o exemplo do aviso que a casa recebe. Nos primeiros 7 dias
   da conta, o aviso do alto do Hoje espera esse momento; depois disso (ou depois do pedido), volta a valer como antes */
export const DIAS_ATE_PEDIR_NO_HOJE = 7;
export const cedoParaPedir = (criadaEm: string | null | undefined, jaPedido: boolean, agora: number) =>
  !jaPedido && !!criadaEm && agora - Date.parse(criadaEm) < DIAS_ATE_PEDIR_NO_HOJE * 864e5;

/* o exemplo do lembrete da manhã na janela da 1ª tarefa feita (retenção 21/12/2026, print A, DEC-M-205): até duas tarefas abertas
   da pessoa (dela ou sem dono) para hoje ou amanhã, sem a que acabou de ser feita; sem nenhuma, um exemplo geral */
type TarefaDoExemplo = { title: string; status: string; due_date: string | null; assigned_to: string | null; private?: boolean | null; created_by?: string | null };
export function exemploDaManha(tarefas: readonly TarefaDoExemplo[], eu: string | null, feita: string, hoje = new Date()): string {
  const d = (n: number) => {
    const x = new Date(hoje);
    x.setDate(x.getDate() + n);
    return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  };
  const ate = d(1);
  const nomes = [
    ...new Set(
      tarefas
        .filter(t => t.status === 'open' && !!t.due_date && t.due_date <= ate && t.title !== feita)
        .filter(t => !t.assigned_to || t.assigned_to === eu)
        .filter(t => !t.private || !t.created_by || t.created_by === eu)
        .map(t => t.title.trim())
        .filter(Boolean),
    ),
  ].slice(0, 2);
  if (!nomes.length) return 'Hoje: as tarefas do dia e as contas que vencem.';
  const min = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
  return `Hoje: ${nomes.map(min).join(' e ')}.`;
}
