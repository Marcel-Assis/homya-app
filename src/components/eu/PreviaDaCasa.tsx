/* O alto da tela do Plus (Gus, 05/12/2026: "faz na própria tela do plus também", no lugar do diamante): o mês da casa como o Plus mostra,
   com os dados de verdade e os nomes de cada um (o mês por categoria, quem deve para quem e a semana de cada morador). Sem nada ainda
   no mês, um exemplo marcado como exemplo, para a pessoa ver o que ganha. */
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CORES_DA_PREVIA, PreviaAcerto, PreviaBarras, PreviaDivisao, PreviaNumero } from '@/components/eu/Previas';
import { nomeDoTipo } from '@/components/dinheiro/tipos';
import { CartaoVidro } from '@/components/ui/Seda';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { analiseDoMes } from '@/dados/regras/analises';
import { quemDeve, totalDoMes } from '@/dados/regras/dinheiro';
import { CORES_DOS_TIPOS, fraseDoAcerto } from '@/dados/regras/dinheiroSeda';
import { semanaDaCasa } from '@/dados/regras/resultadoPlus';
import { brl, hojeStr, mesChave, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const Maiuscula = (s: string) => s.slice(0, 1).toUpperCase() + s.slice(1);

export function PreviaDaCasa() {
  const { dados, eu } = useDados();
  const d0 = useDadosDinheiro();
  const { cores } = useSeda();
  const k = mesChave(),
    hoje = hojeStr(),
    euU = eu ?? '',
    varios = dados.membros.length > 1;
  const p = useMemo(() => {
    const vista = varios ? 'casa' : 'eu';
    const fatias = analiseDoMes(d0, k, euU, hoje, vista).partes.slice(0, 3);
    return {
      fatias,
      maior: Math.max(...fatias.map(x => x.v), 1),
      saiu: totalDoMes(d0, k, euU, hoje, vista, true).saiu,
      divida: varios ? (quemDeve(d0, k, hoje)[0] ?? null) : null,
      semana: semanaDaCasa(dados.conclusoes, dados.membros),
    };
  }, [d0, k, euU, hoje, varios, dados.conclusoes, dados.membros]);
  const nomeDe = (u: string) => dados.membros.find(m => m.user_id === u)?.display_name ?? '?';
  const curto = (u: string) => (u === eu ? 'Você' : nomeDe(u).split(' ')[0]);
  const exemplo = !p.fatias.length && !p.divida;
  const mes = Maiuscula(nomeMes(k));
  return (
    <CartaoVidro>
      <Text style={[s.rotulo, { color: cores.marca }]}>{exemplo ? 'EXEMPLO DO MÊS DA CASA NO PLUS' : `${mes.toUpperCase()} DA CASA, NO PLUS`}</Text>
      <View style={s.dentro}>
        {exemplo ? (
          <>
            <PreviaNumero rotulo={`${mes} custou para a casa`} valor={brl(3713.35)} />
            <PreviaBarras
              linhas={[
                { nome: 'Moradia', valor: brl(2400), parte: 1, cor: CORES_DOS_TIPOS[0] },
                { nome: 'Mercado', valor: brl(699.55), parte: 0.29, cor: CORES_DOS_TIPOS[1] },
                { nome: 'Lazer', valor: brl(310), parte: 0.13, cor: CORES_DOS_TIPOS[2] },
              ]}
            />
            {/* o exemplo nunca usa nome de pessoa (Gus 05/12: a casa de cada um tem outros nomes) */}
            <PreviaAcerto de="Outra" para="Você" frase="Alguém da casa te deve" valor={brl(293)} />
          </>
        ) : (
          <>
            <PreviaNumero rotulo={`${mes} custou ${varios ? 'para a casa' : 'para você'}`} valor={brl(p.saiu)} />
            {p.fatias.length ? (
              <PreviaBarras linhas={p.fatias.map((x, i) => ({ nome: nomeDoTipo(x.tipo), valor: brl(x.v), parte: x.v / p.maior, cor: CORES_DOS_TIPOS[i % CORES_DOS_TIPOS.length] }))} />
            ) : null}
            {p.divida ? <PreviaAcerto de={nomeDe(p.divida.de)} para={nomeDe(p.divida.para)} frase={fraseDoAcerto(p.divida.de, p.divida.para, eu, curto)} valor={brl(p.divida.v)} /> : null}
          </>
        )}
        {p.semana ? (
          <PreviaDivisao
            rotulo="Quem fez o quê nos últimos 7 dias"
            linhas={p.semana.linhas.map((l, i) => ({ nome: l.id === eu ? 'Você' : l.nome, parte: l.parte, cor: CORES_DA_PREVIA[i % CORES_DA_PREVIA.length], detalhe: `${l.feitas} ${l.feitas === 1 ? 'tarefa' : 'tarefas'}` }))}
          />
        ) : null}
      </View>
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.4), fontFamily: FONTE.semi },
  dentro: { gap: ESPACO_SEDA[5], marginTop: ESPACO_SEDA[3] },
});
