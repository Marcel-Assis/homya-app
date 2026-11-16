/* A janela do remédio (Gus, 15/11: "jeito de cadastrar medicação rapidamente com recorrência de horário e prazo final"):
   o quê → quantas vezes → os horários → por quanto tempo; começo, aviso e quem vê em Mais opções. Grava uma tarefa por horário
   (regras/remedios.ts). Aberta para mudar, salva ao fechar ("Salvar" no lugar do X); Excluir tira todos os horários, com Desfazer. */
import { useState } from 'react';
import { View } from 'react-native';
import { Bell, CalendarClock, CalendarRange, Eye } from 'lucide-react-native';

import { Erro, Rotulo } from '@/components/eu/campos';
import { Botao, Campo, Escolha, Fichas, Grupo, Janela, MaisOpcoes, Texto, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import type { Tarefa } from '@/dados/regras/hoje';
import {
  PRAZOS,
  VEZES,
  errosDoRemedio,
  fimDoPrazo,
  formDoRemedio,
  horariosAPartir,
  lerHorario,
  remedioDe,
  textoDasVezes,
  textoDoPrazo,
  type FormRemedio,
} from '@/dados/regras/remedios';
import { AVISOS, textoDoAviso } from '@/dados/regras/tarefas';
import { useRemedios } from '@/dados/remedios';
import { curto, diaFalado, hojeStr, hora, somarDias } from '@/lib/datas';

/* hs: os horários de um remédio que já existe (horariosDoRemedio); vazio = novo */
export type AlvoRemedio = { hs: Tarefa[] } | null;

export function JanelaRemedio({ alvo, aoFechar }: { alvo: AlvoRemedio; aoFechar: () => void }) {
  if (!alvo) return <Janela aberta={false} titulo="" aoFechar={aoFechar} children={null} />;
  return <Form key={alvo.hs[0]?.id ?? 'novo'} hs={alvo.hs} aoFechar={aoFechar} />;
}

const AVISOS_DO_REMEDIO = AVISOS.filter(([m]) => m <= 30);

function Form({ hs, aoFechar }: { hs: Tarefa[]; aoFechar: () => void }) {
  const { dados } = useDados();
  const { criar, salvar, excluir } = useRemedios();
  const aviso = useAviso();
  const hoje = hojeStr();
  const [f, setF] = useState<FormRemedio>(() => formDoRemedio(hs, hoje));
  const [erros, setErros] = useState<ReturnType<typeof errosDoRemedio>>({});
  const [aberta, setAberta] = useState<string | null>(null);
  const abrir = (k: string) => setAberta(x => (x === k ? null : k));
  const junto = dados.membros.length > 1;
  const g = hs[0] ? remedioDe(hs[0])?.g : null;
  const mudar = (p: Partial<FormRemedio>) => {
    setF(x => ({ ...x, ...p }));
    setErros({});
  };
  /* as vezes por dia refazem os horários a partir do primeiro; o primeiro puxa os outros; os outros mudam sozinhos */
  const vezes = (n: number) => mudar({ vezes: n, horarios: horariosAPartir(f.horarios[0] || '08:00', n) });
  const horario = (i: number, v: string) => {
    const ok = /^\d{1,2}:\d{2}$/.test(v) && !!lerHorario(v);
    mudar({ horarios: i === 0 && ok ? horariosAPartir(v, f.vezes) : f.horarios.map((x, j) => (j === i ? v : x)) });
  };
  /* o prazo em dias (as fichas) ou a data que já estava */
  const diasDoPrazo = PRAZOS.find(([d]) => fimDoPrazo(f.inicio, d) === f.ate)?.[0];
  const opcoesDoPrazo: [string, string][] = [
    ...PRAZOS.map(([d, l]) => [String(d), l] as [string, string]),
    ...(diasDoPrazo == null ? [['x', textoDoPrazo(f.ate, hoje)] as [string, string]] : []),
  ];

  const gravar = () => {
    const e = errosDoRemedio(f);
    setErros(e);
    if (Object.keys(e).length) return false;
    if (hs.length && g) {
      const desfazer = salvar(hs, f, g);
      if (desfazer) aviso(`${f.nome.trim()} salvo`, { desfazer });
      return true;
    }
    const r = criar(f);
    if (!r) return false;
    aviso(`${f.nome.trim()}: ${textoDasVezes(r.n).toLowerCase()}, ${textoDoPrazo(f.ate, hoje).toLowerCase()}`, { desfazer: r.desfazer });
    return true;
  };
  const fechar = () => (hs.length ? gravar() && aoFechar() : aoFechar());

  return (
    <Janela aberta titulo={hs.length ? hs[0].title : 'Novo remédio'} aoFechar={fechar} aoSalvar={hs.length ? fechar : undefined}>
      <Campo rotulo="Remédio" value={f.nome} onChangeText={v => mudar({ nome: v })} placeholder="Amoxicilina" maxLength={80} erro={erros.nome} />
      <Campo rotulo="Dose (opcional)" value={f.dose} onChangeText={v => mudar({ dose: v })} placeholder="1 comprimido" maxLength={40} />
      <Rotulo>Quantas vezes por dia</Rotulo>
      <Fichas rotulo="Quantas vezes por dia" opcoes={VEZES} valor={f.vezes} aoTocar={vezes} />
      <View className="h-4" />
      <Rotulo>{f.vezes === 1 ? 'Horário' : 'Horários'}</Rotulo>
      <View className="flex-row flex-wrap gap-2">
        {f.horarios.map((h, i) => (
          <View key={i} className="min-w-[30%] flex-1">
            <Campo
              rotulo={f.vezes === 1 ? 'Às' : `${i + 1}ª vez`}
              value={h}
              onChangeText={v => horario(i, v)}
              mascara="hora"
              placeholder="08:00"
              accessibilityLabel={`${i + 1}º horário`}
            />
          </View>
        ))}
      </View>
      {erros.horarios ? (
        <Erro frase={erros.horarios} />
      ) : f.vezes > 1 ? (
        <Texto estilo="detalhe" tom="suave" className="-mt-1 mb-4 ml-2">
          Mudou o primeiro? Os outros acompanham.
        </Texto>
      ) : null}
      <Grupo>
        <Escolha
          titulo="Até quando"
          icone={CalendarRange}
          opcoes={opcoesDoPrazo}
          valor={diasDoPrazo == null ? 'x' : String(diasDoPrazo)}
          aoEscolher={v => (v !== 'x' && mudar({ ate: fimDoPrazo(f.inicio, Number(v)) }), setAberta(null))}
          aberta={aberta === 'prazo'}
          aoAbrir={() => abrir('prazo')}
        />
      </Grupo>
      {f.ate ? <Erro frase={erros.ate ?? null} /> : null}
      {/* o que nem todo remédio usa (projeto de UX, Gus 12/11) */}
      <MaisOpcoes
        resumo={junto ? 'Começo, aviso e quem vê' : 'Começo e aviso'}
        valor={[f.inicio !== hoje ? `Começa ${diaFalado(f.inicio, hoje)}` : '', f.aviso !== 0 ? `Aviso: ${textoDoAviso(f.aviso).toLowerCase()}` : '', junto && !f.soEu ? 'A casa vê' : ''].filter(Boolean).join(' · ') || undefined}>
        <Grupo>
          <Escolha
            titulo="Começa"
            icone={CalendarClock}
            opcoes={[0, 1, 2].map(n => [somarDias(hoje, n), n ? `${diaFalado(somarDias(hoje, n), hoje)}, ${curto(somarDias(hoje, n))}` : 'Hoje'] as [string, string])}
            mostra={f.inicio === hoje ? 'Hoje' : `${diaFalado(f.inicio, hoje)}, ${curto(f.inicio)}`}
            valor={f.inicio}
            aoEscolher={v => (mudar({ inicio: v, ate: diasDoPrazo ? fimDoPrazo(v, diasDoPrazo) : f.ate }), setAberta(null))}
            aberta={aberta === 'inicio'}
            aoAbrir={() => abrir('inicio')}
          />
          <Escolha
            titulo="Aviso"
            icone={Bell}
            opcoes={[[-1, 'Nenhum'], ...AVISOS_DO_REMEDIO]}
            valor={f.aviso ?? -1}
            aoEscolher={v => (mudar({ aviso: v === -1 ? null : v }), setAberta(null))}
            aberta={aberta === 'aviso'}
            aoAbrir={() => abrir('aviso')}
          />
          {junto ? (
            <Escolha
              titulo="Quem vê"
              icone={Eye}
              opcoes={[
                ['casa', 'A casa'],
                ['eu', 'Só eu'],
              ]}
              valor={f.soEu ? 'eu' : 'casa'}
              aoEscolher={v => (mudar({ soEu: v === 'eu' }), setAberta(null))}
              aberta={aberta === 've'}
              aoAbrir={() => abrir('ve')}
            />
          ) : null}
        </Grupo>
      </MaisOpcoes>
      <View className="h-6" />
      <Botao titulo={hs.length ? 'Salvar' : 'Adicionar remédio'} onPress={() => gravar() && aoFechar()} />
      {hs.length ? (
        <Botao
          titulo="Excluir"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            aoFechar();
            aviso(`${hs[0].title} excluído`, { desfazer: excluir(hs) });
          }}
        />
      ) : null}
    </Janela>
  );
}

/* o resumo do remédio numa frase (a nota da janela, o Ajuda): "8h, 16h e 0h, até 20/11" */
export const resumoDoRemedio = (hs: Tarefa[], hoje = hojeStr()) => {
  const hrs = hs.map(t => hora((t.due_time ?? '08:00').slice(0, 5)));
  const lista = hrs.length > 1 ? `${hrs.slice(0, -1).join(', ')} e ${hrs.at(-1)}` : hrs[0];
  const fim = hs[0]?.repeat_until ? String(hs[0].repeat_until).slice(0, 10) : '';
  return `${lista}, ${textoDoPrazo(fim, hoje).toLowerCase()}`;
};
