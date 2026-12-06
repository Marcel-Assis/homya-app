/* Os widgets no Android (Glance pelo Expo UI, as peças do Jetpack Compose), na Homya Seda (Gus 05/12/2026). Como no iPhone, cada
   função com 'widget' roda separada do app: só as peças e a foto (fotos.ts), sem hooks nem nada de fora da função. O Android não diz o
   tamanho ao widget, então cada um tem um desenho só, que cabe no tamanho de partida (o do app.json) e corta o fim quando a pessoa o
   deixa menor. O widget inteiro é um botão: o toque vai com o endereço (target) e o app abre no lugar (plugins/widgets-abrem-o-app.js).
   Só algumas peças funcionam no widget (Box, Column, Row, Text, Spacer, Button, as barras de progresso): nada de degradê nem de desfoque,
   então o cartão é o sólido da Seda (superficie), sem a luz; a faixa da categoria é uma Box estreita pintada. */
import { Box, Button, Column, LinearProgressIndicator, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, paddingAll, width } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { FotoCompras, FotoDinheiro, FotoHabito, FotoHoje } from './fotos';

/* ---------- 1. Hoje: a agenda do dia ---------- */
const HojeW = (p: FotoHoje, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de pôr o widget) */
  if (!p || !p.cores || !p.segs) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const cat = (k: string) =>
    k === 'casa' ? c.casa : k === 'compras' ? c.compras : k === 'servicos' ? c.servicos : k === 'transporte' ? c.transporte : k === 'saude' ? c.saude : k === 'lazer' ? c.lazer : k === 'outros' ? c.outros : c.limpeza;
  /* o target leva o endereço; o resto do botão é só o fundo e o canto do widget */
  const alvo = { target: p.url } as object;
  const linhas = p.linhas.slice(0, 3);
  const mais = p.linhas.length - linhas.length + p.mais;
  return (
    <Button {...alvo} colors={{ containerColor: c.superficie }} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Column verticalArrangement={{ spacedBy: 6 }} modifiers={[fillMaxSize(), paddingAll(16)]}>
        <Row horizontalArrangement="spaceBetween" verticalAlignment="center" modifiers={[fillMaxWidth()]}>
          <Text color={c.texto} maxLines={1} style={{ fontSize: 15, fontWeight: '600' }}>{`Hoje · ${p.dia}`}</Text>
          <Text color={c.suave} maxLines={1} style={{ fontSize: 13 }}>{p.rotulo}</Text>
        </Row>
        {p.total ? <LinearProgressIndicator progress={p.feitas / p.total} color={c.marca} trackColor={c.barra} modifiers={[fillMaxWidth(), height(4)]} /> : null}
        {linhas.length ? (
          linhas.map((l, i) => (
            <Row key={`l${i}`} verticalAlignment="center" horizontalArrangement={{ spacedBy: 9 }} modifiers={[fillMaxWidth(), height(34)]}>
              <Text color={c.texto} maxLines={1} style={{ fontSize: 13, fontWeight: '600' }} modifiers={[width(44)]}>{l.dia || l.semana.replace('\n', ' ')}</Text>
              <Box modifiers={[width(3), height(26), cornerRadius(2), background(cat(l.cat))]} />
              <Column>
                <Text color={c.texto} maxLines={1} style={{ fontSize: 15, fontWeight: '500' }}>{l.t}</Text>
                {l.d ? <Text color={l.venceu ? c.erro : c.suave} maxLines={1} style={{ fontSize: 12 }}>{l.d}</Text> : null}
              </Column>
            </Row>
          ))
        ) : (
          <Column verticalArrangement={{ spacedBy: 2 }}>
            <Text color={c.texto} maxLines={1} style={{ fontSize: 15, fontWeight: '600' }}>{p.titulo}</Text>
            <Text color={c.suave} maxLines={2} style={{ fontSize: 13 }}>{p.linha}</Text>
          </Column>
        )}
        {mais > 0 ? <Text color={c.suave} maxLines={1} style={{ fontSize: 12 }}>{`e mais ${mais}`}</Text> : null}
      </Column>
    </Button>
  );
};

