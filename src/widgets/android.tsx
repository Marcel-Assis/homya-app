/* Os widgets no Android (Glance pelo Expo UI, as peças do Jetpack Compose). Como no iPhone, cada função com 'widget' roda separada
   do app: só as peças e a foto (fotos.ts), sem hooks nem nada de fora da função. O Android não diz o tamanho ao widget, então cada um
   tem um desenho só, que cabe no tamanho de partida (o do app.config.ts) e corta o fim quando a pessoa o deixa menor.
   O widget inteiro é um botão: o toque vai com o endereço (target) e o app abre no lugar (plugins/widgets-abrem-o-app.js).
   Só algumas peças funcionam no widget (Box, Column, Row, Text, Spacer, Button, as barras de progresso): nada de degradê nem de desfoque. */
import { Button, Column, LinearProgressIndicator, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { cornerRadius, fillMaxSize, fillMaxWidth, height, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { FotoCompras, FotoDinheiro, FotoHabito, FotoHoje } from './fotos';

/* ---------- 1. Hoje: a lista do Para hoje ---------- */
const HojeW = (p: FotoHoje, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de pôr o widget) */
  if (!p || !p.cores) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const corDe = (e: string) => (e === 'atrasado' ? c.atrasado : e === 'hoje' ? c.atencao : e === 'feito' ? c.feito : c.suave);
  /* o target leva o endereço; o resto do botão é só o fundo e o canto do widget */
  const alvo = { target: p.url } as object;
  const linhas = p.linhas.slice(0, 4);
  const mais = p.linhas.length - linhas.length + p.mais;
  return (
    <Button {...alvo} colors={{ containerColor: c.fundo }} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Column verticalArrangement={{ spacedBy: 6 }} modifiers={[fillMaxSize(), paddingAll(16)]}>
        <Row horizontalArrangement="spaceBetween" verticalAlignment="center" modifiers={[fillMaxWidth()]}>
          <Text color={c.texto} maxLines={1} style={{ fontSize: 17, fontWeight: '600' }}>{`Hoje · ${p.dia}`}</Text>
          <Text color={c.suave} maxLines={1} style={{ fontSize: 13 }}>{p.falta ? `${p.falta} para hoje` : ''}</Text>
        </Row>
        {linhas.length ? (
          linhas.map((l, i) => (
            <Row key={`l${i}`} horizontalArrangement="spaceBetween" verticalAlignment="center" modifiers={[fillMaxWidth(), height(28)]}>
              <Text color={c.texto} maxLines={1} style={{ fontSize: 15, fontWeight: '500' }}>{`○  ${l.t}`}</Text>
              <Text color={corDe(l.e)} maxLines={1} style={{ fontSize: 13 }}>{l.d}</Text>
            </Row>
          ))
        ) : (
          <Column verticalArrangement={{ spacedBy: 2 }}>
            <Text color={c.texto} maxLines={1} style={{ fontSize: 15, fontWeight: '600' }}>{p.titulo}</Text>
            <Text color={c.suave} maxLines={2} style={{ fontSize: 13 }}>{p.linha}</Text>
          </Column>
        )}
        {mais > 0 ? <Text color={c.suave} maxLines={1} style={{ fontSize: 13 }}>{`e mais ${mais}`}</Text> : null}
      </Column>
    </Button>
  );
};

/* ---------- 2. Hábitos de hoje: até 3, cada um com a barra (o degradê não existe no Glance: a cor de destaque da marca) ---------- */
const HabitoW = (p: FotoHabito, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de pôr o widget) */
  if (!p || !p.cores) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const alvo = { target: p.url } as object;
  return (
    <Button {...alvo} colors={{ containerColor: c.fundo }} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Column verticalArrangement={{ spacedBy: 6 }} modifiers={[fillMaxSize(), paddingAll(16)]}>
        <Text color={c.texto} maxLines={1} style={{ fontSize: 15, fontWeight: '600' }}>Hábitos de hoje</Text>
        {p.outros.length ? (
          p.outros.map((o, i) => (
            <Column key={`h${i}`} verticalArrangement={{ spacedBy: 4 }} modifiers={[fillMaxWidth()]}>
              <Row horizontalArrangement="spaceBetween" modifiers={[fillMaxWidth()]}>
                <Text color={c.texto} maxLines={1} style={{ fontSize: 14 }}>{o.nome}</Text>
                <Text color={o.feito ? c.feito : c.suave} maxLines={1} style={{ fontSize: 13 }}>{o.texto}</Text>
              </Row>
              {o.feito ? null : <LinearProgressIndicator progress={o.pct} color={c.b1} trackColor={c.trilho} modifiers={[fillMaxWidth(), height(6)]} />}
            </Column>
          ))
        ) : (
          <Text color={c.suave} maxLines={1} style={{ fontSize: 13 }}>Crie um hábito em Pessoal</Text>
        )}
      </Column>
    </Button>
  );
};

