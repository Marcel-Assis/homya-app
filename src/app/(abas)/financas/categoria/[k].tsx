/* Uma categoria dos gastos, página dedicada (Gus, 25/10): a capa com o que saiu nela no mês e quanto ainda dá do limite do Plano;
   Lista (cada saída, o gasto abre para mudar, Novo gasto) e Evolução (★ Homya Plus, só desta categoria). Abre por Gastos › Categorias. */
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FileText, Fuel, Gauge, Plus, Receipt, ShoppingCart, Trash2 } from 'lucide-react-native';

import { AbasSeda, Botao, Grupo, Linha, LinhaItem, Troca, useAviso, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { CapaNumero, EvolucaoDosGastos, MesDaPagina, useDesdeDosGastos } from '@/components/dinheiro/Paginas';
import { useJanelaPlanos, useTravas } from '@/components/eu/Plus';
import { JanelaGasto, JanelaGastos } from '@/components/dinheiro/Janelas';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import type { Gasto, Vista } from '@/dados/regras/dinheiro';
import { linhasDaCategoria, saiuDoMes } from '@/dados/regras/paginasDinheiro';
import { limiteDoTipo, limiteTxt } from '@/dados/regras/plano';
import { brl, curto, hojeStr, mesChave, nomeMes, semEmoji, somarDias } from '@/lib/datas';
import { porItem } from '@/lib/porItem';

type Secao = 'lista' | 'evolucao';

function PaginaCategoria() {
  const q = useLocalSearchParams<{ k: string; mes?: string; vista?: Vista }>();
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const { excluirGasto } = useDinheiro();
  const aviso = useAviso();
  const router = useRouter();
  const hoje = hojeStr(),
    euU = eu ?? '';
  const cat = String(q.k ?? 'Outros');
  const desde = useDesdeDosGastos();
  /* os limites são do Plus (DEC-M-209) */
  const { gratis } = useTravas();
  const planos = useJanelaPlanos();
  const [k0, setK] = useState(mesChave());
  useEffect(() => {
    if (q.mes && /^\d{4}-\d{2}-01$/.test(q.mes)) setK(q.mes);
  }, [q.mes]);
  const k = k0 < desde ? desde : k0;
  const vista: Vista = dados.membros.length > 1 && q.vista ? q.vista : 'tudo';
  const [sec, setSec] = useState<Secao>('lista');
  const [aberto, setAberto] = useState<Gasto | null>(null);
  const [novo, setNovo] = useState(false);
  const dep = dados.membros.find(m => m.user_id === eu)?.role === 'dependent';

  const S = useMemo(() => saiuDoMes(d, k, euU, hoje, vista), [d, k, euU, hoje, vista]);
  const linhas = linhasDaCategoria(S.E, cat);
  const total = S.categorias.find(x => x.c === cat)?.v ?? 0;
  const L = limiteDoTipo(d, dados.planoDinheiro, cat, k, euU, hoje, 'tudo');
  const nome = semEmoji(cat),
    mes = nomeMes(k);
  const quem = (u: string) => dados.membros.find(m => m.user_id === u)?.display_name ?? '';
  const nomeDia = (dia: string) => (!dia ? 'No mês' : dia === hoje ? 'Hoje' : dia === somarDias(hoje, -1) ? 'Ontem' : curto(dia));

  return (
    <Tela titulo={nome} voltar={['Gastos', '/financas/gastos']} aba="financas">
      <MesDaPagina k={k} aoMudar={setK} desde={desde} />
      <CapaNumero
        rotulo={`${nome} em ${mes}`}
        numero={brl(total)}
        frase={L ? `${limiteTxt(L, brl).replace(/^./, s => s.toUpperCase())} do limite de ${brl(L.L)}` : `${linhas.length} ${linhas.length === 1 ? 'saída' : 'saídas'} · sem limite no Plano`}
      />
      <View className="mb-5">
        <AbasSeda<Secao>
          rotulo="O que ver"
          opcoes={[
            ['lista', 'Lista'],
            ['evolucao', 'Evolução'],
          ]}
          valor={sec}
          aoMudar={setSec}
        />
      </View>
      <Troca chave={sec}>
        {sec === 'lista' ? (
          <>
            {linhas.length ? (
              <Grupo rotulo={`Em ${mes} · ${linhas.length}`}>
                {linhas.map((x, i) => {
                  const g = x.g,
                    meu = !!g && g.user_id === eu;
                  return (
                    <LinhaItem
                      key={`${x.d}${x.t}${i}`}
                      icone={g ? Receipt : x.c === 'Mercado' ? ShoppingCart : x.sub === 'Conta paga' ? FileText : Fuel}
                      titulo={x.t}
                      detalhe={[nomeDia(x.d), g && !meu && dados.membros.length > 1 ? quem(g.user_id) : (x.sub ?? '')].filter(Boolean)}
                      direita={brl(x.v)}
                      aoTocar={g ? () => setAberto(g) : undefined}
                      rotuloTocar={`Abrir ${x.t}`}
                      acoes={g && meu && !dep ? [{ titulo: 'Excluir', icone: Trash2, perigo: true, aoTocar: () => aviso(`${g.title} excluído`, { desfazer: excluirGasto(g) }) }] : undefined}
                    />
                  );
                })}
              </Grupo>
            ) : (
              <Vazio icone={Receipt} titulo={`Nada em ${nome} em ${mes}`} texto="Quando sair algo desta categoria, aparece aqui, por dia." />
            )}
            {L || !dep ? (
              <Grupo>
                <Linha
                  titulo="Limite do mês"
                  icone={Gauge}
                  valor={L ? brl(L.L) : 'Sem limite'}
                  detalhe={L ? limiteTxt(L, brl) : 'avisa antes de passar'}
                  aoTocar={() => (gratis ? planos.abrir('O plano do mês e os limites ficam no Homya Plus.') : router.push({ pathname: '/plano', params: { k, vista } }))}
                />
              </Grupo>
            ) : null}
            {dep ? null : <Botao titulo="Novo gasto" icone={Plus} onPress={() => setNovo(true)} />}
          </>
        ) : (
          <EvolucaoDosGastos k={k} vista={vista} cat={cat} />
        )}
      </Troca>

      <JanelaGasto g={aberto} aoFechar={() => setAberto(null)} />
      <JanelaGastos aberta={novo} mes={k} novo aoFechar={() => setNovo(false)} />
    </Tela>
  );
}

export default porItem(PaginaCategoria, 'k');
