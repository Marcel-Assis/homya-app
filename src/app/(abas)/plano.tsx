/* Plano do mês (Finanças › Plano, js/plano.js do PWA): a renda dividida em Essencial, Desejos e Guardar (50/30/20, ou a divisão
   da casa). Na capa, a renda e as três partes, cada uma com quanto vai de quanto cabe, e uma frase do que fazer. Logo abaixo, o
   que fazer agora ("Guardar R$ X por mês" vira um objetivo de juntar dinheiro, com a conta Guardar), os limites por tipo e os
   tipos de cada parte (tocar muda a parte do tipo; a conta com parte própria abre a conta). No fim, a configuração: a divisão,
   o limite por tipo e como funciona. Os números são os do homya.app (src/dados/regras/plano.ts). */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChartPie, ChevronLeft, ChevronRight, Gauge, Plus, ShoppingCart, Wallet } from 'lucide-react-native';

import { JanelaObjetivo } from '@/components/dinheiro/Guardar';
import { JanelaRenda } from '@/components/dinheiro/Janelas';
import { JanelaDivisao, JanelaLimite, JanelaParte, nomeNoPlano, PlanoDoBolso } from '@/components/dinheiro/Plano';
import { JanelaRendaDoBolso } from '@/components/dinheiro/Bolso';
import { useBolsos } from '@/dados/bolsos';
import { iconeDoTipo } from '@/components/dinheiro/tipos';
import { Abre, Barra, Botao, Capa, AbasSeda, Grupo, Icone, Linha, LinhaItem, SetaQueGira, Texto, Vazio, Troca, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { dadosDoBolso, type Vista } from '@/dados/regras/dinheiro';
import { configDoPlano, divisaoTxt, fraseDoPlano, limiteEstado, limiteTxt, planoDoMes, semPlano, type GrupoPlano } from '@/dados/regras/plano';
import { brl, hojeStr, mesChave, nomeMes, somarMeses } from '@/lib/datas';
import type { Cor } from '@/tema/tokens';

const Maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);
/* na mesma ordem e com o mesmo começo de Finanças e das Análises: morando junto, a Casa primeiro (10/12/2026) */
const VISTAS: [Vista, string][] = [
  ['casa', 'Casa'],
  ['eu', 'Pessoal'],
  ['tudo', 'Tudo'],
];
const COR: Record<string, Cor> = {
  n: 'grafico-1',
  w: 'grafico-2',
  s: 'grafico-3',
};

/* uma parte na capa: nome e %, quanto vai, a barra e de quanto cabe (a palavra diz o estado; a cor fica na barra) */
function ParteNaCapa({ x }: { x: GrupoPlano }) {
  const pc = x.alvo > 0 ? Math.min(1, x.v / x.alvo) : x.v > 0 ? 1 : 0,
    sobra = Math.round((x.alvo - x.v) * 100) / 100;
  const estado = x.g === 's' ? (sobra <= 0 ? 'em dia' : `falta ${brl(sobra)}`) : sobra >= 0 ? `ainda cabe ${brl(sobra)}` : `passou ${brl(-sobra)}`;
  return (
    <View className="mt-4">
      <View className="mb-1.5 flex-row items-baseline justify-between">
        <Texto className="font-semi text-capa-texto">
          {x.nome}{' '}
          <Texto estilo="detalhe" className="text-capa-texto opacity-70">
            {`${x.pct}%`}
          </Texto>
        </Texto>
        <Texto className="font-semi text-capa-texto">{brl(x.v)}</Texto>
      </View>
      <Barra pct={pc} cor={COR[x.g]} sobreCapa rotulo={`${x.nome}: ${brl(x.v)} de ${brl(x.alvo)}, ${estado}`} />
      <View className="mt-1.5 flex-row justify-between">
        <Texto estilo="detalhe" className="text-capa-texto opacity-70">{`de ${brl(x.alvo)}`}</Texto>
        <Texto estilo="detalhe" className={x.g !== 's' && sobra < 0 ? 'font-semi text-capa-texto' : 'text-capa-texto opacity-70'}>
          {estado}
        </Texto>
      </View>
    </View>
  );
}

