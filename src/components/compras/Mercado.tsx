/* O mercado da casa (SHEETS.market, budget, tripbud e aisleord do PWA), numa janela com páginas:
   Dia do mercado (uma vez, toda semana ou todo mês; hora; o mercado de sempre), Verba (quanto e por qual período; "só nesta
   ida", que fica neste celular) e a Ordem das seções (a casa põe as seções na ordem do corredor de cada mercado). */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ArrowDown, ArrowUp, ListOrdered, Repeat, Wallet } from 'lucide-react-native';

import { Botao, Campo, Escolha, Fichas, Grupo, Icone, Janela, Linha, Segmentado, Texto, useAviso } from '@/components/ui';
import { lerHora } from '@/components/casa/Quando';
import { useDados } from '@/dados/dados';
import { mudarLimiteIda, useLimiteIda, useMercado } from '@/dados/mercado';
import {
  chaveDoMercado, chaveLoja, DIAS_CURTOS, lerValor, lojasDasCompras, moverSecao, nomeDaOrdem, nomeRepeteMercado, nomeVerba, ordemPropria, PERIODOS_VERBA, previsao, proximoMercado,
  SECOES, sequenciaDasSecoes, SUGESTOES_VERBA, quandoMercado, ultimosPrecos,
} from '@/dados/regras/compras';
import { brl, curto, deYmd, DIAS_SEMANA, hojeStr, somarDias } from '@/lib/datas';
import { CampoDinheiro, Erro, Rotulo, valorEscrito } from './pecas';

export type PagMercado = 'dia' | 'verba' | 'ida' | 'ordem';
const NOMES: Record<PagMercado, string> = { dia: 'Dia do mercado', verba: 'Verba do mercado', ida: 'Só nesta ida', ordem: 'Ordem das seções' };

/* abre numa página (a linha que a pessoa tocou); do Dia do mercado, a verba e a ordem abrem por cima e voltam para ele */
export function JanelaMercado({ inicio, aoFechar }: { inicio: PagMercado | null; aoFechar: () => void }) {
  const [pilha, setPilha] = useState<PagMercado[]>([]);
  const pg = pilha.at(-1) ?? inicio;
  const fechar = () => (setPilha([]), aoFechar());
  const voltar = () => (pilha.length ? setPilha(p => p.slice(0, -1)) : fechar());
  const abrir = (p: PagMercado) => setPilha(x => [...x, p]);
  return (
    <Janela aberta={!!inicio} titulo={pg ? NOMES[pg] : ''} aoFechar={fechar} aoVoltar={pilha.length ? voltar : undefined}>
      {pg === 'dia' ? <Dia abrir={abrir} pronto={fechar} /> : null}
      {pg === 'verba' ? <Verba abrir={abrir} pronto={voltar} /> : null}
      {pg === 'ida' ? <Ida pronto={voltar} /> : null}
      {pg === 'ordem' ? <Ordem pronto={voltar} /> : null}
    </Janela>
  );
}

const nomeDoDia = (d: string, hoje: string) => (d === hoje ? 'Hoje' : d === somarDias(hoje, 1) ? 'Amanhã' : `${DIAS_SEMANA[deYmd(d).getDay()].slice(0, 3)}, ${curto(d)}`);

