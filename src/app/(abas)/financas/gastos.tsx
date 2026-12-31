/* Gastos do mês, página dedicada (Gus, 25/10; Mobills e YNAB): a capa com o que saiu no mês (quanto ainda dá para gastar mora só em Finanças, DEC-M-258);
   Lista (o extrato por dia, buscar, mudar, Novo gasto), e Categorias (cada uma abre a página dela, com o limite). A Evolução
   saiu (DEC-M-255): o mês a mês da casa mora nas Análises. Abre pela linha Gastos e pelo Extrato do mês. */
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Plus, Receipt } from 'lucide-react-native';

import { useCriarDireto } from '@/components/CriarJanela';
import { AbasSeda, Botao, Grupo, LinhaItem, Troca, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { CampoBusca, CapaNumero, MesDaPagina, useDesdeDosGastos } from '@/components/dinheiro/Paginas';
import { Extrato, JanelaEntrada, JanelaGasto, JanelaGastos, type VistaExtrato } from '@/components/dinheiro/Janelas';
import { iconeDaLinha } from '@/components/dinheiro/iconesDosTipos';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { mesDinheiro, type Extra, type Gasto, type Vista } from '@/dados/regras/dinheiro';
import { saiuDoMes } from '@/dados/regras/paginasDinheiro';
import { limiteDoTipo, limiteEstado, limiteTxt } from '@/dados/regras/plano';
import { brl, hojeStr, mesChave, nomeMes, semEmoji } from '@/lib/datas';

type Secao = 'lista' | 'categorias';
const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

export default function PaginaGastos() {
  const q = useLocalSearchParams<{ mes?: string; vista?: Vista; v?: VistaExtrato }>();
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const router = useRouter();
  const hoje = hojeStr(),
    euU = eu ?? '';
  const desde = useDesdeDosGastos();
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
  /* no mês de agora, a mesma tela do + (DEC-M-257); num mês que passou, a janela que anota naquele mês */
  const criarDireto = useCriarDireto();
  const novoGasto = () => (k === mesChave() ? criarDireto('gasto') : setNovo(true));
  const [entrada, setEntrada] = useState<{ x: Extra | null } | null>(null);

  const M = useMemo(() => mesDinheiro(d, k, euU, hoje, false, vista), [d, k, euU, hoje, vista]);
  const S = useMemo(() => saiuDoMes(d, k, euU, hoje, vista), [d, k, euU, hoje, vista]);
  const lims = S.categorias.map(c => limiteDoTipo(d, dados.planoDinheiro, c.c, k, euU, hoje, 'tudo'));
  const mes = nomeMes(k);

  const capa = {
    rotulo: `Saiu em ${mes}`,
    numero: brl(S.E.totalSaiu),
    frase: [n(S.E.saiu.length, 'saída', 'saídas'), S.E.totalEntrou ? `entrou ${brl(S.E.totalEntrou)}` : ''].filter(Boolean).join(' · '),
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
          ]}
          valor={sec}
          aoMudar={setSec}
        />
      </View>
      <MesDaPagina k={k} aoMudar={setK} desde={desde} />
      <CapaNumero {...capa} />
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
              aoNovo={novoGasto}
              aoEntrada={x => setEntrada({ x })}
              nota={M.parteCasa ? 'Os seus gastos da casa já estão em Sua parte da casa. Veja todos em Tudo.' : undefined}
            />
          </>
        ) : S.categorias.length ? (
            <Grupo rotulo={`Por categoria · ${S.categorias.length}`} nota="O limite de cada uma se muda em Finanças.">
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
            <Vazio icone={Receipt} titulo={`Nada saiu em ${mes}`} texto="Anote o que sai no dia a dia: o Homya separa por categoria sozinho." botao={{ titulo: 'Novo gasto', aoTocar: novoGasto }} />
          )}
      </Troca>
      {sec === 'categorias' && S.categorias.length ? <Botao titulo="Novo gasto" icone={Plus} onPress={novoGasto} /> : null}

      <JanelaGasto g={aberto} aoFechar={() => setAberto(null)} />
      <JanelaGastos aberta={novo} mes={k} novo aoFechar={() => setNovo(false)} />
      <JanelaEntrada alvo={entrada} mes={k} vista={vista} aoFechar={() => setEntrada(null)} />
    </Tela>
  );
}