export default function Plano() {
  const { dados, eu } = useDados();
  const d0 = useDadosDinheiro();
  const { usarComoVerba } = useDinheiro();
  const aviso = useAviso();
  const q = useLocalSearchParams<{ k?: string; vista?: Vista; bolso?: string }>();
  /* aberto num bolso criado (Finanças › Bolsos › Plano do bolso): o plano, a renda e os números são os do bolso (pockets, v174) */
  const B = useBolsos();
  const bolso = q.bolso && q.bolso !== 'casa' ? q.bolso : null;
  const cfgBolso = B.cfg(bolso);
  const planoAt = bolso ? (cfgBolso?.plan ?? null) : dados.planoDinheiro;
  const ctxBolso = useMemo(
    () => (bolso ? { plano: cfgBolso?.plan ?? null, gravar: (p: typeof planoAt) => B.configurar(bolso, { plan: p }) } : null),
    [bolso, cfgBolso, B],
  );
  const [rendaBolso, setRendaBolso] = useState(false);
  const hoje = hojeStr(),
    agora = mesChave(),
    euU = eu ?? '';
  const [k, setK] = useState(q.k && /^\d{4}-\d{2}-01$/.test(q.k) ? q.k : agora);
  const varios = dados.membros.length > 1;
  const [vistaSel, setVista] = useState<Vista>(q.vista ?? 'casa');
  const vista: Vista = varios && !bolso ? vistaSel : 'tudo';
  const d = useMemo(() => (bolso ? dadosDoBolso(d0, bolso, eu ?? '', undefined, cfgBolso) : d0), [d0, bolso, eu, cfgBolso]);
  const dep = dados.membros.find(m => m.user_id === eu)?.role === 'dependent',
    pode = !dep;
  const [divisao, setDivisao] = useState(false);
  const [parte, setParte] = useState<string | null>(null);
  const [limite, setLimite] = useState<{ tipo: string | null } | null>(null);
  const [renda, setRenda] = useState(false);
  const router = useRouter();
  const [objetivo, setObjetivo] = useState<{
    novo: true;
    titulo: string;
    porMes: number;
  } | null>(null);
  const [como, setComo] = useState(false);

  const X = useMemo(() => planoDoMes(d, planoAt, k, euU, hoje, vista), [d, planoAt, k, euU, hoje, vista]);
  const cfg = configDoPlano(planoAt),
    mes = nomeMes(k);
  const [n, , s] = X.gs;
  /* a casa escolheu ficar sem plano (Gus, 01/11): a página diz isso e oferece voltar; os limites por tipo continuam */
  const sem = semPlano(planoAt);
  const temLimite = X.lims.length > 0;
  const verbaMes = dados.mercado.periodo === 'month' ? dados.mercado.valor : null;
  const mostraVerba = !bolso && vista !== 'eu' && !X.passou && X.verba >= 50 && pode && Math.abs((verbaMes || 0) - X.verba) >= 10;
  const mostraGuardar = !bolso && !X.passou && X.falta >= 10 && !dep;
  const casaGuarda = vista !== 'eu' && varios;

  /* os limites por tipo: "ainda dá", como a verba do mercado (valem com ou sem plano) */
  const limitesGrupo = temLimite ? (
    <Grupo rotulo="Limites por tipo">
      {X.lims.map(x => (
        <LinhaItem
          key={x.c}
          icone={iconeDoTipo(x.c)}
          titulo={nomeNoPlano(x.c)}
          detalhe={[limiteTxt(x, brl)]}
          estado={limiteEstado(x)}
          direita={`de ${brl(x.L)}`}
          aoTocar={pode ? () => setLimite({ tipo: x.c }) : undefined}
          rotuloTocar={`Mudar o limite de ${nomeNoPlano(x.c)}`}
        />
      ))}
      {pode ? <Linha titulo="Novo limite" icone={Plus} aoTocar={() => setLimite({ tipo: null })} /> : null}
    </Grupo>
  ) : null;

  const linhaTipo = (x: GrupoPlano['its'][number]) => (
    <Linha
      key={`${x.c}${x.conta ?? ''}`}
      titulo={x.conta ? x.c : nomeNoPlano(x.c)}
      icone={iconeDoTipo(x.conta ? (x.tipo ?? 'Outros') : x.c)}
      valor={brl(x.v)}
      aoTocar={
        x.c === 'Sua parte da casa'
          ? () => setVista('tudo')
          : x.conta
            ? () =>
                router.push({
                  pathname: '/conta/[id]',
                  params: { id: x.conta! },
                })
            : pode
              ? () => setParte(x.c)
              : undefined
      }
      rotuloAcessivel={`${x.conta ? x.c : nomeNoPlano(x.c)}: ${brl(x.v)}${x.conta ? ', abrir a conta' : pode ? ', mudar a parte' : ''}`}
    />
  );

  const comoFunciona = (
    <View className="mb-6">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: como }}
        onPress={() => setComo(!como)}
        className="min-h-toque flex-row items-center justify-between rounded-[20px] bg-card px-4">
        <Texto>{`Como funciona o ${divisaoTxt(cfg.p)}`}</Texto>
        <SetaQueGira aberta={como} baixo />
      </Pressable>
      {como ? (
        <Abre>
          <Texto estilo="detalhe" tom="suave" className="mt-2 px-4">
            {`A renda do mês se divide em três partes: ${cfg.p[0]}% para o essencial (o que não dá para deixar de pagar), ${cfg.p[1]}% para desejos (o que dá para cortar) e ${cfg.p[2]}% para guardar. Cada tipo de conta entra numa parte; o mercado é essencial. Toque num tipo para mudar a parte dele. “Guardar R$ X por mês” cria um objetivo de juntar dinheiro e a conta Guardar, todo mês; “Usar como limite” põe em Compras quanto dá para gastar no mercado sem passar do essencial.`}
          </Texto>
        </Abre>
      ) : null}
    </View>
  );

  return (
    <PlanoDoBolso valor={ctxBolso}>
    <Tela
      titulo={bolso ? `Plano de ${bolso}` : 'Plano do mês'}
      voltar={bolso ? ['Bolsos', '/financas/bolsos'] : ['Finanças', '/financas']}
      aba="financas"
      direita={
        pode ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Editar o plano do mês" onPress={() => setDivisao(true)} className="min-h-toque justify-center px-2">
            <Texto estilo="botao" tom="destaque">
              Editar
            </Texto>
          </Pressable>
        ) : undefined
      }>
      {/* de quem: as abas sublinhadas logo abaixo do título (Homya Seda, DEC-M-022) */}
      {varios && !sem && !bolso ? (
        <View className="mb-4">
          <AbasSeda rotulo="O que mostrar" opcoes={VISTAS} valor={vista} aoMudar={setVista} />
        </View>
      ) : null}
      {/* o mês: anterior e próximo (sem plano, não há o que trocar) */}
      {sem ? null : (
        <View className="mb-3 flex-row items-center justify-between">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mês anterior"
            onPress={() => setK(somarMeses(k, -1))}
            className="min-h-toque min-w-toque items-center justify-center">
            <Icone icone={ChevronLeft} tamanho={22} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Voltar ao mês de hoje"
            disabled={k === agora}
            onPress={() => setK(agora)}
            className="min-h-toque justify-center px-3">
            <Texto className="font-semi">{`${Maiuscula(mes)} ${k.slice(0, 4)}`}</Texto>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Próximo mês"
            disabled={k >= somarMeses(agora, 12)}
            onPress={() => setK(somarMeses(k, 1))}
            className="min-h-toque min-w-toque items-center justify-center">
            <Icone icone={ChevronRight} tamanho={22} />
          </Pressable>
        </View>
      )}

      {/* trocar a vista ou o mês: o que vem abaixo entra num fade curto */}
      <Troca chave={`${k}-${vista}`}>
        {sem ? (
          <>
            <Vazio
              icone={ChartPie}
              titulo="Sem plano do mês"
              texto="Finanças mostra o que entra e o que sai, sem dividir a renda em partes."
              botao={
                dep
                  ? undefined
                  : {
                      titulo: 'Dividir a renda',
                      aoTocar: () => setDivisao(true),
                    }
              }
            />
            {limitesGrupo}
            {pode ? (
              <Grupo rotulo="Plano">
                <Linha titulo="Divisão" icone={ChartPie} valor="Nenhuma" aoTocar={() => setDivisao(true)} />
                {!temLimite ? <Linha titulo="Limite por tipo" icone={Gauge} valor="Nenhum" aoTocar={() => setLimite({ tipo: null })} /> : null}
              </Grupo>
            ) : null}
          </>
        ) : !X.renda ? (
          <>
            <Vazio
              icone={Wallet}
              titulo="Monte o plano do mês"
              texto={`Informe a renda: o Homya divide em ${cfg.p[0]}% para o essencial, ${cfg.p[1]}% para desejos e ${cfg.p[2]}% para guardar.`}
              botao={
                dep
                  ? undefined
                  : {
                      titulo: 'Informar a renda',
                      aoTocar: () => (bolso ? setRendaBolso(true) : setRenda(true)),
                    }
              }
            />
            {comoFunciona}
          </>
        ) : (
          <>
            {/* 1. A capa: a renda e as três partes, e uma frase do que fazer */}
            <Capa className="mb-4">
              <Texto estilo="rotulo" className="text-capa-texto opacity-75">
                {bolso ? `Renda de ${bolso} em ${mes}` : `${vista === 'eu' ? 'Sua renda' : 'Renda'} de ${mes}`}
              </Texto>
              <Texto estilo="numero" className="mt-1 text-capa-texto" accessibilityLiveRegion="polite">
                {brl(X.renda)}
              </Texto>
              {X.gs.map(x => (
                <ParteNaCapa key={x.g} x={x} />
              ))}
              <Texto estilo="detalhe" className="mt-4 text-capa-texto opacity-80">
                {fraseDoPlano(X, brl)}
              </Texto>
            </Capa>

            {/* 2. O que fazer agora: guardar o que falta, como um objetivo de juntar dinheiro com a conta Guardar */}
            {mostraGuardar ? (
              <View className="mb-6">
                <Botao
                  titulo={`Guardar ${brl(X.guardar)} por mês`}
                  tipo="contorno"
                  icone={Plus}
                  onPress={() =>
                    setObjetivo({
                      novo: true,
                      titulo: casaGuarda ? 'Reserva da casa' : 'Reserva',
                      porMes: X.guardar,
                    })
                  }
                />
              </View>
            ) : null}

            {limitesGrupo}

            {/* 4. Os tipos de cada parte */}
            {X.gs.map(x =>
              x.its.length ? (
                <Grupo key={x.g} rotulo={`${x.nome} · ${brl(x.v)}`}>
                  {x.its.map(linhaTipo)}
                  {/* para o essencial caber: quanto sobra para o mercado vira a verba do mês em Compras */}
                  {x.g === 'n' && mostraVerba ? (
                    <Linha
                      titulo={`Usar ${brl(X.verba)} como limite do mercado`}
                      icone={ShoppingCart}
                      detalhe="por mês, em Compras"
                      aoTocar={() =>
                        aviso(`Limite do mercado: ${brl(X.verba)} por mês`, {
                          desfazer: usarComoVerba(X.verba),
                        })
                      }
                    />
                  ) : null}
                </Grupo>
              ) : null,
            )}
            {!n.its.length && !s.its.length && !X.gs[1].its.length ? (
              <Vazio icone={ChartPie} titulo={`Nada em ${mes} ainda`} texto="As contas, os gastos e o mercado do mês entram aqui, cada um na sua parte." />
            ) : null}

            {/* 5. Configuração: a divisão e o limite por tipo */}
            <Grupo rotulo="Plano">
              <Linha titulo="Divisão" icone={ChartPie} valor={sem ? 'Nenhuma' : divisaoTxt(cfg.p)} aoTocar={() => setDivisao(true)} />
              {pode && !temLimite ? <Linha titulo="Limite por tipo" icone={Gauge} valor="Nenhum" aoTocar={() => setLimite({ tipo: null })} /> : null}
            </Grupo>
            {comoFunciona}
          </>
        )}
      </Troca>

      <JanelaDivisao aberta={divisao} renda={X.renda} soVer={!pode} aoFechar={() => setDivisao(false)} />
      <JanelaParte tipo={parte} aoFechar={() => setParte(null)} />
      <JanelaLimite alvo={limite} k={k} vista={vista} aoFechar={() => setLimite(null)} />
      <JanelaRenda aberta={renda} mes={k} aoFechar={() => setRenda(false)} />
      <JanelaRendaDoBolso bolso={bolso} aberta={rendaBolso} aoFechar={() => setRendaBolso(false)} />
      <JanelaObjetivo alvo={objetivo} vista={vista} aoFechar={() => setObjetivo(null)} />
    </Tela>
    </PlanoDoBolso>
  );
}