function Dia({ abrir, pronto }: { abrir: (p: PagMercado) => void; pronto: () => void }) {
  const { dados } = useDados();
  const { mudarDia } = useMercado();
  const aviso = useAviso();
  const M = dados.mercado, hoje = hojeStr();
  const [rep, setRep] = useState<'' | 'weekly' | 'monthly'>(M.repete ?? '');
  const [repAberta, setRepAberta] = useState(false);
  const [dia, setDia] = useState(M.dia && M.dia >= hoje ? M.dia : '');
  const [sem, setSem] = useState<number | null>(M.repete === 'weekly' ? M.val : null);
  const [mes, setMes] = useState(M.repete === 'monthly' && M.val ? String(M.val) : '');
  const [hora, setHora] = useState(M.hora ? M.hora.slice(0, 5) : '');
  const [loja, setLoja] = useState(M.loja ?? '');
  const [erro, setErro] = useState<{ dia?: string; hora?: string }>({});
  const lojas = lojasDasCompras(dados.idas);
  const k = chaveDoMercado(loja || null, dados.idas);
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(hoje, i));
  const nMes = parseInt(mes, 10);
  const prox = rep === 'weekly' && sem != null ? proximoMercado('weekly', sem, hoje) : rep === 'monthly' && nMes >= 1 && nMes <= 31 ? proximoMercado('monthly', nMes, hoje) : null;

  const salvar = () => {
    const h = hora.trim() ? lerHora(hora) : null;
    if (hora.trim() && !h) return setErro({ hora: 'Escreva a hora assim: 18:30.' });
    if (rep === 'weekly' && sem == null) return setErro({ dia: 'Escolha o dia da semana.' });
    if (rep === 'monthly' && !(nMes >= 1 && nMes <= 31)) return setErro({ dia: 'Escreva o dia do mês, de 1 a 31.' });
    if (!rep && !dia) return setErro({ dia: 'Escolha o dia.' });
    const d = mudarDia({ dia: rep ? null : dia, hora: h, repete: rep || null, val: rep === 'weekly' ? sem : rep === 'monthly' ? nMes : null }, lojas.length > 1 ? loja : undefined);
    pronto();
    aviso(rep ? `Mercado ${nomeRepeteMercado(rep, rep === 'weekly' ? sem : nMes)}. Próxima: ${curto(d!)}` : 'Dia do mercado salvo');
  };

  return (
    <>
      <Texto tom="suave" className="mb-4 px-2">
        Quando vocês vão ao mercado? A lista fica à vista para todos da casa.
      </Texto>
      <Grupo className="mb-5">
        <Escolha
          titulo="Repete"
          icone={Repeat}
          opcoes={[
            ['', 'Só uma vez'],
            ['weekly', 'Toda semana'],
            ['monthly', 'Todo mês'],
          ]}
          valor={rep}
          aoEscolher={v => (setRep(v), setErro({}), setRepAberta(false))}
          aberta={repAberta}
          aoAbrir={() => setRepAberta(x => !x)}
        />
      </Grupo>
      {rep === 'weekly' ? (
        <>
          <Rotulo>Qual dia da semana</Rotulo>
          <Fichas rotulo="Dia da semana" opcoes={DIAS_CURTOS.map((n, i) => [i, n] as [number, string])} valor={sem} aoTocar={v => (setSem(v), setErro({}))} className="mb-4" />
        </>
      ) : rep === 'monthly' ? (
        <Campo rotulo="Qual dia do mês" value={mes} onChangeText={v => (setMes(v.replace(/\D/g, '')), setErro({}))} keyboardType="number-pad" maxLength={2} placeholder="5" />
      ) : (
        <>
          <Rotulo>Dia</Rotulo>
          <Fichas rotulo="Dia" opcoes={dias.map(d => [d, nomeDoDia(d, hoje)] as [string, string])} valor={dia || null} aoTocar={v => (setDia(v), setErro({}))} className="mb-4" />
        </>
      )}
      <Erro frase={erro.dia} />
      <Campo rotulo="Hora (opcional)" value={hora} onChangeText={v => (setHora(v), setErro({}))} placeholder="18:30" keyboardType="numbers-and-punctuation" maxLength={5} erro={erro.hora} />
      <Texto estilo="detalhe" tom="suave" className="-mt-1 mb-5 px-2">
        {rep
          ? `Fica guardado: depois de cada compra, o app já marca a próxima${prox ? `, a começar por ${quandoMercado(prox, null, hoje).toLowerCase()}` : ''}.`
          : 'A ida ao mercado aparece no Hoje desse dia. Finalizar a compra conclui a ida.'}
      </Texto>
      {lojas.length > 1 ? (
        <>
          <Rotulo>Mercado (opcional)</Rotulo>
          <Fichas rotulo="Mercado" opcoes={lojas.map(l => [l.nome, l.nome] as [string, string])} valor={lojas.find(l => l.k === chaveLoja(loja))?.nome ?? null} aoTocar={v => setLoja(chaveLoja(v) === chaveLoja(loja) ? '' : v)} className="mb-5" />
        </>
      ) : null}
      <Grupo nota="A mesma verba e a mesma ordem da tela de Compras.">
        <Linha icone={ListOrdered} titulo="Ordem das seções" valor={nomeDaOrdem(M.ordens, k)} aoTocar={() => abrir('ordem')} />
        <Linha icone={Wallet} titulo="Verba do mercado" valor={nomeVerba(M)} aoTocar={() => abrir('verba')} />
      </Grupo>
      <Botao titulo="Salvar" onPress={salvar} />
      {M.dia || M.repete ? (
        <Botao
          titulo="Remover dia do mercado"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            mudarDia({ dia: null, hora: null, repete: null, val: null });
            pronto();
            aviso('Dia do mercado removido');
          }}
        />
      ) : null}
    </>
  );
}

