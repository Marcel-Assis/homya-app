/* Lista agrupada, como nos Ajustes do iPhone: rótulo em maiúsculas acima, o grupo, uma nota pequena embaixo.
   Caixa preta (ou branca) com borda fina e cantos de 18 px, como na Ticto. Linha que abre algo tem ›; o valor escolhido fica em cinza à direita. Ícone em tom sobre tom (fundo secondary). */
import { Children, Fragment, isValidElement, useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Check, ChevronRight, Eye, type LucideIcon } from 'lucide-react-native';

import { cn } from '@/lib/cn';
import { FONTE, type Cor } from '@/tema/tokens';
import { useSeda } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';
import { FioDoAlto } from './Brilho';
import { Icone } from './Icone';
import { MOV, SetaQueGira } from './Movimento';
import { CartaoVidro } from './Seda';
import { ChaveSeda } from './SedaLista';
import { Texto } from './Texto';

/* brilho: a linha de degradê no alto (FioDoAlto), só no grupo que mostra número ou gráfico, nunca numa lista */
/* acao: um texto que se toca à direita do rótulo ("Ordenar", no título da primeira seção da lista de compras) */
/* semIcone: as linhas não têm ícone, então o fio começa no nome, junto da margem (varredura, Gus 04/12: o fio recuado ficava desalinhado) */
export function Grupo({ rotulo, nota, children, className, brilho, acao, junto, semIcone }: { rotulo?: string; nota?: string; children: ReactNode; className?: string; brilho?: boolean | 'quente'; acao?: { titulo: string; aoTocar: () => void; rotulo?: string; icone?: LucideIcon }; junto?: boolean; semIcone?: boolean }) {
  const filhos = Children.toArray(children).filter(Boolean);
  /* menu num cartão só (curadoria de espaço, Gus 01/11): quando todas as linhas são de menu (Linha, LinhaChave, Escolha), o grupo
     vira um cartão com o fio entre elas, como nos Ajustes do iPhone; o que se marca (LinhaItem) continua em pílulas soltas */
  const menu = junto ?? filhos.length > 1;
  return (
    <View className={cn('mb-6', className)}>
      {rotulo ? <Divisoria titulo={rotulo} /> : null}
      {/* Suave (Gus, 01/11): cada linha numa pílula cinza-clara, com 8 px entre elas; `junto` (proposta da curadoria de espaço):
         as linhas de um menu num cartão só, com o fio começando no nome, como nos Ajustes do iPhone */}
      {menu ? (
        <View className="gap-2">
          {pedacos(filhos).map((p, k) =>
            p.secao ? (
              <Fragment key={k}>{p.secao}</Fragment>
            ) : (
              /* o mesmo vidro dos cartões das abas (pente fino de consistência, Gus 13/12/2026) */
              <CartaoVidro key={k} semRecuo>
                {p.linhas.map((f, i) => (
                  <Fragment key={i}>
                    {i ? <View className={cn(semIcone ? 'ml-4' : 'ml-16', 'h-px bg-border')} /> : null}
                    {f}
                  </Fragment>
                ))}
              </CartaoVidro>
            ),
          )}
        </View>
      ) : (
        <View className="gap-2">
          {brilho ? <FioDoAlto quente={brilho === 'quente'} /> : null}
          {filhos.map((f, i) =>
            ehSecao(f) ? (
              <Fragment key={i}>{f}</Fragment>
            ) : (
              <CartaoVidro key={i} semRecuo solido>
                {f}
              </CartaoVidro>
            ),
          )}
        </View>
      )}
      {acao ? <AcaoNoPe {...acao} /> : null}
      {nota ? (
        <Texto estilo="detalhe" tom="suave" className="mt-2 px-4">
          {nota}
        </Texto>
      ) : null}
    </View>
  );
}

/* uma seção dentro do grupo (a lista de compras pelos corredores): uma faixa fina com o nome, em vez de um cartão por seção,
   para a lista caber numa tela (curadoria de 26/10: 11 itens viravam 8 cartões) */
export function SecaoDoGrupo({ titulo }: { titulo: string }) {
  return <Divisoria titulo={titulo} className="mb-0 mt-1 min-h-0" />;
}

/* a divisória com o nome no meio, entre dois fios (Suave, Gus 01/11), em maiúsculas como na Rotina flexível (Gus 12/11): separa os blocos de uma lista ("Agora", "Da casa") */
/* o título de seção: à esquerda, no tamanho e no tom das telas Seda (SecaoSeda), com a ação à direita em texto suave
   (varredura, Gus 04/12: antes ficava centrado entre dois fios, diferente das telas novas) */
