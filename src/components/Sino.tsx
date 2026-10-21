/* O sino, à direita do topo de toda tela. Número só do que é para você responder (as votações da casa em que é a sua vez);
   o que alguém da casa fez e você não viu acende só um ponto. Abre a janela Avisos, que o Hoje também abre
   (a linha "Para você responder"): por isso a janela mora no SinoProvider, uma só para todas as abas. */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Bell, CircleCheck } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { LinhaPedido } from '@/components/casa/Pedido';
import { Grupo, Icone, Janela, Texto } from '@/components/ui';
import { usePedidos } from '@/dados/casa';
import { daCasaHoje, useDados } from '@/dados/dados';
import { ler, gravar } from '@/lib/guardado';

const CHAVE = 'homya-sino-visto';

type CtxSino = { abrir: () => void; novo: boolean; n: number };
const Ctx = createContext<CtxSino>({ abrir: () => {}, novo: false, n: 0 });
export const useSino = () => useContext(Ctx);

export function SinoProvider({ children }: { children: ReactNode }) {
  const { dados, eu } = useDados();
  const pedidos = usePedidos();
  const [aberta, setAberta] = useState(false);
  const [visto, setVisto] = useState<string>('');
  useEffect(() => {
    ler<string>(CHAVE, '').then(setVisto);
  }, []);
  const casa = daCasaHoje(dados, eu);
  const novo = casa.some(c => c.completed_at > visto);
  const nome = (id: string) => dados.membros.find(m => m.user_id === id)?.display_name ?? 'Alguém';
  const abrir = useCallback(() => {
    setAberta(true);
    const agora = new Date().toISOString();
    setVisto(agora);
    gravar(CHAVE, agora);
  }, []);
  const valor = useMemo(() => ({ abrir, novo, n: pedidos.length }), [abrir, novo, pedidos.length]);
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
        {casa.length ? (
          <Grupo rotulo="Na casa hoje">
            {casa.slice(0, 20).map(c => {
              const h = new Date(c.completed_at);
              return (
                <View key={c.id} className="min-h-toque flex-row items-center gap-3 px-4 py-2">
                  <Avatar nome={nome(c.user_id)} tamanho={28} foto={dados.membros.find(m => m.user_id === c.user_id)?.photo} />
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
    </Ctx.Provider>
  );
}

export function Sino() {
  const { abrir, novo, n } = useSino();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={n ? `Avisos: ${n} para você responder` : novo ? 'Avisos: tem novidade da casa' : 'Avisos'}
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
