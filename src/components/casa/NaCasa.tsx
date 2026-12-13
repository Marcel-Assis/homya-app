/* O "Na casa": a linha de cada evento (quem, o quê, há quanto tempo e onde; a votação com o botão Votar) e a página com todos
   (curadoria de espaço, 01/11: na Casa ficam a votação e os 2 últimos, o resto em Casa › Na casa) */
import { useState } from 'react';
import { View } from 'react-native';
import { Vote } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { JanelaVoto } from '@/components/casa/Janelas';
import { Botao, CaixaDoIcone, Grupo, Icone, Texto, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { haQuanto, naCasa, type CtxCasa, type Evento, type Voto } from '@/dados/regras/casa';
import { placarNaTela } from '@/dados/regras/pontos';
import { brl } from '@/lib/datas';

export function useEventosDaCasa() {
  const { dados } = useDados();
  const { ctx } = useCasa();
  /* os pontos e a votação do desafio só com o placar na tela (DEC-M-035), como no sino (regras/pedidos.ts) */
  const jogo = placarNaTela(!(dados.perfil.ocultos || []).includes('game'));
  return ctx ? naCasa(ctx, { compras: dados.compras, pagamentos: dados.pagamentos, contas: dados.contas, recados: dados.recados }, jogo) : [];
}

export function PaginaNaCasa() {
  const { ctx } = useCasa();
  const eventos = useEventosDaCasa();
  const [voto, setVoto] = useState<Voto | null>(null);
  return (
    <Tela titulo="Na casa" voltar={['Casa', '/casa']} aba="casa">
      {ctx && eventos.length ? (
        <Grupo>
          {eventos.map(e => (
            <LinhaEvento key={e.id} e={e} ctx={ctx} aoVotar={setVoto} />
          ))}
        </Grupo>
      ) : (
        <Grupo>
          <Vazio icone={Vote} titulo="Nada novo na casa" texto="O que os outros fazem aparece aqui: tarefas feitas, itens na lista, contas pagas." />
        </Grupo>
      )}
      <JanelaVoto voto={voto} aoFechar={() => setVoto(null)} />
    </Tela>
  );
}

/* uma linha do "Na casa": quem, o quê, há quanto tempo e onde; a votação com o botão Votar */
export function LinhaEvento({ e, ctx, aoVotar }: { e: Evento; ctx: CtxCasa; aoVotar: (v: Voto) => void }) {
  const m = ctx.membros.find(x => x.user_id === e.quem);
  const onde = e.tipo === 'feita' ? 'Tarefas' : e.tipo === 'compras' ? 'Compras' : e.tipo === 'pagou' ? brl(e.valor) : e.tipo === 'recado' ? 'Mural' : null;
  return (
    <View className="min-h-[60px] flex-row items-center gap-3 px-4 py-2.5">
      {e.tipo === 'voto' ? (
        <CaixaDoIcone>
          <View className="h-8 w-8 items-center justify-center rounded-full bg-secondary">
            <Icone icone={Vote} tamanho={16} cor="destaque" />
          </View>
        </CaixaDoIcone>
      ) : (
        <CaixaDoIcone>
          <Avatar nome={m?.display_name ?? 'Alguém'} tamanho={32} foto={m?.photo} emoji={m?.avatar} />
        </CaixaDoIcone>
      )}
      <View className="flex-1">
        <Texto numberOfLines={2}>{e.texto}</Texto>
        <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
          {e.tipo === 'voto' ? (e.minhaVez ? 'Sua vez de votar' : 'Votação aberta') : [haQuanto(e.quando, ctx.agora), onde].filter(Boolean).join(' · ')}
        </Texto>
      </View>
      {e.tipo === 'voto' ? (
        <Botao titulo={e.minhaVez ? 'Votar' : 'Ver'} pequeno tipo={e.minhaVez ? 'principal' : 'contorno'} onPress={() => aoVotar(e.v)} />
      ) : e.tipo === 'feita' && e.pts ? (
        <Texto estilo="detalhe" tom="feito" className="font-semi">
          +{e.pts} pts
        </Texto>
      ) : null}
    </View>
  );
}