/* ---------- 3. Compras: a lista do mercado ---------- */
const ComprasW = (p: FotoCompras, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de pôr o widget) */
  if (!p || !p.cores) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const alvo = { target: p.url } as object;
  const itens = p.itens.slice(0, 4);
  const mais = p.n - itens.length;
  return (
    <Button {...alvo} colors={{ containerColor: c.fundo }} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Column verticalArrangement={{ spacedBy: 4 }} modifiers={[fillMaxSize(), paddingAll(16)]}>
        <Row horizontalArrangement="spaceBetween" verticalAlignment="center" modifiers={[fillMaxWidth()]}>
          <Text color={c.texto} maxLines={1} style={{ fontSize: 17, fontWeight: '600' }}>Mercado</Text>
          <Text color={c.suave} maxLines={1} style={{ fontSize: 13 }}>{`${p.n} ${p.n === 1 ? 'item' : 'itens'}`}</Text>
        </Row>
        {itens.length ? (
          itens.map((t, i) => (
            <Text key={`c${i}`} color={c.texto} maxLines={1} style={{ fontSize: 14 }}>{`○  ${t}`}</Text>
          ))
        ) : (
          <Text color={c.suave} maxLines={2} style={{ fontSize: 13 }}>Nada para comprar. Toque para anotar.</Text>
        )}
        {mais > 0 ? <Text color={c.suave} maxLines={1} style={{ fontSize: 13 }}>{`e mais ${mais}`}</Text> : null}
      </Column>
    </Button>
  );
};

/* ---------- 4. Dinheiro: a capa preta (o sol não existe no Glance), com o valor escondido a não ser que a pessoa ligue ---------- */
const DinheiroW = (p: FotoDinheiro, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de pôr o widget) */
  if (!p || !p.cores) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const alvo = { target: p.url } as object;
  return (
    <Button {...alvo} colors={{ containerColor: c.capa }} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Column verticalArrangement={{ spacedBy: 2 }} modifiers={[fillMaxSize(), paddingAll(16)]}>
        <Text color={c.capaTexto} maxLines={1} style={{ fontSize: 12, fontWeight: '600' }}>{p.tudoPago ? 'DINHEIRO' : 'FALTA PAGAR'}</Text>
        <Text color={c.capaTexto} maxLines={1} style={{ fontSize: 28, fontWeight: '700' }}>{p.tudoPago ? 'Tudo pago' : p.valor}</Text>
        <Text color={c.capaTexto} maxLines={1} style={{ fontSize: 13 }}>{p.contas}</Text>
        <Spacer modifiers={[height(8)]} />
        {p.urgente ? <Text color={p.atrasada ? c.b4 : c.capaTexto} maxLines={2} style={{ fontSize: 14, fontWeight: '500' }}>{p.urgente}</Text> : null}
      </Column>
    </Button>
  );
};

export const Hoje = createWidget('Hoje', HojeW);
export const Habito = createWidget('Habito', HabitoW);
export const Compras = createWidget('Compras', ComprasW);
export const Dinheiro = createWidget('Dinheiro', DinheiroW);