function Verba({ abrir, pronto }: { abrir: (p: PagMercado) => void; pronto: () => void }) {
  const { dados } = useDados();
  const { mudarVerba } = useMercado();
  const aviso = useAviso();
  const M = dados.mercado;
  const [per, setPer] = useState(M.periodo || 'trip');
  const [perAberta, setPerAberta] = useState(false);
  const [valor, setValor] = useState(valorEscrito(M.valor));
  const [erro, setErro] = useState<string | null>(null);
  const v = lerValor(valor);
  const est = useMemo(() => previsao(dados.compras.filter(i => !i.checked), ultimosPrecos(dados.itensIdas, dados.idas)), [dados.compras, dados.itensIdas, dados.idas]);
  const salvar = () => {
    if (v == null || Number.isNaN(v) || v <= 0) return setErro('Escreva um valor, como 400,00.');
    if (v < 5) return setErro('Abaixo de R$ 5: confira se faltou um zero.');
    const desfazer = mudarVerba(v, per);
    pronto();
    aviso(`Verba do mercado: ${nomeVerba({ valor: v, periodo: per })}`, { desfazer });
  };
  const frase: Record<string, string> = {
    trip: 'Quanto gastar em cada ida ao mercado? No carrinho, o total mostra quanto ainda sobra.',
    week: 'Quanto gastar por semana, de segunda a domingo? As compras da semana entram na conta.',
    fortnight: 'Quanto gastar por quinzena (do dia 1 ao 15 e do 16 ao fim do mês)? As compras da quinzena entram na conta.',
    month: 'Quanto gastar por mês? As compras do mês entram na conta.',
  };
  return (
    <>
      <Grupo className="mb-4">
        <Escolha
          titulo="Vale para"
          icone={Repeat}
          opcoes={PERIODOS_VERBA.map(([k, n]) => [k, n] as [string, string])}
          valor={per}
          aoEscolher={v => (setPer(v), setPerAberta(false))}
          aberta={perAberta}
          aoAbrir={() => setPerAberta(x => !x)}
        />
      </Grupo>
      <Texto tom="suave" className="mb-4 px-2">
        {frase[per]}
      </Texto>
      <Fichas rotulo="Valores comuns" opcoes={SUGESTOES_VERBA[per].map(x => [x, brl(x).replace(/,00$/, '')] as [number, string])} valor={v ?? null} aoTocar={x => (setValor(valorEscrito(x)), setErro(null))} className="mb-4" />
      <CampoDinheiro rotulo="Outro valor" valor={valor} aoMudar={x => (setValor(x), setErro(null))} erro={erro} aoEnviar={salvar} />
      {est.conhecidos && per === 'trip' ? (
        <Texto estilo="detalhe" tom="suave" className="-mt-1 mb-5 px-2">
          {`Pelos últimos preços, a lista de agora sai por uns ${brl(Math.round(est.total)).replace(/,00$/, '')}${est.conhecidos < est.de ? ` (${est.conhecidos} de ${est.de} itens com preço)` : ''}.`}
        </Texto>
      ) : null}
      <Botao titulo="Salvar verba" onPress={salvar} />
      {M.valor ? (
        <Botao
          titulo="Tirar verba"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            const desfazer = mudarVerba(null, 'trip');
            pronto();
            aviso('Verba removida', { desfazer });
          }}
        />
      ) : null}
      <Botao titulo="Só para uma ida, sem mudar esta verba" tipo="texto" icone={Wallet} className="mt-2" onPress={() => abrir('ida')} />
    </>
  );
}

