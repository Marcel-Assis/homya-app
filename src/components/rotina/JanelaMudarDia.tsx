/* Mudar o dia de hoje (Gus, 12/11: "dias que não conseguirei realizar por conta de imprevistos"): só aquele dia muda, a escala segue
   igual. Hoje é (o tipo do dia, ou Dia livre, sem nada marcado), trocar com outro dia (troca de plantão), Atrasei (o que falta anda
   15, 30 ou 60 min; a hora de dormir fica) e passar as tarefas de hoje para amanhã. Um Desfazer só para tudo. */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeftRight, CalendarDays, Clock } from 'lucide-react-native';

import { Botao, Divisoria, Escolha, Grupo, Janela, Linha, LinhaChave, Segmentado, Texto, useAberta, useAviso } from '@/components/ui';
import { DIAS_SEMANA, curto, hojeStr, somarDias, deYmd } from '@/lib/datas';
import { useDados } from '@/dados/dados';
import { useTarefas } from '@/dados/tarefas';
import { useGravarRotina, useRotina } from '@/dados/rotina';
import { ehMinha } from '@/dados/regras/hoje';
import { atrasar, DIFICIL, idDoTipo, LIVRE, mudarODia, tipoDaEscala, tipoDoDia, tiposAtivos, trocarDias } from '@/dados/regras/rotina';
import { useAgora } from './NoHoje';

const ATRASOS: ['0' | '15' | '30' | '60', string][] = [
  ['0', 'Não'],
  ['15', '15 min'],
  ['30', '30 min'],
  ['60', '1 hora'],
];

