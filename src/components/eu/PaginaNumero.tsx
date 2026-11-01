/* As seções próprias de dois hábitos que caíam na Evolução comum (dias na semana e sequência, sem as métricas do assunto, Gus 31/10):
   - Peso e medidas (Saúde, Happy Scale): agora, na semana e desde o início (livres); a linha do tempo, o ritmo das últimas 4 semanas,
     a previsão de quando chega ao alvo, o menor e o maior (Plus).
   - Jejum (Zero, Fastic): os jejuns e a média de horas da semana (livres); a média, o maior jejum e os dias na janela dos 30 (Plus). */
import { View } from 'react-native';
import { Scale } from 'lucide-react-native';

import { Bloco, Blocos, Grupo, Linha, PrecoNoTempo, Vazio } from '@/components/ui';
import { fmt, type Ctx, type Habito } from '@/dados/regras/habitos';
import { evolucaoJejum, horasTexto } from '@/dados/regras/habitos/jejum';
import { evolucaoNumero, variacao } from '@/dados/regras/habitos/numero';
import { curto } from '@/lib/datas';
import { PreviaPlus } from './Plus';

/* Peso e medidas */
export function EvolucaoNumero({ g, c }: { g: Habito; c: Ctx }) {
  const E = evolucaoNumero(g, c),
    u = E.unidade,
    com = (v: number) => `${fmt(v)}${u ? ' ' + u : ''}`;
  if (!E.pontos.length)
    return <Vazio icone={Scale} titulo="Nenhum número ainda" texto={`Anote ${g.title.toLowerCase()} em Hoje: cada dia vira um ponto da linha, com quanto mudou.`} />;
  const ritmo = E.ritmo != null ? variacao(E.ritmo, u) : null;
  return (
    <View>
      <Blocos>
        <Bloco className="w-[48.25%]" rotulo="Na semana" valor={E.naSemana != null ? variacao(E.naSemana, u) : '—'} detalhe={E.naSemana != null ? `agora ${com(E.agora!)}` : 'nada anotado ainda'} />
        <Bloco
          className="w-[48.25%]"
          rotulo="Desde o início"
          valor={E.desdeInicio != null ? variacao(E.desdeInicio, u) : '—'}
          detalhe={E.ini != null ? `começou em ${com(E.ini)}` : ''}
          quente
        />
      </Blocos>
      <PreviaPlus titulo="A linha do tempo e o seu ritmo" motivo="A evolução do peso (a linha, o ritmo e a previsão) é do Homya Plus.">
        <View className="mb-6">
          <PrecoNoTempo
            pontos={E.pontos.map(p => ({ dia: p.dia, v: p.v, rotulo: `${curto(p.dia)}: ${com(p.v)}` }))}
            fmt={v => fmt(v)}
            rotulo={`${g.title}: ${E.pontos.length} ${E.pontos.length === 1 ? 'dia anotado' : 'dias anotados'}, agora ${com(E.agora!)}`}
            dica="Toque num ponto para ver o dia e o número."
            neutro
          />
        </View>
        <Grupo rotulo="Seu ritmo" nota={ritmo ? 'Pela mudança das últimas 4 semanas.' : 'O ritmo aparece com duas semanas de números anotados.'}>
          <Linha titulo="Por semana" valor={ritmo ?? '—'} />
          {E.alvo != null ? (
            <Linha titulo="Chega ao alvo" detalhe={`alvo: ${com(E.alvo)}`} valor={E.falta === 0 ? 'chegou!' : E.chega ? `por volta de ${curto(E.chega)}` : '—'} />
          ) : null}
          {E.pontos.length > 1 ? <Linha titulo="Menor e maior" valor={`${com(E.menor!)} · ${com(E.maior!)}`} /> : null}
        </Grupo>
      </PreviaPlus>
    </View>
  );
}

/* Jejum */
export function EvolucaoJejum({ g, c }: { g: Habito; c: Ctx }) {
  const E = evolucaoJejum(g, c),
    h = (v: number | null) => (v != null ? horasTexto(v) : '—');
  return (
    <View>
      <Blocos>
        <Bloco className="w-[48.25%]" rotulo="Jejuns na semana" valor={String(E.semana.n)} detalhe={`janela de ${E.janela}h`} />
        <Bloco className="w-[48.25%]" rotulo="Média na semana" valor={h(E.semana.media)} detalhe="por jejum" quente />
      </Blocos>
      {E.ult30.n ? (
        <PreviaPlus titulo="A média e o maior jejum dos últimos 30" motivo="As análises do jejum são do Homya Plus.">
          <Grupo rotulo="Últimos 30 dias">
            <Linha titulo="Média por jejum" valor={h(E.ult30.media)} detalhe={`${E.ult30.n} ${E.ult30.n === 1 ? 'jejum' : 'jejuns'}`} />
            <Linha titulo="Maior jejum" valor={h(E.ult30.maior)} />
            <Linha titulo={`Dias com ${E.janela}h ou mais`} valor={String(E.ult30.naJanela)} />
          </Grupo>
        </PreviaPlus>
      ) : null}
    </View>
  );
}
