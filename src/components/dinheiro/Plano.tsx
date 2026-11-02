/* As janelas do Plano do mês (js/plano.js do PWA): a divisão da renda (50/30/20, 60/30/10, 70/20/10 ou outra), a parte de um tipo
   (Essencial, Desejos ou Guardar: tocar escolhe e fecha, com Desfazer) e o limite por tipo ("até quanto por mês", como a verba do
   mercado). Tudo vale para a casa toda e todos os meses; quem muda é um responsável pela casa. Aberto num bolso criado (Empresa…),
   o plano é o do bolso (pockets.plan, v174), pelo PlanoDoBolso: as mesmas janelas leem e gravam o plano que está à vista. */
import { createContext, useContext, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { Botao, Campo, Fichas, Grupo, Janela, Linha, LinhaChave, Segmentado, Texto, useAviso } from '@/components/ui';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useDados } from '@/dados/dados';
import { lerValor } from '@/dados/regras/compras';
import { centavos, GASTO_TIPOS, mesDinheiro, type Vista } from '@/dados/regras/dinheiro';
import {
  comDivisao,
  comLimite,
  comParte,
  comSemPlano,
  configDoPlano,
  DIVISOES,
  divisaoOk,
  divisaoTxt,
  limitesDoPlano,
  PARTES,
  parteDoTipo,
  semPlano,
  TIPOS_CONTA,
  type Parte,
  type PlanoDinheiro,
} from '@/dados/regras/plano';
import { brl, hojeStr, nomeMes } from '@/lib/datas';
import { nomeDoTipo } from './tipos';

/* o plano à vista: o da casa (households.money_plan) ou, dentro do PlanoDoBolso, o do bolso */
type PlanoAtivo = { plano: PlanoDinheiro | null; gravar: (p: PlanoDinheiro | null) => () => void };
const PlanoCtx = createContext<PlanoAtivo | null>(null);
export function usePlanoAtivo(): PlanoAtivo {
  const c = useContext(PlanoCtx);
  const { dados } = useDados();
  const { gravarPlano } = useDinheiro();
  return c ?? { plano: dados.planoDinheiro, gravar: gravarPlano };
}
export function PlanoDoBolso({ valor, children }: { valor: PlanoAtivo | null; children: ReactNode }) {
  return valor ? <PlanoCtx.Provider value={valor}>{children}</PlanoCtx.Provider> : <>{children}</>;
}

const escrito = (v: number | null | undefined) => (v == null ? '' : v.toFixed(2).replace('.', ','));
function Rotulo({ children }: { children: string }) {
  return (
    <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
      {children}
    </Texto>
  );
}
function Nota({ children }: { children: string }) {
  return (
    <Texto estilo="detalhe" tom="suave" className="mb-5 mt-2 px-2">
      {children}
    </Texto>
  );
}
const nomeDaParte = (g: Parte) => PARTES.find(x => x[0] === g)![1];
export const nomeNoPlano = (c: string) => (c === 'Carro' ? 'Carro' : nomeDoTipo(c));

