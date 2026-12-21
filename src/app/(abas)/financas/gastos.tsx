/* Gastos do mês, página dedicada (Gus, 25/10; Mobills e YNAB): a capa com o que saiu e quanto ainda dá dos limites do Plano;
   Lista (o extrato por dia, buscar, mudar, Novo gasto), Categorias (cada uma abre a página dela, com o limite) e Evolução
   (★ Homya Plus: mês a mês, a comparação, onde mais subiu e a média por dia). Abre pela linha Gastos e pelo Extrato do mês. */
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Landmark, Plus, Receipt } from 'lucide-react-native';

import { AbasSeda, Botao, Grupo, Linha, LinhaItem, Troca, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { CampoBusca, CapaNumero, EvolucaoDosGastos, MesDaPagina, useDesdeDosGastos } from '@/components/dinheiro/Paginas';
import { Extrato, JanelaEntrada, JanelaGasto, JanelaGastos, type VistaExtrato } from '@/components/dinheiro/Janelas';
import { iconeDaLinha } from '@/components/dinheiro/iconesDosTipos';
import { JanelaBanco } from '@/components/dinheiro/Banco';
import { useJanelaPlanos, useTravas } from '@/components/eu/Plus';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { mesDinheiro, totalDoMes, type Extra, type Gasto, type Vista } from '@/dados/regras/dinheiro';
import { saiuDoMes } from '@/dados/regras/paginasDinheiro';
import { limiteDoTipo, limiteEstado, limiteTxt } from '@/dados/regras/plano';
import { centavos } from '@/dados/regras/partes';
import { brl, hojeStr, mesChave, nomeMes, semEmoji } from '@/lib/datas';

type Secao = 'lista' | 'categorias' | 'evolucao';
const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function PaginaGastos() {
  const q = useLocalSearchParams<{ mes?: string; vista?: Vista; v?: VistaExtrato }>();
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const router = useRouter();
  const hoje = hojeStr(),
    euU = eu ?? '';
  const desde = useDesdeDosGastos();
  /* conferir com o banco é do Plus, nesta porta também (DEC-M-216) */
  const { gratis } = useTravas();
  const planos = useJanelaPlanos();
  const [k0, setK] = useState(mesChave());
  useEffect(() => {
    if (q.mes && /^\d{4}-\d{2}-01$/.test(q.mes)) setK(q.mes);
  }, [q.mes]);
  const k = k0 < desde ? desde : k0;
  /* morando junto, sem vista pedida, a Casa (como Finanças, Análises e Plano) */
  const vista: Vista = dados.membros.length > 1 ? (q.vista ?? 'casa') : 'tudo';
  const [sec, setSec] = useState<Secao>('lista');
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState<Gasto | null>(null);
  const [novo, setNovo] = useState(false);
  const [entrada, setEntrada] = useState<{ x: Extra | null } | null>(null);
  const [banco, setBanco] = useState(false);

  const M = useMemo(() => mesDinheiro(d, k, euU, hoje, false, vista), [d, k, euU, hoje, vista]);
  const S = useMemo(() => saiuDoMes(d, k, euU, hoje, vista), [d, k, euU, hoje, vista]);
  const lims = S.categorias.map(c => limiteDoTipo(d, dados.planoDinheiro, c.c, k, euU, hoje, 'tudo'));
  const comLimite = lims.filter((x): x is NonNullable<typeof x> => !!x);
  const sobraLim = centavos(comLimite.reduce((s, x) => s + x.sobra, 0));
  const mes = nomeMes(k);
  /* a sobra é a mesma do cartão de Finanças (Gus 13/12/2026: "Vai sobrar" nos dois lugares); no mês que passou, "Sobrou" */
  const T = useMemo(() => totalDoMes(d, k, euU, hoje, vista), [d, k, euU, hoje, vista]);
  const sobraTexto = k < mesChave() ? `${T.sobra >= 0 ? 'sobrou' : 'faltou'} ${brl(Math.abs(T.sobra))}` : `${T.sobra >= 0 ? 'vai sobrar' : 'vai faltar'} ${brl(Math.abs(T.sobra))}`;

  const capa = {
    rotulo: `Saiu em ${mes}`,
    numero: brl(S.E.totalSaiu),
    frase: comLimite.length
      ? sobraLim >= 0
        ? `Ainda dá ${brl(sobraLim)} dos limites do Plano`
        : `Passou ${brl(-sobraLim)} dos limites do Plano`
      : S.E.totalEntrou
        ? `Entrou ${brl(S.E.totalEntrou)} · ${sobraTexto}`
        : n(S.E.saiu.length, 'saída', 'saídas'),
  };

  return (
    <Tela titulo="Gastos" voltar={['Finanças', '/financas']} aba="financas">
      {/* as abas sublinhadas logo abaixo do título (Homya Seda, DEC-M-022) */}
      <View className="mb-5">
        <AbasSeda<Secao>
          rotulo="O que ver"
          opcoes={[
            ['lista', 'Lista'],
            ['categorias', 'Categorias'],
            ['evolucao', 'Evolução'],
          ]}
          valor={sec}
          aoMudar={setSec}
        />
      </View>
      <MesDaPagina k={k} aoMudar={setK} desde={desde} />
      <CapaNumero {...capa} />
      {/* conferir com o banco (Gus 10/11): só no mês atual, logo abaixo da capa, onde a pessoa compara o que sobrou */}
      {k === mesChave() ? (
        <Grupo>
          <Linha
            titulo="Conferir com o banco"
            icone={Landmark}
            detalhe={`o Homya conta ${brl(centavos(S.E.totalEntrou - S.E.totalSaiu))} hoje`}
            aoTocar={() => (gratis ? planos.abrir('Conferir com o banco fica no Homya Plus.') : setBanco(true))}
          />
        </Grupo>
      ) : null}
      <Troca chave={sec}>
        {sec === 'lista' ? (
          <>
            <CampoBusca valor={busca} aoMudar={setBusca} dica="Buscar: padaria, Uber…" rotulo={`Buscar nos gastos de ${mes}`} />
            <Extrato
              key={`${k}${q.v ?? ''}`}
              mes={k}
              vista={vista}
              inicio={q.v === 'entrou' ? 'entrou' : 'saiu'}
              busca={busca}
              naPagina
              aoAbrir={setAberto}
              aoNovo={() => setNovo(true)}
              aoEntrada={x => setEntrada({ x })}
              nota={M.parteCasa ? 'Os seus gastos da casa já estão em Sua parte da casa. Veja todos em Tudo.' : undefined}
            />
          </>
        ) : sec === 'categorias' ? (
          S.categorias.length ? (
            <Grupo rotulo={`Por categoria · ${S.categorias.length}`} nota="O limite de cada uma se muda no Plano do mês.">
              {S.categorias.map((c, i) => {
                const L = lims[i];
                return (
                  <LinhaItem
                    key={c.c}
                    icone={iconeDaLinha(c.c)}
                    titulo={semEmoji(c.c)}
                    detalhe={[L ? limiteTxt(L, brl) : n(c.n, 'saída', 'saídas')]}
                    estado={L ? limiteEstado(L) : 'normal'}
                    direita={brl(c.v)}
                    seta
                    aoTocar={() => router.push({ pathname: '/financas/categoria/[k]', params: { k: c.c, mes: k, vista } })}
                    rotuloTocar={`Abrir ${semEmoji(c.c)}`}
                  />
                );
              })}
            </Grupo>
          ) : (
            <Vazio icone={Receipt} titulo={`Nada saiu em ${mes}`} texto="Anote o que sai no dia a dia: o Homya separa por categoria sozinho." botao={{ titulo: 'Novo gasto', aoTocar: () => setNovo(true) }} />
          )
        ) : (
          <EvolucaoDosGastos k={k} vista={vista} />
        )}
      </Troca>
      {sec === 'categorias' && S.categorias.length ? <Botao titulo="Novo gasto" icone={Plus} onPress={() => setNovo(true)} /> : null}

      <JanelaGasto g={aberto} aoFechar={() => setAberto(null)} />
      <JanelaGastos aberta={novo} mes={k} novo aoFechar={() => setNovo(false)} />
      <JanelaEntrada alvo={entrada} mes={k} vista={vista} aoFechar={() => setEntrada(null)} />
      <JanelaBanco aberta={banco} mes={k} vista={vista} aoFechar={() => setBanco(false)} />
    </Tela>
  );
}
