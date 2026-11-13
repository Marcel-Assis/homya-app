/* A janela do compromisso (js/compromissos.js do PWA): o quê → quando → até quando → todo ano → quem vê. Não se conclui nem dá
   pontos. Aberta para mudar, salva ao fechar ("Salvar" no lugar do X); só quem criou muda, o resto lê. */
import { useState } from 'react';
import { View } from 'react-native';

import { CalendarRange, Eye } from 'lucide-react-native';

import { LinhasDiaHora, lerHora } from '@/components/casa/Quando';
import { Botao, Campo, Escolha, Grupo, Janela, LinhaChave, MaisOpcoes, Texto, useAviso } from '@/components/ui';
import { colunasDoCompromisso, formDoCompromisso, useCompromissos, type FormCompromisso } from '@/dados/compromissos';
import { useDados } from '@/dados/dados';
import type { Compromisso } from '@/dados/regras/hoje';
import { curto, diaFalado, hojeStr, hora, somarDias } from '@/lib/datas';

export type AlvoCompromisso = { e: Compromisso | null; dia?: string } | null;
const HORAS = ['09:00', '12:00', '15:00', '19:00'];

export function JanelaCompromisso({ alvo, aoFechar }: { alvo: AlvoCompromisso; aoFechar: () => void }) {
  if (!alvo) return <Janela aberta={false} titulo="" aoFechar={aoFechar} children={null} />;
  return <Form key={alvo.e?.id ?? `novo-${alvo.dia ?? ''}`} e={alvo.e} dia={alvo.dia ?? hojeStr()} aoFechar={aoFechar} />;
}

function Form({ e, dia, aoFechar }: { e: Compromisso | null; dia: string; aoFechar: () => void }) {
  const { dados, eu } = useDados();
  const { criar, salvar, excluir } = useCompromissos();
  const aviso = useAviso();
  const [f, setF] = useState<FormCompromisso>(() => formDoCompromisso(e, dia));
  const [erro, setErro] = useState<{ titulo?: string; hora?: string }>({});
  /* a linha aberta (Dia, Hora, Até quando, Quem vê): uma por vez */
  const [aberta, setAberta] = useState<string | null>(null);
  const pode = !e || e.created_by === eu;
  const mudar = (p: Partial<FormCompromisso>) => {
    setF(x => ({ ...x, ...p }));
    setErro({});
  };
  const gravar = () => {
    const er = { titulo: f.titulo.trim() ? undefined : 'Escreva o que é, como “Dentista”.', hora: f.hora && !lerHora(f.hora) ? 'Escreva a hora assim: 14:30.' : undefined };
    setErro(er);
    if (er.titulo || er.hora) return false;
    if (e) {
      const desfazer = salvar(e, f);
      if (desfazer) aviso('Compromisso salvo', { desfazer });
      return true;
    }
    const desfazer = criar(f);
    if (!desfazer) return false;
    const c = colunasDoCompromisso(f);
    aviso(`${c.title}: ${diaFalado(c.on_day, hojeStr())}${c.at_time ? ` às ${c.at_time}` : ''}`, { desfazer });
    return true;
  };
  const fechar = () => (pode && e ? gravar() && aoFechar() : aoFechar());

  if (e && !pode) {
    const por = dados.membros.find(m => m.user_id === e.created_by)?.display_name ?? 'outra pessoa';
    return (
      <Janela aberta titulo={e.title} aoFechar={aoFechar}>
        <Texto className="mb-1 px-2">{`${diaFalado(e.on_day.slice(0, 10), hojeStr())}${e.at_time ? ` às ${hora(e.at_time.slice(0, 5))}` : ', o dia todo'}`}</Texto>
        <Texto estilo="detalhe" tom="suave" className="px-2">
          {[e.end_day ? `até ${curto(e.end_day.slice(0, 10))}` : '', e.yearly ? 'todo ano' : '', `quem criou muda: ${por}`].filter(Boolean).join(' · ')}
        </Texto>
      </Janela>
    );
  }
  const junto = dados.membros.length > 1;
  const abrir = (k: string) => setAberta(x => (x === k ? null : k));
  return (
    <Janela aberta titulo={e ? e.title : 'Novo compromisso'} aoFechar={fechar} aoSalvar={e ? fechar : undefined}>
      <Campo rotulo="O quê" value={f.titulo} onChangeText={v => mudar({ titulo: v })} placeholder="Dentista" maxLength={120} erro={erro.titulo} />
      {/* quando e quem vê em linhas, como na Nova tarefa (Gus 22/10) */}
      <Grupo>
        <LinhasDiaHora
          dia={f.dia}
          hora={f.hora}
          aoDia={d => mudar({ dia: d, ate: f.ate && f.ate <= d ? '' : f.ate })}
          aoHora={h => mudar({ hora: lerHora(h) ?? h })}
          horas={HORAS}
          erro={erro.hora}
          semHora
          aberta={aberta}
          aoAbrir={setAberta}
        />
      </Grupo>
      {/* projeto de UX (Gus 12/11): o que nem todo compromisso usa fica em Mais opções */}
      <MaisOpcoes
        resumo={junto ? 'Vários dias, todo ano e quem vê' : 'Vários dias e todo ano'}
        valor={[f.ate ? `Até ${curto(f.ate)}` : '', f.todoAno ? 'Todo ano' : '', junto && f.soEu ? 'Só eu' : ''].filter(Boolean).join(' · ') || undefined}
        aberta={!!e}>
      <Grupo>
        {!f.todoAno ? (
          <Escolha
            titulo="Até quando"
            icone={CalendarRange}
            opcoes={[
              ['', 'Só este dia'],
              ...[1, 2, 3, 6].map(n => [somarDias(f.dia, n), `Até ${curto(somarDias(f.dia, n))}`] as [string, string]),
              ...(f.ate && ![1, 2, 3, 6].some(n => somarDias(f.dia, n) === f.ate) ? [[f.ate, `Até ${curto(f.ate)}`] as [string, string]] : []),
            ]}
            valor={f.ate}
            aoEscolher={v => (mudar({ ate: v }), setAberta(null))}
            aberta={aberta === 'ate'}
            aoAbrir={() => abrir('ate')}
          />
        ) : null}
        <LinhaChave titulo="Todo ano, neste dia" ligado={f.todoAno} aoMudar={v => mudar({ todoAno: v, ate: v ? '' : f.ate })} />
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
      <Botao titulo={e ? 'Salvar' : 'Adicionar compromisso'} onPress={() => gravar() && aoFechar()} />
      {e ? (
        <Botao
          titulo="Excluir"
          tipo="perigo"
          className="mt-2"
          onPress={() => {
            aoFechar();
            aviso(`${e.title} excluído`, { desfazer: excluir(e) });
          }}
        />
      ) : null}
    </Janela>
  );
}
