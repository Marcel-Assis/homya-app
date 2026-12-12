/* A janela do remédio (Gus, 15/11: "jeito de cadastrar medicação rapidamente com recorrência de horário e prazo final"; 16/11: "mais
   personalizável", como Medisafe, MyTherapy e o Saúde do iPhone): o quê e a dose → quando toma (todo dia, dias da semana, a cada X
   dias) → os horários, cada um com a sua dose → até quando; como tomar, começo, aviso e quem vê em Mais opções. Grava uma tarefa por
   horário (regras/remedios.ts). Aberta para mudar, salva ao fechar ("Salvar" no lugar do X); Excluir tira todos os horários. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Bell, CalendarClock, CalendarRange, Plus, Utensils, X } from 'lucide-react-native';

import { DIAS_FICHAS, Erro, Rotulo, alternar } from '@/components/eu/campos';
import { Botao, Campo, Escolha, Fichas, Grupo, Icone, Janela, Linha, MaisOpcoes, QuemVe, Segmentado, Texto, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import type { Tarefa } from '@/dados/regras/hoje';
import {
  CADA,
  COMO_TOMAR,
  INTERVALOS,
  MAX_HORARIOS,
  MODOS,
  PRAZOS,
  diasDoPrazo,
  errosDoRemedio,
  fimDoPrazo,
  formDoRemedio,
  horariosAPartir,
  intervaloDe,
  lerHorario,
  proximoHorario,
  remedioDe,
  textoComoTomar,
  textoDoPrazo,
  type FormRemedio,
  type Modo,
} from '@/dados/regras/remedios';
import { AVISOS, textoDoAviso } from '@/dados/regras/tarefas';
import { useRemedios } from '@/dados/remedios';
import { curto, diaFalado, hojeStr, somarDias } from '@/lib/datas';
import { useLiberadoSaude } from '@/dados/aceiteSaude';

/* hs: os horários de um remédio que já existe (horariosDoRemedio); vazio = novo */
export type AlvoRemedio = { hs: Tarefa[] } | null;

export function JanelaRemedio({ alvo, aoFechar }: { alvo: AlvoRemedio; aoFechar: () => void }) {
  /* antes, o aceite de dados de saúde (print s1, DEC-M-104); "Agora não" fecha. Também ao mudar um remédio: mudar horários grava
     tarefas novas, e o banco recusa sem o aceite (v220) */
  const liberado = useLiberadoSaude(alvo ? 'remedios' : null, aoFechar);
  if (!alvo || !liberado) return <Janela aberta={false} titulo="" aoFechar={aoFechar} children={null} />;
  return <Form key={alvo.hs[0]?.id ?? 'novo'} hs={alvo.hs} aoFechar={aoFechar} />;
}

const AVISOS_DO_REMEDIO = AVISOS.filter(([m]) => m <= 30);
/* "15/03" ou "15/03/2027" → a data; sem o ano, a próxima vez que esse dia chega a partir do começo */
export const lerData = (t: string, desde: string) => {
  const m = t.match(/^(\d{2})\/(\d{2})(?:\/(\d{4}))?$/);
  if (!m || +m[1] < 1 || +m[1] > 31 || +m[2] < 1 || +m[2] > 12) return null;
  let a = m[3] ? +m[3] : +desde.slice(0, 4);
  const d = (y: number) => `${y}-${m[2]}-${m[1]}`;
  if (!m[3] && d(a) < desde) a += 1;
  return d(a);
};

