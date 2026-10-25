/* O sino, à direita do topo de toda tela. Número só do que é para você responder (os pedidos de todas as áreas, em
   regras/pedidos.ts, e a tarefa que alguém passou para você até você abrir o sino); o que alguém da casa fez e você não viu
   acende só um ponto, como a versão nova ("Novo no Homya", depois de "Para você responder", leva às Novidades). Abre a janela Avisos, que o Hoje também abre (a linha "Para você responder"): por isso a janela, e as
   páginas que um pedido abre, moram no SinoProvider, uma só para todas as abas. */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, CircleCheck, Megaphone } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { JanelaFilmes } from '@/components/casa/Filmes';
import { JanelaNotas } from '@/components/casa/Notas';
import { LinhaPedido } from '@/components/casa/Pedido';
import { JanelaPontos } from '@/components/casa/Pontos';
import { JanelaNovidades } from '@/components/eu/Ajuda';
import { JanelaPerfil } from '@/components/eu/Perfil';
import { Grupo, Icone, Janela, Linha, Texto } from '@/components/ui';
import { daCasaHoje, useDados } from '@/dados/dados';
import { useEquipe } from '@/dados/equipe';
import { NOVIDADES } from '@/dados/regras/ajuda';
import { usePedidos } from '@/dados/pedidos';
import { numeroDoSino, type Pedido } from '@/dados/regras/pedidos';
import { ler, gravar } from '@/lib/guardado';
import { CtxDoSino, useSino } from './SinoCtx';

const CHAVE = 'homya-sino-visto';

type Pagina = 'notas' | 'filmes' | 'pontos' | 'perfil' | 'novidades' | null;
const Ctx = CtxDoSino;
export { useSino };

export function SinoProvider({ children }: { children: ReactNode }) {
  const { dados, eu } = useDados();
  const router = useRouter();
  const [aberta, setAberta] = useState(false);
  const [pagina, setPagina] = useState<Pagina>(null);
  const [visto, setVisto] = useState<string>('');
  useEffect(() => {
    ler<string>(CHAVE, '').then(setVisto);
  }, []);
  const pedidos = usePedidos(visto);
  const equipe = useEquipe();
  const casa = daCasaHoje(dados, eu);
  /* o ponto: alguém da casa fez algo que você não viu, ou a versão nova (some ao abrir as Novidades) */
  const novo = casa.some(c => c.completed_at > visto) || equipe.novidade;
  const nome = (id: string) => dados.membros.find(m => m.user_id === id)?.display_name ?? 'Alguém';
  const abrir = useCallback(() => {
    setAberta(true);
    const agora = new Date().toISOString();
    setVisto(agora);
    gravar(CHAVE, agora);
  }, []);
  /* o lugar do pedido: fecha o sino e abre a página (uma janela de cada vez, como no iPhone) ou a aba */
  const irPara = useCallback(
    (p: Pedido) => {
      setAberta(false);
      const pg: Pagina = p.k === 'nota' ? 'notas' : p.k === 'filme' ? 'filmes' : p.k === 'sequencia' || p.k === 'dupla' || p.k === 'liga' ? 'pontos' : p.k === 'surpresa' ? 'perfil' : null;
      if (pg) setTimeout(() => setPagina(pg), 350);
      else if (p.k === 'carro') router.navigate('/carro');
      else if (p.k === 'voto') router.navigate('/casa');
      else router.navigate('/');
    },
    [router],
  );
  const n = numeroDoSino(pedidos);
  const valor = useMemo(() => ({ abrir, irPara, novo, n, pedidos, equipe }), [abrir, irPara, novo, n, pedidos, equipe]);
  const fechar = () => setPagina(null);
  return (
    <Ctx.Provider value={valor}>
      {children}
      <Janela aberta={aberta} titulo="Avisos" aoFechar={() => setAberta(false)}>
        <Grupo rotulo="Para você responder">
          {pedidos.length ? (
            pedidos.map(p => <LinhaPedido key={p.id} p={p} />)
          ) : (
            <View className="min-h-toque flex-row items-center gap-3 px-4 py-3">
              <Icone icone={CircleCheck} tamanho={20} cor="muted-foreground" />
              <Texto tom="suave" className="flex-1">
                Nada esperando a sua resposta.
              </Texto>
            </View>
          )}
        </Grupo>
        {equipe.novidade ? (
          <Grupo rotulo="Novo no Homya">
            <Linha
              icone={Megaphone}
              titulo="Novidades"
              valor={`Versão ${NOVIDADES[0]?.v ?? ''}`}
              aoTocar={() => {
                setAberta(false);
                equipe.verNovidades();
                setTimeout(() => setPagina('novidades'), 350);
              }}
            />
          </Grupo>
        ) : null}
        {casa.length ? (
          <Grupo rotulo="Na casa hoje">
            {casa.slice(0, 20).map(c => {
              const h = new Date(c.completed_at);
              return (
                <View key={c.id} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
                  <Avatar nome={nome(c.user_id)} tamanho={28} foto={dados.membros.find(m => m.user_id === c.user_id)?.photo} emoji={dados.membros.find(m => m.user_id === c.user_id)?.avatar} />
                  <View className="flex-1">
                    <Texto numberOfLines={1}>{c.title}</Texto>
                    <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                      {nome(c.user_id)} fez às {h.getHours()}h{String(h.getMinutes()).padStart(2, '0')}
                    </Texto>
                  </View>
                </View>
              );
            })}
          </Grupo>
        ) : null}
      </Janela>
      <JanelaNotas aberta={pagina === 'notas'} inicio="mine" aoFechar={fechar} />
      <JanelaFilmes aberta={pagina === 'filmes'} aoFechar={fechar} />
      <JanelaPontos aberta={pagina === 'pontos'} aoFechar={fechar} />
      <JanelaPerfil aberta={pagina === 'perfil'} inicial="bordas" aoFechar={fechar} />
      <JanelaNovidades aberta={pagina === 'novidades'} avisos={equipe.avisos} aoFechar={fechar} />
    </Ctx.Provider>
  );
}

export function Sino() {
  const { abrir, novo, n } = useSino();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={n ? `Avisos: ${n} para você responder` : novo ? 'Avisos: tem novidade' : 'Avisos'}
      onPress={abrir}
      className="min-h-toque min-w-toque items-end justify-center">
      <View>
        <Icone icone={Bell} tamanho={22} />
        {n ? (
          <View className="absolute -right-2 -top-1.5 h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-background bg-primary px-1">
            <Texto className="text-micro font-semi text-primary-foreground">{n > 9 ? '9+' : n}</Texto>
          </View>
        ) : novo ? (
          <View className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-destaque" />
        ) : null}
      </View>
    </Pressable>
  );
}