function Ida({ pronto }: { pronto: () => void }) {
  const { dados } = useDados();
  const aviso = useAviso();
  const limite = useLimiteIda();
  const [valor, setValor] = useState(valorEscrito(limite));
  const [erro, setErro] = useState<string | null>(null);
  const v = lerValor(valor);
  const salvar = () => {
    if (!v || Number.isNaN(v) || v <= 0) return setErro('Escolha um valor, como 150,00.');
    const antes = limite;
    mudarLimiteIda(v);
    pronto();
    aviso(`Limite desta ida: ${brl(v)}`, { desfazer: () => mudarLimiteIda(antes) });
  };
  return (
    <>
      <Texto tom="suave" className="mb-4 px-2">
        {`Quanto pode gastar nesta ida?${dados.mercado.valor ? ` A verba da casa (${nomeVerba(dados.mercado)}) não muda.` : ''} Vale neste celular até finalizar a compra ou o dia acabar.`}
      </Texto>
      <Fichas rotulo="Valores comuns" opcoes={[50, 100, 150, 200, 300, 500].map(x => [x, brl(x).replace(/,00$/, '')] as [number, string])} valor={v ?? null} aoTocar={x => (setValor(valorEscrito(x)), setErro(null))} className="mb-4" />
      <CampoDinheiro rotulo="Outro valor" valor={valor} aoMudar={x => (setValor(x), setErro(null))} erro={erro} aoEnviar={salvar} />
      <Botao titulo="Salvar" onPress={salvar} />
      {limite ? (
        <Botao
          titulo="Tirar limite"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            mudarLimiteIda(null);
            pronto();
            aviso('Limite desta ida tirado', { desfazer: () => mudarLimiteIda(limite) });
          }}
        />
      ) : null}
    </>
  );
}

/* a ordem do corredor: subir e descer cada seção (vale para a casa toda) */
function Ordem({ pronto }: { pronto: () => void }) {
  const { dados } = useDados();
  const { mudarOrdem } = useMercado();
  const aviso = useAviso();
  const lojas = lojasDasCompras(dados.idas);
  const [k, setK] = useState(chaveDoMercado(dados.mercado.loja, dados.idas));
  const seq = sequenciaDasSecoes(dados.mercado.ordens, k);
  const propria = ordemPropria(dados.mercado.ordens, k);
  const nome = lojas.find(l => l.k === k)?.nome;
  const seta = (i: number, d: -1 | 1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${d < 0 ? 'Subir' : 'Descer'} ${SECOES[seq[i]].nome}`}
      disabled={d < 0 ? i === 0 : i === seq.length - 1}
      onPress={() => mudarOrdem(k, moverSecao(seq, i, d))}
      className={`h-11 w-11 items-center justify-center rounded-full active:bg-accent ${(d < 0 ? i === 0 : i === seq.length - 1) ? 'opacity-30' : ''}`}>
      <Icone icone={d < 0 ? ArrowUp : ArrowDown} tamanho={20} />
    </Pressable>
  );
  return (
    <>
      <Texto tom="suave" className="mb-4 px-2">
        Ponha as seções na ordem em que aparecem no mercado. A lista e o Modo mercado seguem essa ordem.
      </Texto>
      {lojas.length > 1 ? (
        <>
          <Rotulo>Mercado</Rotulo>
          <Fichas rotulo="Mercado" opcoes={[['', 'Qualquer mercado'] as [string, string], ...lojas.map(l => [l.k, l.nome] as [string, string])]} valor={k} aoTocar={setK} className="mb-5" />
        </>
      ) : null}
      <Grupo
        rotulo={nome ? `Seções no ${nome}` : 'Seções'}
        nota={k ? `Vale quando o ${nome} for o mercado do Dia do mercado.${propria ? '' : ordemPropria(dados.mercado.ordens, '') ? ' Por enquanto, segue a ordem de qualquer mercado.' : ''}` : 'Vale para a casa toda.'}>
        {seq.map((s, i) => (
          <View key={SECOES[s].id} className="min-h-toque flex-row items-center pl-4 pr-1">
            <Texto className="flex-1">{SECOES[s].nome}</Texto>
            {seta(i, -1)}
            {seta(i, 1)}
          </View>
        ))}
      </Grupo>
      {propria ? (
        <Botao
          titulo={k ? 'Usar a ordem de qualquer mercado' : 'Voltar à ordem do app'}
          tipo="texto"
          className="mb-2"
          onPress={() => aviso(k ? 'Este mercado segue a ordem de qualquer mercado' : 'Ordem do app de volta', { desfazer: mudarOrdem(k, null) })}
        />
      ) : null}
      <Botao titulo="Pronto" onPress={pronto} />
    </>
  );
}
