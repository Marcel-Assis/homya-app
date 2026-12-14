/* O sino, à direita do topo de toda tela. Número só do que é para você responder (os pedidos de todas as áreas, em
   regras/pedidos.ts, e a tarefa que alguém passou para você até você abrir o sino); o que alguém da casa fez e você não viu
   acende só um ponto, como a versão nova ("Novo no Homya", depois de "Para você responder", leva às Novidades). Abre a janela Avisos, que o Hoje também abre (a linha "Para você responder"): por isso a janela, e as
   páginas que um pedido abre, moram no SinoProvider, uma só para todas as abas. */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, CircleCheck, History, Megaphone } from 'lucide-react-native';

import { AvisoLigarNotificacoes, usePedidoDeAvisos } from '@/components/hoje/LigarAvisos';
import { LinhaPedido } from '@/components/casa/Pedido';
import { CartaoVidro, Icone, JanelaSeda, LinhaSeda, SecaoSeda, Texto } from '@/components/ui';
import { daCasaHoje, useDados } from '@/dados/dados';
import { useEquipe } from '@/dados/equipe';
import { NOVIDADES } from '@/dados/regras/ajuda';
import { usePedidos } from '@/dados/pedidos';
import { numeroDoSino, type Pedido } from '@/dados/regras/pedidos';
import { ler, gravar } from '@/lib/guardado';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { CtxDoSino, useSino } from './SinoCtx';
import { tam } from '@/tema/escala';

const CHAVE = 'homya-sino-visto';

const Ctx = CtxDoSino;
export { useSino };

export function SinoProvider({ children }: { children: ReactNode }) {
  const { dados, eu } = useDados();
  const router = useRouter();
  const { cores } = useSeda();
  const [aberta, setAberta] = useState(false);
  const [visto, setVisto] = useState<string>('');
  useEffect(() => {
    ler<string>(CHAVE, '').then(setVisto);
  }, []);
  const pedidos = usePedidos(visto);
  const equipe = useEquipe();
  const casa = daCasaHoje(dados, eu);
  /* o ponto: alguém da casa fez algo que você não viu, ou a versão nova (some ao abrir as Novidades) */
  /* e as notificações desligadas ou bloqueadas (o aviso saiu do meio do Hoje em 10/12/2026 e mora aqui) */
  const ligar = usePedidoDeAvisos('hoje');
  const novo = casa.some(c => c.completed_at > visto) || equipe.novidade || !!ligar.pedido;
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
      /* a anotação, o filme e os pontos são páginas da Casa (Gus, 25/10) */
      if (p.k === 'nota' && p.ref) router.navigate({ pathname: '/nota/[id]', params: { id: p.ref } });
      else if (p.k === 'filme' && p.ref) router.navigate({ pathname: '/casa/filme/[id]', params: { id: p.ref } });
      else if (p.k === 'liga') router.navigate('/casa/liga');
      else if (p.k === 'sequencia' || p.k === 'dupla') router.navigate({ pathname: '/casa/pontos', params: { aba: 'semana' } });
      else if (p.k === 'carro') router.navigate('/carro');
      else if (p.k === 'voto') router.navigate('/casa');
      else if (p.k === 'semana') router.navigate({ pathname: '/resumo', params: { parte: 'pessoal' } });
      else router.navigate('/');
    },
    [router],
  );
  const n = numeroDoSino(pedidos);
  const valor = useMemo(() => ({ abrir, irPara, novo, n, pedidos, equipe }), [abrir, irPara, novo, n, pedidos, equipe]);
  return (
    <Ctx.Provider value={valor}>
      {children}
      {/* a janela Avisos na Homya Seda (Gus, 04/12/2026): o que espera você, as novidades e o que a casa fez hoje, com a hora à esquerda */}
      <JanelaSeda aberta={aberta} titulo="Avisos" aoFechar={() => setAberta(false)}>
        {ligar.pedido ? <AvisoLigarNotificacoes lugar="hoje" p={ligar} seda /> : null}
        <SecaoSeda titulo="Para você responder">
          {pedidos.length ? (
            <CartaoVidro solido>
              {pedidos.map(p => (
                <LinhaPedido key={p.id} p={p} />
              ))}
            </CartaoVidro>
          ) : (
            <View style={s.nada}>
              <CircleCheck color={cores.ok} size={tam(20)} strokeWidth={2} />
              <Text style={[s.nadaTexto, { color: cores['texto-suave'] }]}>Nada esperando a sua resposta.</Text>
            </View>
          )}
        </SecaoSeda>
        {equipe.novidade ? (
          <SecaoSeda titulo="Novo no Homya">
            <CartaoVidro>
              <LinhaSeda
                icone={Megaphone}
                titulo="Novidades"
                valor={`Versão ${NOVIDADES[0]?.v ?? ''}`}
                tomValor="texto-suave"
                aoTocar={() => {
                  setAberta(false);
                  router.push('/eu/novidades');
                }}
              />
            </CartaoVidro>
          </SecaoSeda>
        ) : null}
        {/* "Na casa hoje" saiu (pente fino de UX, Gus 13/12/2026): o que a casa fez aparece uma vez só, em Tudo o que aconteceu na casa;
            o Hoje já tem a linha "Desde ontem na casa" */}
        {/* o que a casa fez saiu da aba Casa e mora aqui (varredura de UX, Gus 11/12/2026): a lista inteira abre em Na casa */}
        <CartaoVidro>
          <LinhaSeda
            icone={History}
            titulo="Tudo o que aconteceu na casa"
            valor={casa.length ? `${casa.length} hoje` : undefined}
            tomValor="texto-suave"
            aoTocar={() => {
              setAberta(false);
              router.push('/casa/atividade');
            }}
          />
        </CartaoVidro>
      </JanelaSeda>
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

const s = StyleSheet.create({
  nada: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque },
  nadaTexto: { flex: 1, fontSize: tam(15), fontFamily: FONTE.regular },
  feito: { flexDirection: 'row', alignItems: 'stretch', gap: ESPACO_SEDA[3], paddingVertical: tam(10), minHeight: ESPACO_SEDA.toque },
  hora: { width: 48, textAlign: 'center', alignSelf: 'center', fontSize: tam(16), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  faixa: { width: tam(3), borderRadius: RAIO_SEDA.faixa },
  feitoTexto: { flex: 1, justifyContent: 'center' },
  feitoNome: { fontSize: tam(16), fontFamily: FONTE.media },
  quemLinha: { flexDirection: 'row', alignItems: 'center', gap: tam(6), marginTop: tam(2) },
  morador: { width: tam(16), height: tam(16), borderRadius: tam(8), alignItems: 'center', justifyContent: 'center' },
  moradorTexto: { fontSize: tam(8), fontFamily: FONTE.forte },
  quem: { fontSize: tam(13), fontFamily: FONTE.regular, flexShrink: 1 },
});
