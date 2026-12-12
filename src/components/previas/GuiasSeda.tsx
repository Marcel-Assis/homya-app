/* O guia de uso de cada aba da Homya Seda (Gus 06/12/2026: "precisa explicar bem pra quem é leigo"). Linguagem simples: frases
   curtas, sem termo técnico, dizendo onde tocar e o que acontece. Desde 12/12/2026 é um passeio (ui/Passeio.tsx) que acende os pontos
   de verdade da aba. Abre sozinho uma vez na primeira visita à aba, só para quem chegou depois da Seda; quem já usava o app vê uma
   vez a novidade "O Homya mudou de cara" no Hoje.
   As chaves (até 20 letras minúsculas) ficam na conta, em perfil.guias, como as do Como funciona antigo (Previas.tsx).
   Nos exemplos, só nomes de mentira (Bia e Léo). */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { GuiaSeda, LinhaAgenda, Passeio, type PaginaDoGuia, type PassoDoPasseio } from '@/components/ui';
import { useDicas } from '@/dados/dicas';
import { CHAVES_DOS_GUIAS as K, jaUsava } from '@/dados/regras/guias';
import { PASSEIOS, type AbaDoPasseio, type PassoSemTela } from '@/dados/regras/passeios';
import { useSessao } from '@/dados/sessao';

export type AbaDoGuia = AbaDoPasseio;

const nada = () => {};

/* o exemplo desenhado de cada passo (dados de mentira, num quadro que não se toca) */
const EXEMPLOS: Record<NonNullable<PassoSemTela['exemplo']>, ReactNode> = {
  feito: <LinhaAgenda semana="HOJE" dia="" categoria="cat-limpeza" nome="Tirar o lixo" detalhe="sua vez" feito aoMarcar={nada} />,
  item: <LinhaAgenda semana="" dia="" semData categoria="cat-compras" nome="Leite" detalhe="2 caixas" feito aoMarcar={nada} />,
};
const comExemplos = (aba: AbaDoGuia): PassoDoPasseio[] => PASSEIOS[aba].passos.map(p => ({ ...p, exemplo: p.exemplo ? EXEMPLOS[p.exemplo] : undefined }));

/* a novidade para quem já usava o app, uma vez, no Hoje */
const O_QUE_MUDOU: { chave: string; paginas: PaginaDoGuia[] } = {
  chave: K.mudou,
  paginas: [
    {
      titulo: 'O Homya mudou de cara',
      texto:
        'Está tudo aqui, só mudou de lugar.\n\n• O Hoje agora fica no meio do menu de baixo. As outras abas são Pessoal, Casa, Compras e Finanças.\n\n• Cada aba mostra só o que é dela. O mês e o acerto estão em Finanças. A semana da casa está na Casa.\n\n• No canto de baixo, toque na Mya e escreva o que precisa, do jeito que você falaria.\n\n• As cores agora querem dizer algo: cada tipo de conta tem a sua.\n\nPara entender uma tela, toque no ponto de interrogação lá em cima.',
    },
  ],
};

/* abre sozinho uma vez (marca como visto ao abrir, na conta e no aparelho); `abrir` é o ? do alto */
function useUmaVez(chave: string, pode: boolean) {
  const { mostra, marcar } = useDicas();
  const [manual, setManual] = useState(false);
  const primeira = pode && mostra(chave);
  useEffect(() => {
    if (!primeira) return;
    setManual(true);
    marcar(chave);
  }, [primeira, chave, marcar]);
  const abrir = useCallback(() => setManual(true), []);
  const fechar = useCallback(() => setManual(false), []);
  return { aberta: manual || primeira, abrir, fechar };
}

/* o controle do guia da aba (antes de qualquer return da tela): abre sozinho só para quem chegou depois da Seda */
export function useGuiaDaAba(aba: AbaDoGuia) {
  const { sessao } = useSessao();
  return useUmaVez(PASSEIOS[aba].chave, !!sessao && !jaUsava(sessao.user.created_at));
}

export function GuiaDaAba({ aba, controle }: { aba: AbaDoGuia; controle: ReturnType<typeof useGuiaDaAba> }) {
  const passos = useMemo(() => comExemplos(aba), [aba]);
  return <Passeio aberto={controle.aberta} secao={PASSEIOS[aba].nome} passos={passos} aoFechar={controle.fechar} />;
}

/* a novidade "O Homya mudou de cara": uma vez, só para quem já usava; no Hoje, depois do guia (que ele não vê) */
export function OQueMudou() {
  const { sessao } = useSessao();
  const c = useUmaVez(O_QUE_MUDOU.chave, !!sessao && jaUsava(sessao.user.created_at));
  return <GuiaSeda aberta={c.aberta} secao="Novidade" paginas={O_QUE_MUDOU.paginas} fim="Entendi" aoFechar={c.fechar} />;
}