export function Divisoria({ titulo, acao, className }: { titulo: string; acao?: { titulo: string; aoTocar: () => void; rotulo?: string; icone?: LucideIcon }; className?: string }) {
  const { cores } = useSeda();
  return (
    <View accessibilityRole="header" className={cn('mb-2 min-h-[28px] flex-row items-center gap-3 px-1', className)}>
      <Text numberOfLines={1} style={{ flex: 1, fontSize: tam(18), fontFamily: FONTE.media, color: cores.texto }}>
        {titulo}
      </Text>
      {acao ? (
        <Pressable accessibilityRole="button" accessibilityLabel={acao.rotulo ?? acao.titulo} onPress={acao.aoTocar} hitSlop={8} className="-my-2 min-h-toque justify-center">
          {acao.icone ? (
            <Icone icone={acao.icone} tamanho={16} cor="muted-foreground" />
          ) : (
            <Text style={{ fontSize: tam(14), fontFamily: FONTE.regular, color: cores['texto-suave'] }}>{acao.titulo}</Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}
/* a ação de um bloco no pé dele (Gus 02/11: ao lado do título, ela tirava o nome do meio): um texto no centro, na cor do texto (sem cor, Gus 13/12/2026) */
export function AcaoNoPe({ titulo, aoTocar, rotulo, icone }: { titulo: string; aoTocar: () => void; rotulo?: string; icone?: LucideIcon }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={rotulo ?? titulo} onPress={aoTocar} className="mt-1 min-h-toque flex-row items-center justify-center gap-1.5 active:opacity-70">
      {icone ? <Icone icone={icone} tamanho={16} cor="destaque" /> : null}
      <Texto estilo="detalhe" tom="destaque" className="font-media">
        {titulo}
      </Texto>
    </Pressable>
  );
}
/* as linhas do grupo em cartões, um entre cada seção (a lista de compras pelos corredores) */
function pedacos(filhos: ReactNode[]) {
  const out: { secao?: ReactNode; linhas: ReactNode[] }[] = [];
  for (const f of filhos) {
    if (ehSecao(f)) out.push({ secao: f, linhas: [] });
    else if (out.length && !out[out.length - 1].secao) out[out.length - 1].linhas.push(f);
    else out.push({ linhas: [f] });
  }
  return out;
}

function ehSecao(f: ReactNode) {
  return isValidElement(f) && f.type === SecaoDoGrupo;
}

/* o lugar do que vem antes do nome (ícone, foto, número): 44 px a partir de 8 px da borda, como o círculo da LinhaItem.
   Assim o centro do ícone (30 px) e o começo do nome (64 px) ficam iguais em toda linha de um cartão, com ou sem círculo,
   e o fio entre as linhas (ml-16) começa junto do nome, como nos Ajustes do iPhone. Vai numa linha com px-4 e gap-3. */
export function CaixaDoIcone({ children }: { children?: ReactNode }) {
  return <View className="-ml-2 w-11 items-center justify-center">{children}</View>;
}

/* o ícone da linha: só o traço, na cor da paleta, sem quadradinho atrás (o quadrado colorido era do app antigo) */
export function IconeTile({ icone, cor = 'destaque' }: { icone: LucideIcon; cor?: Cor }) {
  return (
    <CaixaDoIcone>
      <Icone icone={icone} tamanho={20} cor={cor} />
    </CaixaDoIcone>
  );
}

type LinhaProps = {
  titulo: string;
  icone?: LucideIcon;
  valor?: string;
  detalhe?: string;
  aoTocar?: () => void;
  perigo?: boolean;
  direita?: ReactNode;
  rotuloAcessivel?: string;
  /* a cor do assunto no ícone (COR_DO_ASSUNTO) */
  cor?: Cor;
};

export function Linha({ titulo, icone, valor, detalhe, aoTocar, perigo, direita, rotuloAcessivel, cor }: LinhaProps) {
  const conteudo = (
    <>
      {icone ? <IconeTile icone={icone} cor={perigo ? 'destructive' : cor} /> : null}
      <View className="flex-1">
        <Texto tom={perigo ? 'atrasado' : 'normal'} numberOfLines={2}>
          {titulo}
        </Texto>
        {detalhe ? (
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {detalhe}
          </Texto>
        ) : null}
      </View>
      {valor ? (
        <Texto estilo="detalhe" tom="suave" numberOfLines={1} className="max-w-[50%] shrink-0 text-right">
          {valor}
        </Texto>
      ) : null}
      {direita}
      {aoTocar && !perigo ? <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} /> : null}
    </>
  );
  const cls = 'min-h-toque flex-row items-center gap-3 px-4 py-3';
  if (!aoTocar) return <View className={cls}>{conteudo}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotuloAcessivel ?? [titulo, valor].filter(Boolean).join(', ')}
      onPress={aoTocar}
      className={cn(cls, 'active:bg-accent')}>
      {conteudo}
    </Pressable>
  );
}

/* ligar/desligar: a linha toda é o botão, a chave à direita (nunca dois botões Sim/Não) */
export function LinhaChave({ titulo, icone, ligado, aoMudar }: { titulo: string; icone?: LucideIcon; ligado: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: ligado }}
      accessibilityLabel={titulo}
      onPress={() => aoMudar(!ligado)}
      className="min-h-toque flex-row items-center gap-3 px-4 py-2">
      {icone ? <IconeTile icone={icone} /> : null}
      <Texto className="flex-1">{titulo}</Texto>
      {/* a chave da Homya Seda (Gus 04/12/2026, lote 2): pílula de contorno, invertida quando ligada, nunca verde; o toque é da linha toda */}
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <ChaveSeda ligado={ligado} aoMudar={aoMudar} rotulo={titulo} />
      </View>
    </Pressable>
  );
}