function Form({ hs, aoFechar }: { hs: Tarefa[]; aoFechar: () => void }) {
  const { dados } = useDados();
  const { criar, salvar, excluir, parar } = useRemedios();
  const aviso = useAviso();
  const hoje = hojeStr();
  const [f, setF] = useState<FormRemedio>(() => formDoRemedio(hs, hoje));
  const [erros, setErros] = useState<ReturnType<typeof errosDoRemedio>>({});
  const [aberta, setAberta] = useState<string | null>(null);
  /* o prazo escrito: 'dias' (outro número) ou 'data' (até uma data), com o texto do campo */
  const [prazoLivre, setPrazoLivre] = useState<{ tipo: 'dias' | 'data'; texto: string } | null>(null);
  const [cadaLivre, setCadaLivre] = useState(() => !CADA.some(c => c[0] === f.cada));
  const abrir = (k: string) => setAberta(x => (x === k ? null : k));
  const junto = dados.membros.length > 1;
  const g = hs[0] ? remedioDe(hs[0])?.g : null;
  const mudar = (p: Partial<FormRemedio>) => {
    setF(x => ({ ...x, ...p }));
    setErros({});
  };
  /* um atalho de intervalo refaz os horários a partir do primeiro; cada horário muda à parte depois */
  const intervalo = (n: number) => mudar({ horarios: horariosAPartir(lerHorario(f.horarios[0]?.h ?? '') ?? '08:00', n).map((h, i) => ({ h, d: f.horarios[i]?.d ?? '' })) });
  const mudarHorario = (i: number, p: Partial<FormRemedio['horarios'][number]>) => mudar({ horarios: f.horarios.map((x, j) => (j === i ? { ...x, ...p } : x)) });

  /* o prazo: em dias (as opções) ou a data que já estava */
  const dias = diasDoPrazo(f.inicio, f.ate);
  const naLista = PRAZOS.some(([d]) => d === dias);
  const opcoesDoPrazo: [string, string][] = [
    ...PRAZOS.map(([d, l]) => [String(d), l] as [string, string]),
    ['dias', 'Outro número de dias'],
    ['data', 'Até uma data'],
  ];
  const valorDoPrazo = prazoLivre?.tipo ?? (naLista ? String(dias) : 'data');
  const escolherPrazo = (v: string) => {
    setAberta(null);
    if (v === 'dias') return setPrazoLivre({ tipo: 'dias', texto: dias && !naLista ? String(dias) : '' });
    if (v === 'data') return setPrazoLivre({ tipo: 'data', texto: f.ate ? curto(f.ate) : '' });
    setPrazoLivre(null);
    mudar({ ate: fimDoPrazo(f.inicio, Number(v)) });
  };
  const escreverPrazo = (texto: string) => {
    if (!prazoLivre) return;
    setPrazoLivre({ ...prazoLivre, texto });
    if (prazoLivre.tipo === 'dias') {
      const n = parseInt(texto, 10);
      if (n >= 1 && n <= 365) mudar({ ate: fimDoPrazo(f.inicio, n) });
    } else {
      const d = lerData(texto, f.inicio);
      if (d) mudar({ ate: d });
    }
  };

  const gravar = () => {
    const e = errosDoRemedio(f);
    if (prazoLivre?.tipo === 'dias' && !(parseInt(prazoLivre.texto, 10) >= 1 && parseInt(prazoLivre.texto, 10) <= 365)) e.ate = 'Escreva de 1 a 365 dias.';
    if (prazoLivre?.tipo === 'data' && !lerData(prazoLivre.texto, f.inicio)) e.ate = 'Escreva a data assim: 25/12.';
    setErros(e);
    if (Object.keys(e).length) return false;
    if (hs.length && g) {
      const desfazer = salvar(hs, f, g);
      if (desfazer) aviso(`${f.nome.trim()} salvo`, { desfazer });
      return true;
    }
    const r = criar(f);
    if (!r) return false;
    aviso(`${f.nome.trim()}: ${r.n === 1 ? '1 horário' : `${r.n} horários`}, ${textoDoPrazo(f.ate, hoje).toLowerCase()}`, { desfazer: r.desfazer });
    return true;
  };
  const fechar = () => (hs.length ? gravar() && aoFechar() : aoFechar());
  const comoTexto = textoComoTomar(f.como);

  return (
    <Janela aberta titulo={hs.length ? hs[0].title : 'Novo remédio'} aoFechar={fechar} aoSalvar={hs.length ? fechar : undefined}>
      <Campo rotulo="Remédio" value={f.nome} onChangeText={v => mudar({ nome: v })} placeholder="Amoxicilina 500 mg" maxLength={80} erro={erros.nome} />
      <Campo rotulo="Dose" value={f.dose} onChangeText={v => mudar({ dose: v })} placeholder="1 comprimido, 10 gotas, 5 ml" maxLength={40} />

      <Rotulo>Quando toma</Rotulo>
      <Segmentado<Modo> rotulo="Quando toma" opcoes={MODOS} valor={f.modo} aoMudar={v => mudar({ modo: v })} />
      {f.modo === 'w' ? (
        <>
          <View className="h-3" />
          <Fichas rotulo="Dias da semana" opcoes={DIAS_FICHAS} valores={f.semana} aoTocar={d => mudar({ semana: alternar(f.semana, d) })} />
          <Erro frase={erros.semana} />
        </>
      ) : f.modo === 'n' ? (
        <>
          <View className="h-3" />
          <Fichas<number | 'x'>
            rotulo="A cada quantos dias"
            opcoes={[...CADA, ['x', 'Outro']]}
            valor={cadaLivre ? 'x' : f.cada}
            aoTocar={v => (v === 'x' ? setCadaLivre(true) : (setCadaLivre(false), mudar({ cada: v })))}
          />
          {cadaLivre ? (
            <View className="mt-3">
              <Campo rotulo="A cada quantos dias" value={f.cada ? String(f.cada) : ''} onChangeText={v => mudar({ cada: parseInt(v, 10) || 0 })} keyboardType="number-pad" placeholder="21" maxLength={2} autoFocus erro={erros.cada} />
            </View>
          ) : null}
        </>
      ) : null}

      <View className="h-5" />
      <Rotulo>Horários</Rotulo>
      <Fichas rotulo="Atalhos de horário" opcoes={INTERVALOS} valor={intervaloDe(f.horarios.map(x => x.h))} aoTocar={intervalo} />
      <View className="h-3" />
      <Grupo nota={f.horarios.length > 1 ? 'Dose diferente num horário? Escreva só nele; vazio é a dose de sempre.' : undefined} junto>
        {f.horarios.map((x, i) => (
          <View key={i} className="flex-row items-center gap-2 py-1 pl-4 pr-1">
            <View className="w-28">
              <Campo
                rotulo={`${i + 1}º horário`}
                value={x.h}
                onChangeText={v => mudarHorario(i, { h: v })}
                mascara="hora"
                placeholder="--:--"
              />
            </View>
            <View className="flex-1">
              <Campo rotulo="Dose" value={x.d} onChangeText={v => mudarHorario(i, { d: v })} placeholder={f.dose.trim() || 'A de sempre'} maxLength={40} />
            </View>
            {f.horarios.length > 1 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Tirar o horário ${x.h}`}
                onPress={() => mudar({ horarios: f.horarios.filter((_, j) => j !== i) })}
                className="min-h-toque min-w-toque items-center justify-center">
                <Icone icone={X} tamanho={18} cor="muted-foreground" />
              </Pressable>
            ) : null}
          </View>
        ))}
        {f.horarios.length < MAX_HORARIOS ? (
          <Linha icone={Plus} titulo="Outro horário" aoTocar={() => mudar({ horarios: [...f.horarios, { h: proximoHorario(f.horarios.map(y => y.h)), d: '' }] })} />
        ) : null}
      </Grupo>
      <Erro frase={erros.horarios} />

      <Grupo>
        <Escolha
          titulo="Até quando"
          icone={CalendarRange}
          opcoes={opcoesDoPrazo}
          mostra={prazoLivre ? (prazoLivre.tipo === 'dias' ? 'Outro número de dias' : 'Até uma data') : naLista ? undefined : textoDoPrazo(f.ate, hoje)}
          valor={valorDoPrazo}
          aoEscolher={escolherPrazo}
          aberta={aberta === 'prazo'}
          aoAbrir={() => abrir('prazo')}
        />
      </Grupo>
      {prazoLivre ? (
        <View className="mt-3">
          <Campo
            rotulo={prazoLivre.tipo === 'dias' ? 'Quantos dias de tratamento' : 'Último dia'}
            value={prazoLivre.texto}
            onChangeText={escreverPrazo}
            keyboardType="number-pad"
            mascara={prazoLivre.tipo === 'data' ? 'data' : undefined}
            placeholder={prazoLivre.tipo === 'dias' ? '21' : '25/12'}
            maxLength={prazoLivre.tipo === 'dias' ? 3 : undefined}
            autoFocus
            dica={f.ate && !erros.ate ? `Último dia: ${diaFalado(f.ate, hoje)}, ${curto(f.ate)}` : undefined}
            erro={erros.ate}
          />
        </View>
      ) : (
        <Erro frase={erros.ate} />
      )}

      {/* Quem vê à vista, fora do Mais opções (Gus, 06/12/2026) */}
      {junto ? (
        <>
          <View className="h-3" />
          <Grupo>
            <QuemVe soEu={f.soEu} aoMudar={v => mudar({ soEu: v })} aberta={aberta === 've'} aoAbrir={() => abrir('ve')} />
          </Grupo>
        </>
      ) : null}
      {/* o que nem todo remédio usa (projeto de UX, Gus 12/11) */}
      <View className="h-3" />
      <MaisOpcoes
        resumo="Como tomar, começo e aviso"
        valor={
          [comoTexto, f.inicio !== hoje ? `Começa ${diaFalado(f.inicio, hoje)}` : '', f.aviso !== 0 ? `Aviso: ${textoDoAviso(f.aviso).toLowerCase()}` : '']
            .filter(Boolean)
            .join(' · ') || undefined
        }
        /* fechado também ao mudar o remédio (DEC-M-116): o que foi escolhido aparece à direita */
        aberta={false}>
        <Grupo>
          <Escolha
            titulo="Como tomar"
            icone={Utensils}
            opcoes={COMO_TOMAR}
            valor={f.como}
            aoEscolher={v => (mudar({ como: v }), setAberta(null))}
            aberta={aberta === 'como'}
            aoAbrir={() => abrir('como')}
          />
          <Escolha
            titulo="Começa"
            icone={CalendarClock}
            opcoes={[0, 1, 2].map(n => [somarDias(hoje, n), n ? `${diaFalado(somarDias(hoje, n), hoje)}, ${curto(somarDias(hoje, n))}` : 'Hoje'] as [string, string])}
            mostra={f.inicio === hoje ? 'Hoje' : `${diaFalado(f.inicio, hoje)}, ${curto(f.inicio)}`}
            valor={f.inicio}
            aoEscolher={v => (mudar({ inicio: v, ate: f.ate ? fimDoPrazo(v, dias) : '' }), setAberta(null))}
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
        </Grupo>
      </MaisOpcoes>
      <View className="h-6" />
      <Botao titulo={hs.length ? 'Salvar' : 'Adicionar remédio'} onPress={() => gravar() && aoFechar()} />
      {hs.some(t => t.status === 'open') ? (
        <Botao
          titulo="Parar tratamento"
          tipo="contorno"
          className="mt-2"
          onPress={() => {
            aoFechar();
            aviso(`Tratamento de ${hs[0].title} parado. As doses tomadas ficam salvas.`, { desfazer: parar(hs) });
          }}
        />
      ) : null}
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
      ) : (
        <Texto estilo="detalhe" tom="suave" className="mt-3 px-2 text-center">
          Cada horário aparece no Hoje e avisa na hora.
        </Texto>
      )}
    </Janela>
  );
}