/* ---------- 2. Hábitos de hoje: até 3, cada um com a barra na cor da casa ---------- */
const HabitoW = (p: FotoHabito, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de pôr o widget) */
  if (!p || !p.cores) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const alvo = { target: p.url } as object;
  return (
    <Button {...alvo} colors={{ containerColor: c.superficie }} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Column verticalArrangement={{ spacedBy: 6 }} modifiers={[fillMaxSize(), paddingAll(16)]}>
        <Text color={c.texto} maxLines={1} style={{ fontSize: 15, fontWeight: '600' }}>Hábitos de hoje</Text>
        {p.outros.length ? (
          p.outros.map((o, i) => (
            <Column key={`h${i}`} verticalArrangement={{ spacedBy: 4 }} modifiers={[fillMaxWidth()]}>
              <Row horizontalArrangement="spaceBetween" modifiers={[fillMaxWidth()]}>
                <Text color={c.texto} maxLines={1} style={{ fontSize: 14 }}>{o.nome}</Text>
                <Text color={o.feito ? c.ok : c.suave} maxLines={1} style={{ fontSize: 12 }}>{o.texto}</Text>
              </Row>
              {o.feito ? null : <LinearProgressIndicator progress={o.pct} color={c.marca} trackColor={c.barra} modifiers={[fillMaxWidth(), height(4)]} />}
            </Column>
          ))
        ) : (
          <Text color={c.suave} maxLines={1} style={{ fontSize: 13 }}>Crie um hábito em Pessoal</Text>
        )}
      </Column>
    </Button>
  );
};

/* ---------- 3. Mercado: quantos itens, quanto deve dar e os primeiros ---------- */
const ComprasW = (p: FotoCompras, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de pôr o widget) */
  if (!p || !p.cores) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const alvo = { target: p.url } as object;
  const itens = p.itens.slice(0, 3);
  const mais = p.n - itens.length;
  return (
    <Button {...alvo} colors={{ containerColor: c.superficie }} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Column verticalArrangement={{ spacedBy: 4 }} modifiers={[fillMaxSize(), paddingAll(16)]}>
        <Text color={c.suave} maxLines={1} style={{ fontSize: 11, fontWeight: '600' }}>MERCADO</Text>
        <Text color={c.texto} maxLines={1} style={{ fontSize: 28, fontWeight: '600' }}>{`${p.n} ${p.n === 1 ? 'item' : 'itens'}`}</Text>
        {p.estimativa ? <Text color={c.suave} maxLines={1} style={{ fontSize: 13 }}>{p.estimativa}</Text> : null}
        {itens.length ? (
          itens.map((t, i) => (
            <Row key={`c${i}`} verticalAlignment="center" horizontalArrangement={{ spacedBy: 8 }}>
              <Box modifiers={[width(3), height(16), cornerRadius(2), background(c.compras)]} />
              <Text color={c.texto} maxLines={1} style={{ fontSize: 14 }}>{t}</Text>
            </Row>
          ))
        ) : (
          <Text color={c.suave} maxLines={2} style={{ fontSize: 13 }}>Nada para comprar. Toque para anotar.</Text>
        )}
        {mais > 0 ? <Text color={c.suave} maxLines={1} style={{ fontSize: 12 }}>{`e mais ${mais}`}</Text> : null}
      </Column>
    </Button>
  );
};

/* ---------- 4. Contas da casa: o que falta pagar, a conta que mais pede atenção e o acerto ---------- */
const DinheiroW = (p: FotoDinheiro, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de pôr o widget) */
  if (!p || !p.cores || p.contagem === undefined) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const alvo = { target: p.url } as object;
  const tom = p.pilula ? (p.pilula.tom === 'erro' ? c.erro : p.pilula.tom === 'alerta' ? c.alerta : c.ok) : c.suave;
  return (
    <Button {...alvo} colors={{ containerColor: c.superficie }} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Column verticalArrangement={{ spacedBy: 3 }} modifiers={[fillMaxSize(), paddingAll(16)]}>
        <Text color={c.suave} maxLines={1} style={{ fontSize: 11, fontWeight: '600' }}>{p.tudoPago ? 'CONTAS' : 'FALTA PAGAR'}</Text>
        <Text color={c.texto} maxLines={1} style={{ fontSize: 26, fontWeight: '600' }}>{!p.pilula ? 'Sem contas no mês' : p.tudoPago ? 'Tudo pago' : p.valor}</Text>
        {p.pilula ? <Text color={tom} maxLines={1} style={{ fontSize: 12, fontWeight: '600' }}>{p.pilula.texto}</Text> : null}
        <Spacer modifiers={[height(6)]} />
        {p.urgente ? <Text color={c.texto} maxLines={2} style={{ fontSize: 13, fontWeight: '500' }}>{p.urgente}</Text> : null}
        {p.pagou ? <Text color={c.suave} maxLines={1} style={{ fontSize: 12 }}>{p.pagou}</Text> : null}
        <Text color={c.suave} maxLines={1} style={{ fontSize: 12 }}>{p.acerto || p.contagem}</Text>
      </Column>
    </Button>
  );
};

export const Hoje = createWidget('Hoje', HojeW);
export const Habito = createWidget('Habito', HabitoW);
export const Compras = createWidget('Compras', ComprasW);
export const Dinheiro = createWidget('Dinheiro', DinheiroW);
