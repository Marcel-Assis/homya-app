/* O Hoje como a Rotina (Gus 16/11): a capa Próxima (a próxima coisa do dia, quanto falta, o Feito ali mesmo e o que vem depois) e a
   linha do tempo do dia (a hora à esquerda, o ponto e o fio, e a linha de verdade de cada coisa, com o círculo para marcar). Com a
   rotina ligada, os blocos dela entram na mesma linha (acordar, trabalho, academia, dormir). As regras moram em
   regras/linhaDoTempo.ts; cada linha de item é a mesma do resto do Hoje (a função `linha` do index), para o remédio, a conta e a
   tarefa terem o mesmo jeito em todo lugar. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Bell, Check, ClipboardList, Timer, Hash, Ellipsis } from 'lucide-react-native';

import { Icone, LinhaItem, Texto, useAviso } from '@/components/ui';
import { cn } from '@/lib/cn';
import { duracaoTexto, horaCurta, type NaLinha } from '@/dados/regras/rotina';
import { agruparLinhaHoje, quandoFalta, semAHora, type NaLinhaDoHoje, type Proxima, type PlanoNaLinha } from '@/dados/regras/linhaDoTempo';
import { enviarOperacaoPlano, operacaoComparar, inversaComparar, operacaoPular, type OperacaoPular, type OperacaoComparar } from '@/dados/planosPessoais';
import type { ItemHoje } from '@/dados/regras/hoje';

const marcavel = (i: ItemHoje) => i.tipo === 'tarefa' || i.tipo === 'conta' || i.tipo === 'etapa' || i.tipo === 'refeicao' || (i.tipo === 'bloco' && i.dentro.length > 0);

/* a capa do alto: a próxima coisa do dia. Rótulo, quanto do dia já foi (3 de 8) e a barra fina no pé */
export function CapaProxima({
  p,
  agora,
  feitas,
  total,
  aoFeito,
  aoAbrir,
  avisoNaHora,
  vazio,
  plano,
  progressoPlano,
  aoPlano,
}: {
  plano?: PlanoNaLinha | null;
  progressoPlano?: { feitas:number; total:number };
  aoPlano?: (p:PlanoNaLinha)=>void;
  p: Proxima | null;
  agora: number;
  feitas: number;
  total: number;
  aoFeito: (i: ItemHoje) => void;
  aoAbrir: (i: ItemHoje) => void;
  /* o sino pequeno quando o aviso na hora vai tocar neste aparelho */
  avisoNaHora: boolean;
  vazio: ReactNode;
}) {
  const i = plano ? undefined : p?.i;
  const quando = i ? (p!.s != null ? `${horaCurta(p!.s)} · ${quandoFalta(p!.s, agora)}` : i.estado === 'atrasado' ? (i.detalhe[0] ?? 'venceu') : 'sem hora, quando der') : '';
  return (
    <View className="mb-6 rounded-[24px] border border-border bg-capa p-5">
      <View className="flex-row items-center justify-between gap-3">
        <Texto estilo="rotulo" tom="suave">
          {plano ? 'Próxima atividade' : i ? (p!.s != null && quandoFalta(p!.s, agora) === 'agora' ? 'Agora' : 'Próxima') : 'Seu dia'}
        </Texto>
        {total ? (
          <Texto estilo="detalhe" tom="suave">
            {feitas} de {total} feitas
          </Texto>
        ) : null}
      </View>
      {plano ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Abrir ${plano.titulo}`} onPress={()=>aoPlano?.(plano)} className="mt-2 min-h-toque active:opacity-70">
          <Texto estilo="titulo" className="font-semi">{plano.titulo}</Texto>
          <Texto estilo="detalhe" tom="suave">Programa · {plano.hora || 'A qualquer hora'}</Texto>
          <Texto estilo="detalhe" className="mt-2 text-primary">Abrir atividade</Texto>
        </Pressable>
      ) : i ? (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel={`Abrir ${i.titulo}`} onPress={() => aoAbrir(i)} className="mt-2 active:opacity-70">
            <Texto estilo="titulo" className="font-semi" numberOfLines={2}>
              {i.titulo}
            </Texto>
            <View className="mt-1 flex-row items-center gap-1.5">
              <Texto estilo="detalhe" className={cn(i.estado === 'atrasado' ? 'text-destructive' : 'text-muted-foreground')}>
                {quando}
              </Texto>
              {avisoNaHora && p!.s != null ? <Icone icone={Bell} tamanho={14} cor="muted-foreground" /> : null}
            </View>
          </Pressable>
          <View className="mt-4 flex-row items-center gap-3">
            {marcavel(i) ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={i.tipo === 'conta' ? `Pagar ${i.titulo}` : `Marcar ${i.titulo} como feita`}
                onPress={() => aoFeito(i)}
                className="min-h-toque flex-row items-center gap-2 rounded-full bg-primary px-5 active:opacity-80">
                <Icone icone={Check} tamanho={18} cor="primary-foreground" />
                <Texto estilo="botao" className="text-primary-foreground">
                  {i.tipo === 'conta' ? 'Paguei' : 'Feito'}
                </Texto>
              </Pressable>
            ) : null}
            {p!.depois ? (
              <Texto estilo="detalhe" tom="suave" className="flex-1" numberOfLines={2}>
                Depois: {p!.depois.t}, {horaCurta(p!.depois.s)}
              </Texto>
            ) : null}
          </View>
        </>
      ) : (
        vazio
      )}
      {progressoPlano?.total ? <Texto estilo="detalhe" tom="suave" className="mt-3">Plano pessoal · {progressoPlano.feitas} de {progressoPlano.total} atividades marcadas</Texto> : null}
      {total ? (
        <View className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View className="h-1.5 rounded-full bg-primary" style={{ width: `${Math.round((feitas / total) * 100)}%` }} />
        </View>
      ) : null}
    </View>
  );
}

/* o rótulo do bloco da rotina: "5h30", "7h às 19h" ou "6h10 · 50 min" */
const rotuloDoBloco = (b: NaLinha) => (b.papel === 'turno' ? `${horaCurta(b.s)} às ${horaCurta(b.e)}` : b.dur ? `${horaCurta(b.s)} · ${duracaoTexto(b.dur)}` : horaCurta(b.s));

/* Marcação direta só de atividades 'done'; RPC privada e retentativa idempotente. */
export function AcaoPlanoNaLinha({owner,p,aoAbrir,aoRegistrar,aoAdiar,detalhe}:{owner?:string;p:PlanoNaLinha;aoAbrir:()=>void;aoRegistrar?:()=>void;aoAdiar?:()=>void;detalhe:string[]}) {
  const aviso=useAviso();
  const [menu,setMenu]=useState(false);
  const [ocupado,setOcupado]=useState(false);
  const [pendente,setPendente]=useState<OperacaoComparar|OperacaoPular|null>(null);
  const [erro,setErro]=useState('');
  const [confirmado,setConfirmado]=useState<boolean|null>(null);
  const trava=useRef(false),vivo=useRef(true);
  useEffect(()=>{vivo.current=true;return()=>{vivo.current=false;};},[]);
  useEffect(()=>{if(confirmado===p.feito){setConfirmado(null);}},[confirmado,p.feito]);
  const feito=confirmado??p.feito;
  const agir=async(pular=false)=>{
    if(trava.current||!owner||!p.marcavel||!p.activityId||p.revision===undefined||!p.day){return;}
    trava.current=true;setOcupado(true);setErro('');
    const op=pendente??(pular?operacaoPular(owner,p.planId,p.revision,p.day,p.activityId,p.exceptionVersion??0,true):operacaoComparar(owner,p.planId,p.revision,'activity',{activity:p.activityId,day:p.day,done:!feito},feito));
    try{const r=await enviarOperacaoPlano(op);if(!vivo.current){return;}
      if(r.estado==='incerta'){setPendente(op);setErro(r.mensagem);return;}
      setPendente(null);
      if(r.estado==='recusada'){setErro(r.mensagem);return;}
      if('p_skipped' in op){setMenu(false);return;}
      setConfirmado((op.p_payload as {done:boolean}).done);
      const inversa=inversaComparar(op);
      if(inversa){
        const tentar=async()=>{const r=await enviarOperacaoPlano(inversa);if(r.estado==='incerta'){aviso('Sem confirmação. Repita a mesma operação.',{alt:['Repetir',()=>void tentar()]});}else{aviso(r.estado==='ok'?'Registro restaurado':r.mensagem);}};
        aviso('Registro confirmado',{desfazer:()=>void tentar()});
      }
    }finally{trava.current=false;if(vivo.current){setOcupado(false);}}
  };
  const podeMarcar=!!(owner&&p.marcavel&&p.activityId&&p.revision!==undefined&&p.day);
  const tocar=podeMarcar&&!ocupado?()=>void agir():undefined;
  return <View>
    <LinhaItem titulo={p.titulo} detalhe={p.metricId?[detalhe[0],p.valorRegistro??'Sem registro']:detalhe} feito={feito} riscado confirmarAntes
      icone={podeMarcar?undefined:p.modo==='minutes'?Timer:p.modo==='quantity'?Hash:ClipboardList}
      controle={<View className="flex-row items-center">
        {p.metricId&&aoRegistrar?<Pressable accessibilityRole="button" accessibilityLabel={`Registrar indicador de ${p.titulo}`} className="min-h-toque justify-center" onPress={aoRegistrar}><Texto estilo="detalhe" className="text-primary">{p.valorRegistro?'Editar':'Registrar'}</Texto></Pressable>:null}
        {aoAdiar&&!feito?<Pressable accessibilityRole="button" accessibilityState={{expanded:menu}} accessibilityLabel={'Mais ações de '+p.titulo} className="h-11 w-11 items-center justify-center" onPress={()=>setMenu(v=>!v)}><Icone icone={Ellipsis} tamanho={20} cor="muted-foreground"/></Pressable>:null}
      </View>}
      aoConcluir={tocar} aoDesmarcar={tocar} rotuloConcluir={pendente?`Repetir operação: ${p.titulo}`:feito?`Desmarcar ${p.titulo}`:`Concluir ${p.titulo}`} aoTocar={aoAbrir} rotuloTocar={`Abrir atividade do plano: ${p.titulo}`}/>
    {aoAdiar&&!feito&&menu?<View className="flex-row flex-wrap gap-4 px-4 pb-1">
      <Pressable accessibilityRole="button" className="min-h-toque justify-center" disabled={ocupado||!!pendente} onPress={()=>{setMenu(false);aoAdiar();}}><Texto estilo="detalhe" className="text-primary">Adiar hoje</Texto></Pressable>
      {podeMarcar&&!feito?<Pressable accessibilityRole="button" className="min-h-toque justify-center" disabled={ocupado||!!pendente} onPress={()=>void agir(true)}><Texto estilo="detalhe" className="text-primary">Pular hoje</Texto></Pressable>:null}
      <Pressable accessibilityRole="button" className="min-h-toque justify-center" onPress={()=>{setMenu(false);aoAbrir();}}><Texto estilo="detalhe" className="text-primary">Ver detalhes</Texto></Pressable>
    </View>:null}
    {confirmado!==null&&!ocupado&&!pendente&&!erro?<Texto estilo="detalhe" tom="suave" accessibilityLiveRegion="polite" className="px-4 pb-2">{feito?'Registro confirmado. Toque no círculo para desmarcar.':'Marcação removida.'}</Texto>:null}
    {ocupado||erro?<Texto className="pb-2 pl-16 pr-4" estilo="detalhe" tom={erro?'atencao':'suave'} accessibilityLiveRegion="polite">{ocupado?'Registrando…':pendente?`${erro} · Toque no círculo para repetir a operação anterior.`:erro}</Texto>:null}
  </View>;
}

/* a linha do tempo do dia (Gus 16/11, forma B): o fio fino com os pontos à esquerda e, em cada coisa, a hora como rótulo logo acima
   ("11h · em 20 min"), com o cartão na largura toda; os nomes ficam todos na mesma coluna. O bloco da rotina é só o rótulo e o nome,
   mais leve; o agora é um ponto com halo e a pílula "Agora · 10h40". noAgora: o que não tem hora e o que venceu, logo abaixo do agora,
   na largura toda (dá para fazer já) */
export function LinhaDoTempoDoHoje({
  L,
  linha,
  aoBloco,
  aoPlano,
  ownerPlano,
  agora,
  noAgora,
  doAgora,
  aoPosicionarAgora,
}: {
  L: NaLinhaDoHoje[];
  linha: (i: ItemHoje) => ReactNode;
  aoBloco: (b: NaLinha) => void;
  aoPlano?: (p: PlanoNaLinha,registrar?:boolean|'adiar') => void;
  ownerPlano?:string;
  agora: number;
  noAgora?: ReactNode;
  doAgora?: string;
  aoPosicionarAgora?: (y:number)=>void;
}) {
  const grupos=agruparLinhaHoje(L);
  const inicio=useRef(0);
  const posAgora=useRef(0);
  return (
    <View className="mb-6" onLayout={e=>{inicio.current=e.nativeEvent.layout.y;aoPosicionarAgora?.(inicio.current+posAgora.current);}}>
      {grupos.map((grupo, k) => {
        const x=grupo[0];
        const ultimo = k === grupos.length - 1;
        /* o fio: o pedaço de cima (some no primeiro), o ponto e o pedaço de baixo (some no último) */
        const fio = (ponto: ReactNode, alto = 'h-[7px]') => (
          <View className="w-3.5 items-center">
            <View className={cn('w-0.5', alto, k === 0 ? 'bg-transparent' : 'bg-border')} />
            {ponto}
            <View className={cn('w-0.5 flex-1', ultimo && !(x.k === 'agora' && noAgora) ? 'bg-transparent' : 'bg-border')} />
          </View>
        );
        if (x.k === 'agora')
          return (
            <View key="agora" onLayout={e=>{posAgora.current=e.nativeEvent.layout.y;aoPosicionarAgora?.(inicio.current+posAgora.current);}}>
              <View className="flex-row gap-3" accessibilityLabel={`Agora, ${horaCurta(x.s)}`}>
                {fio(
                  <View className="h-[18px] w-[18px] items-center justify-center rounded-full bg-secondary">
                    <View className="h-2.5 w-2.5 rounded-full bg-primary" />
                  </View>,
                  'h-[13px]',
                )}
                <View className="min-h-toque flex-1 flex-row items-center gap-3">
                  <View className="rounded-full bg-secondary px-3 py-1">
                    <Texto estilo="detalhe" className="font-semi text-secondary-foreground">
                      Agora · {horaCurta(x.s)}
                    </Texto>
                  </View>
                  {doAgora ? (
                    <Texto estilo="detalhe" tom="suave" className="flex-1" numberOfLines={1}>
                      {doAgora}
                    </Texto>
                  ) : null}
                </View>
              </View>
              {noAgora ? (
                /* na coluna dos cartões, com o fio ao lado: os nomes ficam todos alinhados (Gus 16/11) */
                <View className="flex-row gap-3">
                  <View className="w-3.5 items-center">{!ultimo ? <View className="w-0.5 flex-1 bg-border" /> : null}</View>
                  <View className="mb-2 mt-2 flex-1">{noAgora}</View>
                </View>
              ) : null}
            </View>
          );
        const forte = x.k === 'bloco' && (x.b.papel === 'acordar' || x.b.papel === 'dormir' || x.b.papel === 'turno');
        const ponto = (
          <View
            className={cn('h-3 w-3 rounded-full', x.k === 'item' ? 'border-2 border-primary bg-background' : forte ? 'bg-muted-foreground' : 'border-2 border-input bg-background')}
          />
        );
        if (x.k === 'item' || x.k === 'plano')
          return (
            <View key={`hora-${x.s}`} className="flex-row gap-3">
              {fio(ponto)}
              <View className="mb-3 flex-1">
                <Texto estilo="detalhe" tom="suave" className="mb-1">
                  <Texto estilo="detalhe" className="font-semi">{horaCurta(x.s)}</Texto>
                  {x.s > agora ? ` · ${quandoFalta(x.s, agora)}` : ''}
                </Texto>
                <View className="overflow-hidden rounded-[20px] bg-card">
                  {grupo.map(g=>g.k==='item'?<View key={g.i.id}>{linha(semAHora(g.i))}</View>:g.k==='plano'?<AcaoPlanoNaLinha key={`${ownerPlano}:${g.p.id}:${g.p.day}`} owner={ownerPlano} p={g.p} detalhe={['Programa',g.p.opcional?'Opcional':g.p.marcavel?'':'Abrir detalhes']} aoAbrir={()=>aoPlano?.(g.p)} aoRegistrar={()=>aoPlano?.(g.p,true)} aoAdiar={()=>aoPlano?.(g.p,'adiar')}/>:null)}
                </View>
              </View>
            </View>
          );
        return (
          <View key={`b-${x.b.id}`} className="flex-row gap-3">
            {fio(ponto)}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${x.b.t}, ${rotuloDoBloco(x.b)}. Abrir a rotina`}
              onPress={() => aoBloco(x.b)}
              className="mb-4 flex-1 active:opacity-70">
              <Texto estilo="detalhe" className="font-semi">
                {rotuloDoBloco(x.b)}
              </Texto>
              <Texto className="mt-0.5 text-muted-foreground" numberOfLines={1}>
                {x.b.t}
              </Texto>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
