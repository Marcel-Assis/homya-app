/* O carro (ou a moto), aberto pela linha dele em Dinheiro › Dia a dia (a janela do carro em js/carro.js do PWA). No alto, a capa com
   a verba do combustível (quanto ainda dá no período) ou, sem verba, quanto saiu no mês; logo abaixo, Abastecer. Depois, o que
   precisa de ação: os gastos que se repetem (troca de óleo, revisão), pela data ou pelo km. Depois o acompanhamento: os
   abastecimentos, o km por litro, o preço do litro e o gasto por semana. No fim, os ajustes: verba, km de hoje e o carro.
   Sem carro: o vazio que ensina, com Cadastrar. */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Car, Fuel, Gauge, Plus, Settings, Wallet, Wrench, Zap } from 'lucide-react-native';

import { JanelaCarroFeito } from '@/components/dinheiro/Janelas';
import { JanelaAbastecer, JanelaCadastro, JanelaItem, JanelaKm, JanelaVerba } from '@/components/dinheiro/Carro';
import { CadastrarCarro } from '@/components/dinheiro/CadastrarCarro';
import { Barras, Bloco, Blocos, Botao, Capa, Grupo, Linha, LinhaItem, Texto, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { PreviaPlus } from '@/components/eu/Plus';
import { useDados } from '@/dados/dados';
import {
  ateQuando,
  carroDe,
  combustivel,
  detalheDoItem,
  etanol,
  gastoPorPeriodo,
  itensDo,
  kmAgora,
  kmPorLitro,
  kmTexto,
  litrosDe,
  logs,
  nomeCombustivel,
  palavraUnidade,
  porPeriodo,
  preco,
  proximaVez,
  qtd,
  soEletrico,
  unidade,
  valorDoItem,
  veiculo,
  verbaDoCarro,
  type Abastecimento,
  type ItemCarro,
} from '@/dados/regras/carro';
import { brl, diaFalado, hojeStr, somarDias } from '@/lib/datas';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
const PERIODO_DO: Record<string, string> = { week: 'da semana', fortnight: 'da quinzena', month: 'do mês' };

export default function CarroTela() {
  const { dados, eu } = useDados();
  const hoje = hojeStr();
  const c = carroDe(dados.carros);
  const dep = dados.membros.find(m => m.user_id === eu)?.role === 'dependent';
  const [cadastro, setCadastro] = useState(false);
  const [abast, setAbast] = useState<{ l: Abastecimento | null } | null>(null);
  const [verba, setVerba] = useState(false);
  const [km, setKm] = useState(false);
  const [item, setItem] = useState<{ it: ItemCarro | null } | null>(null);
  const [feita, setFeita] = useState<ItemCarro | null>(null);
  const [todos, setTodos] = useState(false);

  const ls = dados.abastecimentos,
    its = dados.itensCarro;
  const info = useMemo(() => {
    if (!c) return null;
    const l = logs(c, ls),
      f = combustivel(c, ls);
    const p30 = l.filter(x => x.on_day <= somarDias(hoje, -30) && (x.fuel ?? 'g') === f).pop();
    return {
      l,
      f,
      el: soEletrico(c, ls),
      B: verbaDoCarro(c, ls, hoje),
      E: etanol(c, ls),
      kpl: kmPorLitro(c, ls, f),
      p: preco(c, ls),
      p30: p30 ? Number(p30.price) : 0,
      K: kmAgora(c, ls, its, hoje),
      mes: (() => {
        const doMes = l.filter(x => x.on_day.slice(0, 7) === hoje.slice(0, 7));
        return { v: Math.round(doMes.reduce((s, x) => s + Number(x.amount), 0) * 100) / 100, n: doMes.length };
      })(),
      itens: itensDo(c, its).map(it => ({ it, n: proximaVez(it, c, ls, its, hoje) })),
      barras: gastoPorPeriodo(c, ls, hoje),
    };
  }, [c, ls, its, hoje]);

  if (!c || !info)
    return (
      <Tela titulo="Carro" voltar={['Dinheiro', '/dinheiro']} aba="dinheiro">
        <Vazio
          icone={Car}
          titulo="Nenhum carro ou moto"
          texto="Cadastre para anotar os abastecimentos, ver o km por litro e ser avisado da troca de óleo e da revisão."
          botao={dep ? undefined : { titulo: 'Cadastrar carro ou moto', aoTocar: () => setCadastro(true) }}
        />
        {cadastro ? <CadastrarCarro aberta aoFechar={() => setCadastro(false)} /> : null}
      </Tela>
    );

  const V = veiculo(c),
    { l, f, el, B, E, kpl, p, p30, K, mes, itens, barras } = info;
  const combu = el ? 'Recarga' : nomeCombustivel(f);
  const abW = (q: number) => (el ? n(q, 'recarga', 'recargas') : n(q, 'abastecimento', 'abastecimentos'));

  /* a capa: o número que decide (quanto ainda dá da verba) */
  const capa = !B
    ? { rotulo: `${combu} do mês`, numero: brl(mes.v), frase: `${abW(mes.n)} · sem verba` }
    : !B.verba
      ? { rotulo: `Verba ${PERIODO_DO[B.per]}`, numero: qtd(B.litros ?? 0, f), frase: `O valor em reais aparece no primeiro abastecimento, pelo preço do ${palavraUnidade(f)}.` }
      : B.litros && B.p && B.sobra >= 0
        ? /* a verba em litros: a capa fala em litros (a unidade que a pessoa escolheu) e os reais vêm embaixo */
          {
            rotulo: `${combu} ${PERIODO_DO[B.per]}`,
            numero: `Ainda dá ${qtd(B.sobra / B.p, f)}`,
            /* sem abastecimento no período, o "R$ 0,00 de R$ 247,60 em 0 abastecimentos" não dizia nada (Gus, 26/10) */
            frase: B.n
              ? `Cerca de ${brl(B.sobra)} com o ${palavraUnidade(f)} a ${brl(B.p)}\n${brl(B.gasto)} de ${brl(B.verba)} em ${abW(B.n)} · ${ateQuando(B.per, hoje)}`
              : `Cerca de ${brl(B.sobra)} com o ${palavraUnidade(f)} a ${brl(B.p)} · ${ateQuando(B.per, hoje)}`,
          }
        : {
          rotulo: `${combu} ${PERIODO_DO[B.per]}`,
          numero: B.sobra < 0 ? `${brl(-B.sobra)} acima` : `Ainda dá ${brl(B.sobra)}`,
          frase: `${B.n ? `${brl(B.gasto)} de ${brl(B.verba)} em ${abW(B.n)}` : `Verba de ${brl(B.verba)}`} · ${B.sobra >= 0 ? ateQuando(B.per, hoje) : 'volta no próximo período'}${B.p && B.sobra > 0 ? `\nCerca de ${qtd(B.sobra / B.p, f)} com o ${palavraUnidade(f)} a ${brl(B.p)}` : ''}`,
        };

  const recentes = l.slice().reverse(),
    mostra = todos ? recentes : recentes.slice(0, 5);
  const media = barras.length ? barras.reduce((s, x) => s + x.v, 0) / barras.filter(x => x.v > 0).length || 0 : 0;
  const porMes = c.budget_period === 'month';

  return (
    <Tela titulo={c.name || V.nome} voltar={['Dinheiro', '/dinheiro']} aba="dinheiro">
      {/* 1. O número que decide */}
      <Capa className="mb-4">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          {capa.rotulo}
        </Texto>
        <Texto estilo="tituloGrande" className="mt-2 text-capa-texto" accessibilityLiveRegion="polite" numberOfLines={1}>
          {capa.numero}
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
          {capa.frase}
        </Texto>
      </Capa>
      {dep ? null : <Botao titulo={el ? 'Recarregar' : 'Abastecer'} icone={el ? Zap : Fuel} className="mb-3" onPress={() => setAbast({ l: null })} />}
      {E ? (
        <Texto estilo="detalhe" tom="suave" className="mb-3 px-2">
          {E.proprio
            ? `${V.no}, o etanol compensa até ${brl(E.ate)} o litro (${E.ke!.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km/L com etanol, ${E.kg!.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} com gasolina).`
            : `O etanol compensa até ${brl(E.ate)} o litro (70% da gasolina).`}
        </Texto>
      ) : null}
      <View className="h-3" />

      {/* 2. O que precisa de ação: os gastos que se repetem */}
      <Grupo
        rotulo="Manutenção"
        nota={itens.length ? undefined : 'Troca de óleo, pneus, revisão: o Homya avisa quando vence, por data ou por km, e guarda quanto custou cada vez.'}>
        {itens
          .slice()
          .sort((a, b) => (a.n?.vence ?? '9').localeCompare(b.n?.vence ?? '9'))
          .map(({ it, n: nx }) => {
            const [t, estado] = detalheDoItem(it, nx),
              v = valorDoItem(it);
            return (
              <LinhaItem
                key={it.id}
                titulo={it.title}
                icone={Wrench}
                detalhe={[t]}
                estado={estado}
                direita={v ? `~${brl(v)}` : undefined}
                aoTocar={() => setItem({ it })}
                rotuloTocar={`Abrir ${it.title}`}
              />
            );
          })}
        {dep ? null : <Linha titulo={`Adicionar gasto ${V.d}`} icone={Plus} aoTocar={() => setItem({ it: null })} />}
      </Grupo>

      {/* 3. Acompanhamento */}
      {l.length ? (
        <Grupo rotulo={el ? 'Recargas' : 'Abastecimentos'}>
          {mostra.map(x => (
            <LinhaItem
              key={x.id}
              titulo={diaFalado(x.on_day, hoje).replace(/^./, s => s.toUpperCase())}
              icone={x.fuel === 'k' ? Zap : Fuel}
              detalhe={[
                `${qtd(litrosDe(x), x.fuel)}${x.fuel === 'e' || x.fuel === 'd' ? ` de ${nomeCombustivel(x.fuel).toLowerCase()}` : ''}`,
                x.full_tank ? (x.fuel === 'k' ? 'até 100%' : 'tanque cheio') : 'parcial',
              ]}
              direita={brl(Number(x.amount))}
              aoTocar={dep ? undefined : () => setAbast({ l: x })}
              rotuloTocar={`Abrir o abastecimento de ${diaFalado(x.on_day, hoje)}`}
            />
          ))}
          {recentes.length > 5 ? <Linha titulo={todos ? 'Ver menos' : `Ver todos (${recentes.length})`} aoTocar={() => setTodos(!todos)} /> : null}
        </Grupo>
      ) : null}

      {l.length ? (
        <>
          <Blocos>
            <Bloco
              className="w-[48.25%]"
              rotulo={`km/${unidade(f)}`}
              valor={kpl ? kpl.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '—'}
              detalhe={kpl ? 'média' : `com 2 tanques cheios e o km`}
            />
            <Bloco
              className="w-[48.25%]"
              rotulo={`o ${palavraUnidade(f)}`}
              valor={p ? brl(p) : '—'}
              detalhe={
                p30 && Math.abs(p - p30) >= 0.01
                  ? `${p > p30 ? 'subiu' : 'caiu'} ${(Math.abs(p / p30 - 1) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% em 30 dias`
                  : 'no último'
              }
            />
          </Blocos>
          {barras.filter(x => x.v > 0).length >= 1 && l.length >= 2 ? (
            <PreviaPlus titulo="O gasto mês a mês no Homya Plus" motivo="Os gráficos e as comparações são do Homya Plus.">
            <Grupo brilho rotulo={`Gasto com ${el ? 'recarga' : 'combustível'} por ${porMes ? 'mês' : 'semana'}`}>
              <View className="px-4 py-3">
                <Barras
                  itens={barras.map(x => ({ rotulo: x.rotulo, v: x.v, dica: `${porMes ? x.rotulo : x.rotulo === 'Esta' ? 'Esta semana' : `Semana de ${x.rotulo}`}: ${brl(x.v)}` }))}
                  media={media || undefined}
                  rotulo={`Gasto por ${porMes ? 'mês' : 'semana'}, com a média tracejada`}
                />
              </View>
            </Grupo>
            </PreviaPlus>
          ) : null}
        </>
      ) : null}

      {/* 4. Ajustes */}
      <Grupo rotulo="Ajustes" nota={K && K.porDia ? `O km de hoje é uma estimativa pela média de ${kmTexto(K.porDia)} km por dia.` : undefined}>
        {dep ? null : (
          <Linha
            titulo="Verba"
            icone={Wallet}
            valor={
              c.budget
                ? c.budget_unit === 'r'
                  ? `${brl(Number(c.budget)).replace(/,00$/, '')} ${porPeriodo(c.budget_period)}`
                  : `${qtd(Number(c.budget), f)} ${porPeriodo(c.budget_period)}`
                : 'sem verba'
            }
            aoTocar={() => setVerba(true)}
          />
        )}
        <Linha titulo="Km hoje" icone={Gauge} valor={K ? `${K.porDia ? 'cerca de ' : ''}${kmTexto(K.km)}` : 'não informado'} aoTocar={dep ? undefined : () => setKm(true)} />
        {dep ? null : (
          <Linha
            titulo={V.nome}
            icone={Settings}
            valor={`${c.name ?? ''}${dados.membros.length > 1 ? (c.private ? ' · só eu' : ' · a casa') : ''}`}
            aoTocar={() => setCadastro(true)}
          />
        )}
      </Grupo>

      <JanelaCadastro aberta={cadastro} carro={c} aoFechar={() => setCadastro(false)} />
      <JanelaAbastecer alvo={abast} carro={c} aoFechar={() => setAbast(null)} />
      <JanelaVerba aberta={verba} carro={c} aoFechar={() => setVerba(false)} />
      <JanelaKm aberta={km} carro={c} aoFechar={() => setKm(false)} />
      <JanelaItem alvo={item} carro={c} aoFechar={() => setItem(null)} aoFeita={it => setFeita(it)} />
      <JanelaCarroFeito item={feita} aoFechar={() => setFeita(null)} />
    </Tela>
  );
}
