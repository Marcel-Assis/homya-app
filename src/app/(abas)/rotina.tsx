/* A página Rotina (Gus 16/11: saiu do menu e abre pela Linha do tempo do Hoje): no alto os próximos 14 dias (tocar escolhe o
   dia); logo abaixo, o dia escolhido inteiro, do acordar ao dormir, com os blocos e o que o app já põe nele sozinho (a tarefa, o
   compromisso e a conta com hora caem no bloco da hora deles); "Mudar este dia" muda só ele. Depois, um cartão por tipo de dia
   (abre o modelo) e, no fim, "Personalizar esta tela" (os dias da rotina, o aviso antes de dormir, as rotinas antigas). Sem rotina, a página
   explica em três linhas e abre o Montar em etapas. O Hoje continua com o agora e o depois. */
import { useState } from 'react';
import { Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';

import { Botao, Capa, Cartao, CartaoNovo, Cartoes, Divisoria, Grupo, Linha, Texto, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { cn } from '@/lib/cn';
import { curto, DIAS_SEMANA, deYmd, hojeStr } from '@/lib/datas';
import { useGravarRotina, useRotina } from '@/dados/rotina';
import { useDados } from '@/dados/dados';
import { LinhaDoTempo, type DoApp } from '@/components/rotina/LinhaDoTempo';
import { PersonalizarTela } from '@/components/comum/Personalizar';
import { detalheDoTipo } from '@/components/rotina/PersonalizarRotina';
import {
  diasDaEscala,
  alternaOsDias,
  horaCurta,
  limitesDoTipo,
  linhaDoDia,
  type Bloco,
  LIVRE,
  minDe,
  novoIdLocal,
  tipoDoDia,
  tiposAtivos,
  type TipoDia,
} from '@/dados/regras/rotina';
import { iconeDoDia } from '@/components/rotina/icones';
import { JanelaPlanoPessoal } from '@/components/rotina/JanelaPlanoPessoal';
import { useSessao } from '@/dados/sessao';
import { MontarRotina } from '@/components/rotina/MontarRotina';
import { JanelaMudarDia } from '@/components/rotina/JanelaMudarDia';
import { useComoFunciona, PreviaDaSecao } from '@/components/previas/Previas';

/* o nome do tipo na ficha do dia: inteiro até 7 letras (Folga, Meu dia), senão as 4 primeiras e um ponto (Trab.) */
const SIGLA = (t: { id: string; nome: string }) => (t.id === LIVRE ? 'Livre' : t.nome.length <= 7 ? t.nome : `${t.nome.slice(0, 4).trim()}.`);

export default function PaginaRotina() {
  const router = useRouter();
  const {sessao}=useSessao();
  const [programas,setProgramas]=useState(false);
  const { cfg } = useRotina();
  const { gravar } = useGravarRotina();
  const aviso = useAviso();
  const [montar, setMontar] = useState<'nova' | 'escala' | null>(null);
  const [dia, setDia] = useState<string | null>(null);
  const comoFunciona = useComoFunciona('rotina');
  const hoje = hojeStr();
  const { dados, eu } = useDados();
  const [sel, setSel] = useState(hoje);

  const abrirTipo = (id: string) => router.navigate({ pathname: '/rotina/[tipo]', params: { tipo: id } });

  const entradaProgramas=sessao?.user.id?<><Grupo rotulo="Programas"><Linha titulo="Meus programas e modelos" detalhe="Atividades, registros e evolução" aoTocar={()=>setProgramas(true)}/></Grupo><JanelaPlanoPessoal aberta={programas} aoFechar={()=>setProgramas(false)}/></>:null;

  if (!cfg)
    return (
      <Tela titulo="Rotina" ajuda={comoFunciona.abrir} voltar={['Hoje', '/']} aba="index">
        {entradaProgramas}
        <Capa rotulo="Meus horários" className="mb-6">
          <Texto estilo="titulo" className="font-regular">
            Monte o seu dia, do acordar ao dormir
          </Texto>
          <Texto estilo="detalhe" tom="suave" className="mt-2">
            Diga a hora de acordar, a de dormir e o que fazer no dia. O Hoje mostra o que vem agora, o que vem depois e a hora de dormir. Se os seus dias se alternam, dá para ter um modelo para cada um.
          </Texto>
          <Botao titulo="Montar a rotina" className="mt-4" onPress={() => setMontar('nova')} />
        </Capa>
        <Grupo rotulo="Imprevistos">
          <Linha titulo="Mude só um dia, sem mexer no resto" detalhe="Um dia diferente, um atraso, um dia livre" />
          <Linha titulo="Atrasou? O resto do dia anda junto" detalhe="E a hora de dormir fica" />
        </Grupo>
        <MontarRotina aberta={montar != null} modo="nova" aoFechar={() => setMontar(null)} />
        <PreviaDaSecao secao="rotina" controle={comoFunciona} acao={() => setMontar('nova')} />
      </Tela>
    );

  const alterna = alternaOsDias(cfg, hoje);
  const dias = diasDaEscala(cfg, hoje, 14);
  const mudados = dias.filter(d => d.mudou);
  const ativos = tiposAtivos(cfg);
  const futura = cfg.escalas.find(e => e.desde > hoje);

  const tipoSel = tipoDoDia(cfg, sel);
  /* o que o app já põe no dia escolhido, com hora: as suas tarefas, os compromissos e as contas que vencem */
  const doApp: DoApp[] = [
    ...dados.tarefas
      .filter(x => x.status === 'open' && x.due_date === sel && x.due_time && (!x.assigned_to || x.assigned_to === eu))
      .map(x => ({ id: x.id, s: minDe(x.due_time) ?? 0, t: x.title, k: 'tarefa' as const })),
    ...dados.compromissos.filter(e => e.on_day === sel && e.at_time).map(e => ({ id: e.id, s: minDe(e.at_time) ?? 0, t: e.title, k: 'compromisso' as const })),
  ];
  const nomeDoLigado = (b: Bloco) => {
    const l = b.liga;
    if (!l) return null;
    if (l.k === 'mercado') return 'Lista do mercado';
    if (l.k === 'habito') return dados.habitos.find(g => g.id === l.id)?.title ?? null;
    return dados.tarefas.find(x => x.id === l.id)?.title ?? null;
  };

  const novoTipo = () => {
    const t: TipoDia = {
      id: novoIdLocal(),
      nome: 'Novo dia',
      icone: 'casa',
      blocos: [
        { id: novoIdLocal(), t: 'Acordar', papel: 'acordar', h: '08:00' },
        { id: novoIdLocal(), t: 'Antes de dormir', papel: 'antes', antes: 45, itens: [] },
        { id: novoIdLocal(), t: 'Dormir', papel: 'dormir', h: '23:00' },
      ],
    };
    const volta = gravar({ ...cfg, tipos: [...cfg.tipos, t] });
    aviso('Novo tipo de dia criado. Ele entra nos dias em Personalizar esta tela › Dias da rotina, ou ao mudar um dia.', { desfazer: volta });
    abrirTipo(t.id);
  };

  const numeroDoTipo = (t: TipoDia) => {
    const turno = t.blocos.find(b => b.papel === 'turno');
    const ini = minDe(turno?.h);
    if (turno && ini != null) return { numero: horaCurta(ini), unidade: ` às ${horaCurta(ini + (turno.dur || 0))}` };
    return { numero: horaCurta(limitesDoTipo(t).acordar), unidade: ' acordar' };
  };

  return (
    <Tela titulo="Rotina" ajuda={comoFunciona.abrir} voltar={['Hoje', '/']} aba="index">
      {/* a capa só com os dias (Gus 13/11: a rotina não pressupõe trabalho; o nome da escala mora em Personalizar › Rotina › Dias da rotina) */}
      {entradaProgramas}
      <Capa rotulo="Seus próximos dias" className="mb-6">
        {/* os próximos 14 dias, numa linha que rola; tocar num dia mostra ele inteiro logo abaixo */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5 mt-1" contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
          {dias.map(d => {
            const t = d.tipo;
            const trab = !!t && t.blocos.some(b => b.papel === 'turno');
            return (
              <Pressable
                key={d.dia}
                accessibilityRole="button"
                accessibilityLabel={`${d.dia === hoje ? 'Hoje, ' : ''}${DIAS_SEMANA[deYmd(d.dia).getDay()]} ${curto(d.dia)}: ${t?.nome ?? 'sem tipo'}${d.mudou ? ', mudado' : ''}. Ver este dia`}
                accessibilityState={{ selected: d.dia === sel }}
                onPress={() => setSel(d.dia)}
                className={cn(
                  'h-[72px] w-[56px] items-center justify-center rounded-[20px] active:opacity-70',
                  d.mudou ? 'border-[1.5px] border-dashed border-input' : trab ? 'bg-secondary' : 'bg-muted',
                  d.dia === sel && 'border-2 border-primary',
                )}>
                <Texto estilo="detalhe" tom="suave" className="text-micro">
                  {DIAS_SEMANA[deYmd(d.dia).getDay()].slice(0, 3)}
                </Texto>
                <Texto className="font-semi">{deYmd(d.dia).getDate()}</Texto>
                <Texto estilo="detalhe" numberOfLines={1} className={cn('text-micro font-semi uppercase', trab ? 'text-secondary-foreground' : 'text-muted-foreground')}>
                  {t ? (alterna || d.mudou ? SIGLA(t) : '') : '—'}
                </Texto>
              </Pressable>
            );
          })}
        </ScrollView>
        <Texto estilo="detalhe" tom="suave" className="mt-3">
          {mudados.length
            ? `${mudados.length === 1 ? `${curto(mudados[0].dia)} mudou` : `${mudados.length} dias mudaram`} só uma vez. Os outros dias seguem iguais.`
            : futura
              ? `A rotina nova começa em ${curto(futura.desde)}.`
              : 'Toque num dia para ver como ele fica.'}
        </Texto>
      </Capa>

      {/* o dia escolhido, inteiro */}
      {/* o nome do tipo vai no título só para quem alterna os dias (Gus 13/11: a rotina não pressupõe trabalho) */}
      <Divisoria
        titulo={`${sel === hoje ? 'Hoje' : `${DIAS_SEMANA[deYmd(sel).getDay()]} ${curto(sel)}`}${tipoSel && (alterna || tipoSel.id === LIVRE) ? ` · ${tipoSel.id === LIVRE ? 'Livre' : tipoSel.nome}` : ''}`}
        acao={{ titulo: 'Mudar este dia', aoTocar: () => setDia(sel) }}
      />
      {tipoSel && tipoSel.id !== LIVRE ? (
        <LinhaDoTempo
          linha={linhaDoDia(tipoSel, cfg.atrasos?.[sel])}
          iconeDoTipo={tipoSel.icone}
          acordar={limitesDoTipo(tipoSel).acordar}
          nomeDoLigado={nomeDoLigado}
          doApp={doApp}
          aoTocar={() => abrirTipo(tipoSel.id)}
        />
      ) : (
        <Texto estilo="detalhe" tom="suave" className="mb-6 px-4">
          {tipoSel ? 'Dia livre: sem rotina neste dia.' : 'Este dia ainda não tem rotina. Toque em Mudar este dia para escolher um.'}
        </Texto>
      )}

      <Divisoria titulo="Seus dias" />
      <Cartoes>
        {ativos.map(t => (
          <Cartao key={t.id} nome={t.nome} icone={iconeDoDia(t.icone)} {...numeroDoTipo(t)} detalhe={detalheDoTipo(t)} aoTocar={() => abrirTipo(t.id)} aria={`${t.nome}: abrir o dia`} />
        ))}
        <CartaoNovo titulo="Novo tipo de dia" aoTocar={novoTipo} largo={ativos.length % 2 === 0} />
      </Cartoes>

      <PersonalizarTela secao="rotina" />

      <MontarRotina aberta={montar != null} modo={montar ?? 'nova'} aoFechar={() => setMontar(null)} />
      <JanelaMudarDia aberta={dia != null} dia={dia} aoFechar={() => setDia(null)} />
      <PreviaDaSecao secao="rotina" controle={comoFunciona} acao={() => setMontar('nova')} />
    </Tela>
  );
}
