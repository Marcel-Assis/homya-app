/* Os atalhos do alto da Casa (Compras, Tarefas, Faxina; Gus 01/11): cada pessoa escolhe quais aparecem, acrescenta outros (Anotações,
   Mural, Filmes, Quem mora…) e muda a ordem, na ficha "Editar" do fim da fileira. Só muda para a pessoa, em todos os aparelhos dela
   (a tela "casa" de set_tela; as regras em regras/atalhosDaCasa.ts). */
import { useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import {
  ChartColumn,
  Clapperboard,
  Gift,
  History,
  ListChecks,
  MessageSquare,
  NotebookPen,
  Receipt,
  Shield,
  ShoppingCart,
  Sparkles,
  Store,
  Target,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';

import { Atalhos, Grupo, Janela, LinhaChave, ListaOrdenar, useNovoLugar } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useDicas } from '@/dados/dicas';
import { useJogo, useMural } from '@/dados/pontos';
import { ATALHOS_DA_CASA, atalhoLigado, atalhosAVista, atalhosNaOrdem, atalhosQueExistem, chaveNaTela, comOrdemDosAtalhos, type ChaveDoAtalho } from '@/dados/regras/atalhosDaCasa';
import { proximaFaxina, type CtxCasa } from '@/dados/regras/casa';
import { valorDasNotas } from '@/dados/regras/notas';
import { useTela } from '@/dados/telas';
import { diaFalado } from '@/lib/datas';

const ICONES: Record<ChaveDoAtalho, LucideIcon> = {
  compras: ShoppingCart,
  tarefas: ListChecks,
  faxina: Sparkles,
  notas: NotebookPen,
  mural: MessageSquare,
  filmes: Clapperboard,
  pontos: Gift,
  liga: Shield,
  quemfez: ChartColumn,
  atividade: History,
  moradores: Users,
  mercado: Store,
  historico: Receipt,
  gastos: Wallet,
  metas: Target,
};
/* para onde cada um leva (a Faxina abre a janela dela, na própria Casa) */
const ROTAS: Partial<Record<ChaveDoAtalho, Href>> = {
  compras: '/compras',
  tarefas: { pathname: '/tarefas', params: { de: 'casa' } },
  notas: '/notas',
  mural: '/casa/mural',
  filmes: '/casa/filmes',
  pontos: '/casa/pontos',
  liga: '/casa/liga',
  quemfez: '/casa/quem-fez',
  atividade: '/casa/atividade',
  moradores: '/casa/moradores',
  mercado: '/compras/mercado-da-casa',
  historico: '/historico',
  gastos: '/dinheiro/gastos',
  metas: '/metas',
};
const NOMES = Object.fromEntries(ATALHOS_DA_CASA.map(([k, n]) => [k, n])) as Record<ChaveDoAtalho, string>;

export function AtalhosDaCasa({ ctx, aoFaxina }: { ctx: CtxCasa; aoFaxina: () => void }) {
  const { dados } = useDados();
  const { jogo, mural, liga } = useJogo();
  const M = useMural();
  const tela = useTela('casa');
  const router = useRouter();
  const novoCompras = useNovoLugar('dicacompras');
  const { marcar } = useDicas();
  const [editar, setEditar] = useState(false);

  const existem = atalhosQueExistem({ jogo, mural, liga });
  const aVista = atalhosAVista(tela.cfg, existem);
  const fax = proximaFaxina(ctx);
  const naLista = dados.compras.filter(i => !i.checked).length;
  const abertas = dados.tarefas.filter(t => t.status === 'open').length;
  /* o número ao lado do nome só onde ele diz algo: quanto falta comprar, quantas tarefas, quando é a faxina, quantas anotações, recado novo */
  const valores: Partial<Record<ChaveDoAtalho, string | undefined>> = {
    compras: naLista ? String(naLista) : undefined,
    tarefas: abertas ? String(abertas) : undefined,
    faxina: fax ? diaFalado(fax.due_date, ctx.hoje) : undefined,
    notas: valorDasNotas(dados.notas) || undefined,
    mural: M.novos ? String(M.novos) : undefined,
  };
  const abrir = (k: ChaveDoAtalho) => {
    if (k === 'faxina') return aoFaxina();
    if (k === 'compras' && novoCompras) marcar('dicacompras');
    router.navigate(ROTAS[k]!);
  };

  return (
    <>
      <Atalhos
        rotulo="Atalhos da casa"
        itens={aVista.map(k => ({ icone: ICONES[k], titulo: NOMES[k], valor: valores[k], aoTocar: () => abrir(k) }))}
        editar={{ rotulo: 'Editar atalhos da casa', aoTocar: () => setEditar(true) }}
      />
      <Janela aberta={editar} titulo="Atalhos da Casa" aoFechar={() => setEditar(false)}>
        <EscolherAtalhos />
      </Janela>
    </>
  );
}

/* a ordem (arrastando) e quais aparecem (uma chave por atalho): na ficha Editar da fileira e em "Editar atalhos e linhas", no fim da Casa */
export function EscolherAtalhos() {
  const { jogo, mural, liga } = useJogo();
  const tela = useTela('casa');
  const existem = atalhosQueExistem({ jogo, mural, liga });
  const aVista = atalhosAVista(tela.cfg, existem);
  return (
    <>
      {aVista.length > 1 ? (
        <Grupo rotulo="Ordem dos atalhos" nota="Arraste pela alça para mudar a ordem.">
          <ListaOrdenar
            itens={aVista.map(k => ({ id: k, titulo: NOMES[k] }))}
            aoMudar={ids => tela.gravar(comOrdemDosAtalhos(tela.cfg, [...(ids as ChaveDoAtalho[]), ...atalhosNaOrdem(tela.cfg, existem).filter(k => !ids.includes(k))]))}
          />
        </Grupo>
      ) : null}
      <Grupo rotulo="Atalhos" nota="Só muda para você, em todos os seus aparelhos.">
        {existem.map(k => (
          <LinhaChave
            key={k}
            icone={ICONES[k]}
            titulo={NOMES[k]}
            ligado={atalhoLigado(tela.cfg, k)}
            aoMudar={v => tela.trocar(chaveNaTela(k), v, ATALHOS_DA_CASA.find(a => a[0] === k)![2])}
          />
        ))}
      </Grupo>
    </>
  );
}