/* escolher numa lista agrupada, como nos Ajustes do iPhone (Gus 22/10): a linha mostra o nome e o valor; o toque abre as
   opções ali mesmo, uma por linha, com o ✓ na escolhida, e escolher fecha. A seta gira para baixo e as opções aparecem num fade curto. `extra` aparece embaixo das opções (a hora livre).
   `valores`: escolher várias (os cômodos da tarefa), com o ✓ em cada uma; quem chama decide se fecha. */
export function Escolha<T extends string | number>({
  titulo,
  icone,
  opcoes,
  valor,
  aoEscolher,
  aberta,
  aoAbrir,
  mostra,
  extra,
  extraLargo,
  valores,
  icones,
}: {
  titulo: string;
  icone?: LucideIcon;
  opcoes: [T, string][];
  /* o ícone de cada opção (os tipos de gasto e de conta, Gus 25/10): achar de olho; sem ícone, a opção fica alinhada ao nome */
  icones?: (v: T) => LucideIcon | null;
  valor: T | null;
  aoEscolher: (v: T) => void;
  aberta: boolean;
  aoAbrir: () => void;
  /* o que a linha mostra, quando não é o nome da opção (a hora livre, a lista da vez) */
  mostra?: string;
  extra?: ReactNode;
  /* o extra na largura toda da linha (o calendário e a grade de horas precisam de 44 px por toque) */
  extraLargo?: boolean;
  valores?: T[];
}) {
  const on = (v: T) => (valores ? valores.includes(v) : v === valor);
  const nome = mostra ?? opcoes.find(o => o[0] === valor)?.[1] ?? 'Escolher';
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: aberta }}
        accessibilityLabel={`${titulo}, ${nome}`}
        onPress={aoAbrir}
        className="min-h-toque flex-row items-center gap-3 px-4 py-3 active:bg-accent">
        {icone ? <IconeTile icone={icone} /> : null}
        <Texto className="flex-1" numberOfLines={1}>
          {titulo}
        </Texto>
        <Texto estilo="detalhe" tom={aberta ? 'destaque' : 'suave'} numberOfLines={1} className="max-w-[55%] shrink-0 text-right">
          {nome}
        </Texto>
        <SetaQueGira aberta={aberta} />
      </Pressable>
      {aberta ? (
        <Animated.View entering={FadeIn.duration(MOV.normal)} accessibilityRole={valores ? undefined : 'radiogroup'} accessibilityLabel={titulo}>
          {opcoes.map(([v, r]) => {
            const ic = icones?.(v);
            return (
            <View key={String(v)}>
              <View className="ml-16 h-px bg-border" />
              <Pressable
                accessibilityRole={valores ? 'checkbox' : 'radio'}
                accessibilityState={valores ? { checked: on(v) } : { selected: on(v) }}
                accessibilityLabel={r}
                onPress={() => aoEscolher(v)}
                className={cn('min-h-toque flex-row items-center pr-4 active:bg-accent', icones ? 'gap-3 pl-4' : 'pl-16')}>
                {icones ? ic ? <IconeTile icone={ic} /> : <CaixaDoIcone /> : null}
                <Texto className="flex-1" numberOfLines={1}>
                  {r}
                </Texto>
                {on(v) ? <Icone icone={Check} cor="primary" tamanho={18} /> : null}
              </Pressable>
            </View>
            );
          })}
          {extra ? <View className={extraLargo ? 'px-2 pb-3' : 'pb-3 pl-16 pr-4'}>{extra}</View> : null}
        </Animated.View>
      ) : null}
    </View>
  );
}

/* qual Escolha está aberta numa janela: uma por vez; tocar na aberta fecha */
export function useAberta(inicial: string | null = null) {
  const [aberta, setAberta] = useState<string | null>(inicial);
  return { aberta, abrir: (k: string) => setAberta(x => (x === k ? null : k)), fechar: () => setAberta(null), setAberta };
}

/* "Quem vê" em linha (A casa | Só eu, nessa ordem), dentro de um Grupo */
export function QuemVe({
  soEu,
  aoMudar,
  aberta,
  aoAbrir,
  titulo = 'Quem vê',
}: {
  soEu: boolean;
  aoMudar: (soEu: boolean) => void;
  aberta: boolean;
  aoAbrir: () => void;
  titulo?: string;
}) {
  return (
    <Escolha
      titulo={titulo}
      icone={Eye}
      opcoes={[
        ['casa', 'A casa'],
        ['eu', 'Só eu'],
      ]}
      valor={soEu ? 'eu' : 'casa'}
      aoEscolher={v => {
        aoMudar(v === 'eu');
        if (aberta) aoAbrir();
      }}
      aberta={aberta}
      aoAbrir={aoAbrir}
    />
  );
}