export function JanelaMudarDia({ aberta, aoFechar, dia }: { aberta: boolean; aoFechar: () => void; dia?: string | null }) {
  const { cfg } = useRotina();
  const { gravar } = useGravarRotina();
  const { dados, eu } = useDados();
  const { moverAtrasadas } = useTarefas();
  const aviso = useAviso();
  const router = useRouter();
  const agora = useAgora();
  const ehHoje = !dia || dia === hojeStr();
  /* o dia que muda (hoje, ou o dia tocado nas fichas da Rotina) */
  const hoje = dia || hojeStr();
  const lin = useAberta();
  const [tipo, setTipo] = useState<string | null>(null);
  const [troca, setTroca] = useState<string | null>(null);
  const [atraso, setAtraso] = useState<(typeof ATRASOS)[number][0]>('0');
  const [passar, setPassar] = useState(false);
  useEffect(() => {
    if (aberta && cfg) {
      setTipo(idDoTipo(cfg, hoje));
      setTroca(null);
      setAtraso(String(cfg.atrasos?.[hoje]?.min ?? 0) as (typeof ATRASOS)[number][0]);
      setPassar(false);
      lin.fechar();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aberta]);
  if (!cfg) return null;
  const nomeDe = (id: string | null) => (id === LIVRE ? 'Dia livre' : id === DIFICIL ? 'Dia difícil' : tiposAtivos(cfg).concat(cfg.tipos).find(t => t.id === id)?.nome ?? 'Sem rotina');
  const opcoesTipo: [string, string][] = [...tiposAtivos(cfg).map(t => [t.id, t.nome] as [string, string]), [DIFICIL, 'Dia difícil'], [LIVRE, 'Dia livre']];
  /* os próximos 14 dias com outro tipo, para trocar */
  const hojeTipo = idDoTipo(cfg, hoje);
  const dias = Array.from({ length: 21 }, (_, i) => somarDias(hojeStr(), i)).filter(d => d !== hoje && idDoTipo(cfg, d) !== hojeTipo);
  const opcoesTroca: [string, string][] = dias.map(d => [d, `${DIAS_SEMANA[deYmd(d).getDay()].slice(0, 3)} ${curto(d)} · ${nomeDe(idDoTipo(cfg, d))}`]);
  const minhas = eu && ehHoje ? dados.tarefas.filter(t => t.status === 'open' && t.due_date === hoje && !t.recurrence_days && ehMinha(t, eu, dados.membros)) : [];

  const aplicar = () => {
    let c = cfg;
    const frases: string[] = [];
    if (troca) {
      c = trocarDias(c, hoje, troca);
      frases.push(`${ehHoje ? 'hoje' : curto(hoje)} virou ${nomeDe(idDoTipo(c, hoje))}`);
    } else if (tipo !== hojeTipo) {
      c = mudarODia(c, hoje, tipo);
      frases.push(tipo === tipoDaEscala(cfg, hoje) ? `${ehHoje ? 'hoje' : curto(hoje)} voltou ao normal` : `${ehHoje ? 'hoje' : curto(hoje)} é ${nomeDe(tipo)}`);
    }
    const min = Number(atraso);
    if (ehHoje && min !== (cfg.atrasos?.[hoje]?.min ?? 0)) {
      c = atrasar(c, hoje, min, agora);
      frases.push(min ? `o resto do dia anda ${min === 60 ? '1 hora' : `${min} min`}` : 'sem atraso');
    }
    const volta = c !== cfg ? gravar(c) : () => {};
    const voltaT = passar && minhas.length ? moverAtrasadas(minhas, somarDias(hoje, 1)) : () => {};
    if (passar && minhas.length) frases.push(`${minhas.length} ${minhas.length === 1 ? 'tarefa foi' : 'tarefas foram'} para amanhã`);
    aoFechar();
    if (frases.length) {
      const f = frases.join(', ');
      aviso(f[0].toUpperCase() + f.slice(1), { desfazer: () => (voltaT(), volta()) });
    }
  };

  return (
    <Janela aberta={aberta} titulo={ehHoje ? 'Mudar o dia de hoje' : `Mudar ${DIAS_SEMANA[deYmd(hoje).getDay()].slice(0, 3)} ${curto(hoje)}`} aoFechar={aoFechar}>
      <Grupo>
        <Escolha
          titulo={ehHoje ? 'Hoje é' : 'Este dia é'}
          icone={CalendarDays}
          opcoes={opcoesTipo}
          valor={troca ? null : tipo}
          mostra={troca ? nomeDe(idDoTipo(trocarDias(cfg, hoje, troca), hoje)) : undefined}
          aoEscolher={v => (setTipo(v), setTroca(null), lin.fechar())}
          aberta={lin.aberta === 'tipo'}
          aoAbrir={() => lin.abrir('tipo')}
        />
        {opcoesTroca.length ? (
          <Escolha
            titulo="Trocar com outro dia"
            icone={ArrowLeftRight}
            opcoes={opcoesTroca}
            valor={troca}
            mostra={troca ? curto(troca) : 'Nenhum'}
            aoEscolher={v => (setTroca(v === troca ? null : v), lin.fechar())}
            aberta={lin.aberta === 'troca'}
            aoAbrir={() => lin.abrir('troca')}
          />
        ) : null}
      </Grupo>
      <Texto estilo="detalhe" tom="suave" className="-mt-4 mb-6 px-4">
        {!troca && tipo === DIFICIL
          ? 'O dia fica só com o mínimo de cada bloco, e ele conta como feito. A escala segue igual depois.'
          : `Só muda ${ehHoje ? 'hoje' : 'este dia'}${troca ? ` e ${curto(troca)}` : ''}. A escala segue igual depois.`}
      </Texto>

      {ehHoje ? (
        <>
          <Divisoria titulo="Atrasei" />
          <Segmentado rotulo="Quanto você atrasou" opcoes={ATRASOS} valor={atraso} aoMudar={setAtraso} />
          <Texto estilo="detalhe" tom="suave" className="mb-6 mt-2 px-4">
            O que falta hoje anda junto, a partir de agora. A hora de dormir fica igual.
          </Texto>
        </>
      ) : null}

      {minhas.length ? (
        <Grupo rotulo="O que não der">
          <LinhaChave titulo={`Passar ${minhas.length === 1 ? 'a tarefa de hoje' : `as ${minhas.length} tarefas de hoje`} para amanhã`} icone={Clock} ligado={passar} aoMudar={setPassar} />
        </Grupo>
      ) : null}

      <View className="mt-2">
        <Botao titulo={ehHoje ? 'Mudar só hoje' : 'Mudar só este dia'} onPress={aplicar} />
        {ehHoje ? (
          <Botao
            titulo="Editar a rotina"
            tipo="texto"
            onPress={() => {
              aoFechar();
              router.navigate('/eu/rotina');
            }}
          />
        ) : null}
      </View>
      {tipoDoDia(cfg, hoje) == null ? (
        <Grupo className="mt-4">
          <Linha titulo="Hoje não tem tipo na escala" detalhe="A escala começa depois de hoje" />
        </Grupo>
      ) : null}
    </Janela>
  );
}