/* ---------- o plano: dividir a renda (ou não) e em quanto ---------- */
export function JanelaDivisao({ aberta, renda, soVer, aoFechar }: { aberta: boolean; renda: number; soVer: boolean; aoFechar: () => void }) {
  return (
    <Janela aberta={aberta} titulo="Plano do mês" aoFechar={aoFechar}>
      {aberta ? <Divisao renda={renda} soVer={soVer} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function Divisao({ renda, soVer, aoFechar }: { renda: number; soVer: boolean; aoFechar: () => void }) {
  const { dados } = useDados();
  const { plano: planoAtivo, gravar: gravarPlano } = usePlanoAtivo();
  const aviso = useAviso();
  const p0 = configDoPlano(planoAtivo).p,
    i0 = DIVISOES.findIndex(r => r.join() === p0.join());
  /* Dividir a renda desligado = sem plano (Gus, 01/11): a casa que não quer partes não precisa de nenhuma */
  const [dividir, setDividir] = useState(!semPlano(planoAtivo));
  const [r, setR] = useState(i0 < 0 ? 'x' : String(i0));
  const [campos, setCampos] = useState(p0.map(String));
  const [erro, setErro] = useState<string>();
  const p = r === 'x' ? campos.map(v => parseInt(v, 10) || 0) : DIVISOES[+r],
    soma = p[0] + p[1] + p[2];
  const opcoes: [string, string][] = [...DIVISOES.map((x, i) => [String(i), divisaoTxt(x)] as [string, string]), ['x', 'Outra']];

  const salvar = () => {
    if (!dividir) {
      aoFechar();
      if (semPlano(planoAtivo)) return;
      return aviso('Sem plano do mês', {
        desfazer: gravarPlano(comSemPlano(planoAtivo)),
      });
    }
    const novo = r === 'x' ? campos.map(v => parseInt(v.trim(), 10)) : DIVISOES[+r];
    if (!divisaoOk(novo)) return setErro('As três partes têm que somar 100%.');
    aoFechar();
    aviso(`Plano do mês: ${divisaoTxt(novo)}`, {
      desfazer: gravarPlano(comDivisao(planoAtivo, novo)),
    });
  };
  if (soVer && !dividir)
    return (
      <View>
        <Nota>A casa está sem plano do mês: o Dinheiro mostra o que entra e o que sai, sem dividir a renda. Quem muda é um responsável pela casa.</Nota>
      </View>
    );
  return (
    <View>
      {soVer ? null : (
        <>
          <Grupo>
            <LinhaChave titulo="Dividir a renda" ligado={dividir} aoMudar={v => (setDividir(v), setErro(undefined))} />
          </Grupo>
          <Nota>
            {dividir
              ? 'A renda do mês se divide em essencial, desejos e guardar, e o Homya mostra quanto ainda cabe em cada parte.'
              : 'Sem plano: o Dinheiro mostra o que entra e o que sai, sem dividir a renda. Os limites por tipo continuam valendo.'}
          </Nota>
        </>
      )}
      {!dividir ? <Botao titulo="Salvar" onPress={salvar} /> : null}
      {!dividir ? null : soVer ? null : (
        <View className="mb-5">
          <Segmentado rotulo="Divisão" opcoes={opcoes} valor={r} aoMudar={v => (setR(v), setErro(undefined))} />
        </View>
      )}
      {dividir && r === 'x' && !soVer ? (
        <>
          <View className="flex-row gap-3">
            {PARTES.map(([g, nome], i) => (
              <View key={g} className="flex-1">
                <Campo
                  rotulo={`${nome} (%)`}
                  value={campos[i]}
                  onChangeText={v => (setCampos(c => c.map((x, j) => (j === i ? v.replace(/\D/g, '').slice(0, 3) : x))), setErro(undefined))}
                  keyboardType="number-pad"
                  maxLength={3}
                  accessibilityLabel={`${nome} em %`}
                  erro={i === 2 ? erro : undefined}
                />
              </View>
            ))}
          </View>
          {!erro ? <Nota>{soma === 100 ? 'Soma 100%.' : `Soma ${soma}%: tem que dar 100%.`}</Nota> : null}
        </>
      ) : null}
      {dividir ? (
        <>
          <Grupo>
            {PARTES.map(([g, nome, ex], i) => (
              <Linha key={g} titulo={`${nome} · ${p[i]}%`} detalhe={ex} valor={renda ? brl(centavos((renda * p[i]) / 100)) : undefined} />
            ))}
          </Grupo>
          <Nota>
            {soVer
              ? 'Quem muda a divisão é um responsável pela casa.'
              : '50/30/20 é o ponto de partida mais comum. Com o aluguel alto, 60/30/10 ou 70/20/10 ficam mais perto da realidade; o importante é guardar todo mês.'}
          </Nota>
          {soVer ? null : <Botao titulo="Salvar" onPress={salvar} />}
        </>
      ) : null}
    </View>
  );
}

/* ---------- a parte de um tipo ---------- */
export function JanelaParte({ tipo, aoFechar }: { tipo: string | null; aoFechar: () => void }) {
  const { dados } = useDados();
  const { plano: planoAtivo, gravar: gravarPlano } = usePlanoAtivo();
  const aviso = useAviso();
  const g = tipo ? parteDoTipo(planoAtivo, tipo) : 'n';
  return (
    <Janela aberta={!!tipo} titulo={tipo ? nomeNoPlano(tipo) : ''} aoFechar={aoFechar}>
      {tipo ? (
        <View>
          <Rotulo>Entra em</Rotulo>
          <Segmentado
            rotulo="Entra em"
            opcoes={PARTES.map(([v, nome]) => [v, nome] as [Parte, string])}
            valor={g}
            aoMudar={v => {
              if (v === g) return aoFechar();
              aoFechar();
              aviso(`${nomeNoPlano(tipo)} agora entra em ${nomeDaParte(v)}`, {
                desfazer: gravarPlano(comParte(planoAtivo, tipo, v)),
              });
            }}
          />
          <Nota>{`${PARTES.find(x => x[0] === g)![2]}. Vale para todos os meses e para a casa toda.`}</Nota>
        </View>
      ) : null}
    </Janela>
  );
}

/* ---------- o limite por tipo ---------- */
export function JanelaLimite({ alvo, k, vista, aoFechar }: { alvo: { tipo: string | null } | null; k: string; vista: Vista; aoFechar: () => void }) {
  return (
    <Janela aberta={!!alvo} titulo={alvo?.tipo ? nomeNoPlano(alvo.tipo) : 'Novo limite'} aoFechar={aoFechar}>
      {alvo ? <Limite key={alvo.tipo ?? 'novo'} tipo={alvo.tipo} k={k} vista={vista} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function Limite({ tipo, k, vista, aoFechar }: { tipo: string | null; k: string; vista: Vista; aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const { plano: planoAtivo, gravar: gravarPlano } = usePlanoAtivo();
  const aviso = useAviso();
  const lims = limitesDoPlano(planoAtivo);
  const [c, setC] = useState<string | null>(tipo);
  const [valor, setValor] = useState(tipo && lims[tipo] ? escrito(Number(lims[tipo])) : '');
  const [erros, setErros] = useState<{ c?: string; v?: string }>({});
  const M = mesDinheiro(d, k, eu ?? '', hojeStr(), false, vista);
  // os tipos: os que já levaram dinheiro no mês, os de gasto e os de conta; Guardar é alvo, não limite; o carro tem a verba dele
  const tipos = [
    ...new Set([
      ...Object.keys(M.tipos).filter(t => !['Mercado', 'Carro', 'Guardar', 'Sua parte da casa'].includes(t) && M.tipos[t] > 0),
      ...GASTO_TIPOS.map(x => x[0]),
      ...TIPOS_CONTA,
    ]),
  ].filter(t => t !== 'Guardar' && t !== 'Mercado' && (!lims[t] || t === tipo)); // o mercado tem a verba dele, em Compras

  const salvar = () => {
    const v = lerValor(valor);
    const e: typeof erros = {};
    if (!c) e.c = 'Escolha o tipo.';
    if (!(v && v > 0)) e.v = 'Escreva até quanto por mês, como 300,00.';
    setErros(e);
    if (e.c || e.v) return;
    aoFechar();
    aviso(`Limite de ${nomeNoPlano(c!)}: ${brl(v as number)} por mês`, {
      desfazer: gravarPlano(comLimite(planoAtivo, c!, v as number)),
    });
  };
  return (
    <View>
      {tipo ? null : (
        <>
          <Rotulo>Tipo</Rotulo>
          <Fichas rotulo="Tipo" opcoes={tipos.map(t => [t, nomeNoPlano(t)] as [string, string])} valor={c} aoTocar={t => (setC(t), setErros(x => ({ ...x, c: undefined })))} />
          {erros.c ? (
            <Texto estilo="detalhe" tom="atrasado" className="mt-2 px-2">
              {erros.c}
            </Texto>
          ) : null}
          <View className="h-5" />
        </>
      )}
      <Campo
        rotulo="Até quanto por mês (R$)"
        value={valor}
        onChangeText={v => (setValor(v), setErros(x => ({ ...x, v: undefined })))}
        keyboardType="decimal-pad"
        placeholder="0,00"
        erro={erros.v}
        aviso={!erros.v && (lerValor(valor) ?? 99) < 5 && lerValor(valor) !== null ? 'Abaixo de R$ 5: confira a vírgula (180 é R$ 180,00; 1,80 é R$ 1,80).' : undefined}
      />
      {c && M.tipos[c] > 0 ? <Nota>{`Em ${nomeMes(k)} já foram ${brl(centavos(M.tipos[c]))}.`}</Nota> : null}
      <Botao titulo="Salvar limite" onPress={salvar} />
      {tipo ? (
        <Botao
          titulo="Tirar limite"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            aoFechar();
            aviso(`Limite de ${nomeNoPlano(tipo)} tirado`, {
              desfazer: gravarPlano(comLimite(planoAtivo, tipo, 0)),
            });
          }}
        />
      ) : null}
    </View>
  );
}
