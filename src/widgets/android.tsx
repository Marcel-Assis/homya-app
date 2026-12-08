/* Os widgets no Android (Glance pelo Expo UI, as peças do Jetpack Compose), na Homya Seda (Gus 05/12/2026; refeitos 08/12/2026
   depois do print do Gus num Huawei, prints em project-files/homya-widgets-seda/v2). Como no iPhone, cada função com 'widget' roda
   separada do app: só as peças e a foto (fotos.ts), sem hooks nem nada de fora da função.
   O que o widget do Android NÃO sabe fazer, e por isso o desenho não usa (o Glance ignora em silêncio e quebra o layout):
   - espaço entre as peças (spacedBy) e "uma na esquerda, outra na direita" (spaceBetween): o espaço é um Spacer, e o que vai à direita
     é uma Row por cima (dentro de uma Box) alinhada ao fim;
   - peso de letra entre 100 e 600: tudo isso sai normal, então o título é 'bold';
   - degradê e cantos arredondados antes do Android 12: o fundo é uma imagem pronta da luz da Seda, já com os cantos
     (assets/widgets/android, gerador em scripts/widgets-android), esticada no tamanho do widget;
   - a cor da barra de progresso em alguns aparelhos: a barra é feita de Box pintadas (os segmentos, como no Hoje do app).
   O Android não diz o tamanho ao widget, então cada um tem um desenho só, que cabe no tamanho de partida (o do app.json) e corta
   o fim quando a pessoa o deixa menor. O widget inteiro é um botão: o toque vai com o endereço (target) e o app abre no lugar
   (patches/expo-widgets: actionStartActivity, que o Android 14 não bloqueia). */
import { Box, Button, Column, Image, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, padding, width } from '@expo/ui/jetpack-compose/modifiers';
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
  /* o target leva o endereço; o resto do botão é só o canto do widget */
  const alvo = { target: p.url } as object;
  const linhas = p.linhas.slice(0, 3);
  return (
    <Button {...alvo} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Image source={{ uri: `${c.fundoAndroid}_largo` }} contentScale="fillBounds" contentDescription={null} modifiers={[fillMaxSize()]} />
      <Column modifiers={[fillMaxSize(), padding(16, 14, 16, 12)]}>
        <Box modifiers={[fillMaxWidth(), height(20)]}>
          <Row verticalAlignment="center" modifiers={[height(20)]}>
            <Text color={c.texto} maxLines={1} style={{ fontSize: 15, fontWeight: 'bold' }}>Hoje</Text>
            <Spacer modifiers={[width(6)]} />
            <Text color={c.suave} maxLines={1} style={{ fontSize: 13 }}>{p.dia}</Text>
          </Row>
          <Row horizontalAlignment="end" verticalAlignment="center" modifiers={[fillMaxWidth(), height(20)]}>
            <Text color={c.suave} maxLines={1} style={{ fontSize: 12 }}>{p.rotulo}</Text>
          </Row>
        </Box>
        {p.segs.length ? (
          <Column>
            <Spacer modifiers={[height(8)]} />
            <Row>
              {p.segs.map((on, i) => (
                <Row key={`s${i}`}>
                  {i ? <Spacer modifiers={[width(4)]} /> : null}
                  <Box modifiers={[width(22), height(4), cornerRadius(2), background(on ? c.marca : c.barra)]} />
                </Row>
              ))}
            </Row>
          </Column>
        ) : null}
        <Spacer modifiers={[height(6)]} />
        {linhas.length ? (
          linhas.map((l, i) => (
            <Row key={`l${i}`} verticalAlignment="center" modifiers={[fillMaxWidth(), height(36)]}>
              <Column horizontalAlignment="center" modifiers={[width(40)]}>
                {l.semana ? <Text color={c.suave} maxLines={2} style={{ fontSize: 9, fontWeight: 'bold', textAlign: 'center' }}>{l.semana}</Text> : null}
                {l.dia ? <Text color={c.texto} maxLines={1} style={{ fontSize: l.semana ? 14 : 13, fontWeight: 'bold' }}>{l.dia}</Text> : null}
              </Column>
              <Spacer modifiers={[width(8)]} />
              <Box modifiers={[width(3), height(28), cornerRadius(2), background(cat(l.cat))]} />
              <Spacer modifiers={[width(10)]} />
              <Column>
                <Text color={c.texto} maxLines={1} style={{ fontSize: 14 }}>{l.t}</Text>
                {l.d ? <Text color={l.venceu ? c.erro : c.suave} maxLines={1} style={{ fontSize: 12 }}>{l.d}</Text> : null}
              </Column>
            </Row>
          ))
        ) : (
          <Column>
            <Text color={c.texto} maxLines={1} style={{ fontSize: 15, fontWeight: 'bold' }}>{p.titulo}</Text>
            <Spacer modifiers={[height(2)]} />
            <Text color={c.suave} maxLines={2} style={{ fontSize: 13 }}>{p.linha}</Text>
          </Column>
        )}
      </Column>
    </Button>
  );
};

