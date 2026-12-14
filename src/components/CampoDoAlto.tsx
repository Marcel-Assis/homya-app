/* O campo do alto que anota (DEC-M-189, regras em src/dados/regras/campoDoAlto.ts): a leitura e a gravação do que se escreve no campo
   da Mya das 5 abas. O simples entra na hora pelo mesmo anotar da Mya básica (dados.anotar; em Compras, o anotar da lista, que soma
   o uso do frequente e aceita a lista colada; no Pessoal, os registros de hábito e o "só eu"), com o limite do Grátis e o Desfazer
   no aviso. Pergunta ou pedido vai para a conversa com a Mya já escrito (no Grátis, ela mostra a prévia do Plus). */
import { useCallback, useMemo } from 'react';
import { useRouter } from 'expo-router';

import { useAviso } from '@/components/ui/Aviso';
import { useDados } from '@/dados/dados';
import { useCompras } from '@/dados/compras';
import { ctxDe } from '@/dados/habitos';
import { usePerfil } from '@/dados/perfil';
import { deUmaVez, foraDoLimite, semRepetir, type Contexto, type Parte } from '@/dados/regras/anotar';
import { lerHabito, type LeituraHabito } from '@/dados/regras/habitos/anotar';
import { avisoDoAnotado, EXEMPLO_DE_ANOTAR, lerNoCampo, type AbaDoCampo, type LeituraDoCampo } from '@/dados/regras/campoDoAlto';
import { textoDoForaDoLimite } from '@/dados/regras/myaBasica';
import { limite, usado } from '@/dados/regras/planos';
import { hojeStr } from '@/lib/datas';

export type Anotar = {
  exemplo: string | null;
  ler: (t: string) => LeituraDoCampo;
  enviar: (t: string) => void;
};

/* o que a aba passa ao campo: a aba e, no Pessoal, a gravação dos registros de hábito (useAnotarHabitos, que só o Pessoal monta) */
export type CampoQueAnota = { aba: AbaDoCampo; habitos?: (ls: LeituraHabito[]) => { desfazer: () => void; n: number } };

export function useCampoDoAlto(o: CampoQueAnota | undefined): Anotar | undefined {
  const aba = o?.aba;
  const anotarHabitos = o?.habitos;
  const { dados, eu, anotar } = useDados();
  const { anotarItem, anotarColada } = useCompras();
  const { ligados, plano } = usePerfil();
  const aviso = useAviso();
  const router = useRouter();
  const pessoal = aba === 'pessoal';
  /* os hábitos só no Pessoal (quem passa a gravação deles): nas outras abas não se monta o contexto deles */
  const comHabitos = !!anotarHabitos;
  const ctxHab = useMemo(() => (comHabitos && eu ? ctxDe(dados, eu) : null), [comHabitos, dados, eu]);

  const ctx = useMemo<Contexto>(
    () => ({
      lista: dados.compras.filter(c => !c.checked).map(c => c.title),
      frequentes: dados.frequentes.map(f => f.title),
      contas: dados.contas.map(c => c.title),
      habito: ctxHab ? (b, aj) => lerHabito(b, ctxHab, aj) : undefined,
    }),
    [dados.compras, dados.frequentes, dados.contas, ctxHab],
  );

  const ler = useCallback((t: string) => lerNoCampo(t, aba ?? 'hoje', ctx), [aba, ctx]);

  const enviar = useCallback(
    (t: string) => {
      if (!aba || !eu) return;
      const r = lerNoCampo(t, aba, ctx);
      if (r.tipo === 'vazio') return;
      if (r.tipo === 'mya') {
        router.push({ pathname: '/pedir', params: { pedido: t.trim(), vez: String(Date.now()), ...(pessoal ? { de: 'eu' } : {}) } });
        return;
      }
      if (r.falta) return;
      /* a lista colada (a do WhatsApp) em Compras: um item por linha, como no campo Anotar item */
      /* só quando tudo é compra: com um compromisso ou uma conta no meio, cada parte vai para o seu lugar (revisão do Codex no #504) */
      if (aba === 'compras' && r.partes.every(p => p.tipo === 'compra')) {
        const col = anotarColada(t);
        if (col) return aviso(col.titulos.length ? `${col.titulos.length} itens na lista` : 'Esses itens já estão na lista', { desfazer: col.desfazer });
      }
      const folga = (k: string) => limite(k, ligados, plano) - usado(k, eu, dados, hojeStr());
      const fora = foraDoLimite(r.partes, folga);
      const uma = deUmaVez(r.partes, folga);
      const entram = r.partes.map((p, i) => (uma.has(i) ? semRepetir(p) : p)).filter((_, i) => !fora.has(i));
      const voltas: (() => void)[] = [];
      const feitas: Parte[] = [];
      const resto: Parte[] = [];
      for (const p of entram) {
        if (p.tipo === 'compra' && aba === 'compras') {
          // o anotar da lista: o nome do frequente e o uso contado ("costuma acabar")
          const x = anotarItem(p.titulo, p.qtd || null);
          if (x.desfazer) (voltas.push(x.desfazer), feitas.push(p));
        } else if (p.tipo === 'habito' && anotarHabitos) {
          const h = anotarHabitos([p.h]);
          if (h.desfazer) (voltas.push(h.desfazer), feitas.push(p));
        } else resto.push(p);
      }
      if (resto.length) {
        const g = anotar(resto, { privado: pessoal });
        if (g.n) (voltas.push(g.desfazer), feitas.push(...resto.filter(p => !('ja' in p) || !p.ja)));
      }
      const msg = [avisoDoAnotado(feitas), fora.size ? textoDoForaDoLimite(fora.size) : ''].filter(Boolean).join(' · ');
      aviso(msg, voltas.length ? { desfazer: () => voltas.forEach(v => v()) } : undefined);
    },
    [aba, eu, ctx, router, pessoal, anotarColada, aviso, ligados, plano, dados, anotarItem, anotarHabitos, anotar],
  );

  return useMemo(() => (aba ? { exemplo: EXEMPLO_DE_ANOTAR[aba], ler, enviar } : undefined), [aba, ler, enviar]);
}