/* ---------- 2. Hábitos de hoje: até 3, cada um com a faixa na cor da casa e quanto falta ---------- */
const HabitoW = (p: FotoHabito, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de pôr o widget) */
  if (!p || !p.cores) return <Text style={{ fontSize: 14 }}>Abra o Homya para ver aqui.</Text>;
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const alvo = { target: p.url } as object;
  return (
    <Button {...alvo} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Image source={{ uri: `${c.fundoAndroid}_quadrado` }} contentScale="fillBounds" contentDescription={null} modifiers={[fillMaxSize()]} />
      <Column modifiers={[fillMaxSize(), padding(16, 14, 16, 12)]}>
        <Text color={c.suave} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>HÁBITOS DE HOJE</Text>
        <Spacer modifiers={[height(8)]} />
        {p.outros.length ? (
          p.outros.map((o, i) => (
            <Row key={`h${i}`} verticalAlignment="center" modifiers={[fillMaxWidth(), height(38)]}>
              <Box modifiers={[width(3), height(28), cornerRadius(2), background(o.feito ? c.ok : c.marca)]} />
              <Spacer modifiers={[width(10)]} />
              <Column>
                <Text color={c.texto} maxLines={1} style={{ fontSize: 14 }}>{o.nome}</Text>
                <Text color={o.feito ? c.ok : c.suave} maxLines={1} style={{ fontSize: 12 }}>{o.feito ? 'feito hoje' : o.texto}</Text>
              </Column>
            </Row>
          ))
        ) : (
          <Text color={c.suave} maxLines={2} style={{ fontSize: 13 }}>Crie um hábito em Pessoal</Text>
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
  const itens = p.itens.slice(0, 2);
  return (
    <Button {...alvo} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Image source={{ uri: `${c.fundoAndroid}_quadrado` }} contentScale="fillBounds" contentDescription={null} modifiers={[fillMaxSize()]} />
      <Column modifiers={[fillMaxSize(), padding(16, 14, 16, 12)]}>
        <Text color={c.suave} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>MERCADO</Text>
        <Spacer modifiers={[height(4)]} />
        <Text color={c.texto} maxLines={1} style={{ fontSize: 26, fontWeight: 'bold' }}>{`${p.n} ${p.n === 1 ? 'item' : 'itens'}`}</Text>
        {p.estimativa ? <Text color={c.suave} maxLines={1} style={{ fontSize: 13 }}>{p.estimativa}</Text> : null}
        <Spacer modifiers={[height(8)]} />
        {itens.length ? (
          itens.map((t, i) => (
            <Row key={`c${i}`} verticalAlignment="center" modifiers={[height(22)]}>
              <Box modifiers={[width(3), height(16), cornerRadius(2), background(c.compras)]} />
              <Spacer modifiers={[width(8)]} />
              <Text color={c.texto} maxLines={1} style={{ fontSize: 14 }}>{t}</Text>
            </Row>
          ))
        ) : (
          <Text color={c.suave} maxLines={2} style={{ fontSize: 13 }}>Nada para comprar. Toque para anotar.</Text>
        )}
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
  const tomFundo = p.pilula ? (p.pilula.tom === 'erro' ? c.erroFundo : p.pilula.tom === 'alerta' ? c.alertaFundo : c.okFundo) : c.barra;
  return (
    <Button {...alvo} modifiers={[fillMaxSize(), cornerRadius(24)]}>
      <Image source={{ uri: `${c.fundoAndroid}_quadrado` }} contentScale="fillBounds" contentDescription={null} modifiers={[fillMaxSize()]} />
      <Column modifiers={[fillMaxSize(), padding(16, 14, 16, 12)]}>
        <Text color={c.suave} maxLines={1} style={{ fontSize: 11, fontWeight: 'bold' }}>{p.tudoPago ? 'CONTAS' : 'FALTA PAGAR'}</Text>
        <Spacer modifiers={[height(4)]} />
        <Text color={c.texto} maxLines={1} style={{ fontSize: 24, fontWeight: 'bold' }}>{!p.pilula ? 'Sem contas no mês' : p.tudoPago ? 'Tudo pago' : p.valor}</Text>
        {p.pilula ? (
          <Column>
            <Spacer modifiers={[height(6)]} />
            <Text color={tom} maxLines={1} style={{ fontSize: 12, fontWeight: 'bold', background: tomFundo }} modifiers={[cornerRadius(10), padding(8, 3, 8, 3)]}>{p.pilula.texto}</Text>
          </Column>
        ) : null}
        <Spacer modifiers={[height(8)]} />
        {p.urgente ? <Text color={c.texto} maxLines={1} style={{ fontSize: 13 }}>{p.urgente}</Text> : null}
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
