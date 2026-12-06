/* Os widgets no iPhone (SwiftUI pelo Expo UI), na Homya Seda (Gus 05/12/2026, prints em project-files/homya-widgets-seda/v1).
   Cada função com 'widget' vira texto na hora de montar o app e roda separada dele, no widget: lá não há hooks, imports nem nada de
   fora da função, só as peças do SwiftUI e o que chega na foto (fotos.ts). Por isso as cores vêm na foto e os pedaços repetidos
   (a linha da agenda, a barra de segmentos, a pílula) moram dentro de cada função. Tocar abre o app no lugar (widgetURL).
   O fundo é o quase preto da Seda com a luz da cor da casa vazando do canto de baixo (um degradê radial, sem desfoque); a faixa
   colorida à esquerda diz a categoria, como no Hoje do app. Sem círculo de marcar: quem grava é o app, pela fila.
   Na tela bloqueada (accessory) o sistema pinta tudo numa cor só: lá vai só o texto e o anel.
   Ícones: no widget só existem os símbolos do sistema (SF Symbols), de contorno, como os do Lucide no app. */
import { Capsule, Circle, Gauge, HStack, Image, Link, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background, clipShape, containerBackground, font, foregroundStyle, frame, gaugeStyle, kerning, layoutPriority, lineLimit, minimumScaleFactor,
  multilineTextAlignment, padding, privacySensitive, tint, widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { FotoCompras, FotoDinheiro, FotoHabito, FotoHoje } from './fotos';

/* ---------- 1. Hoje: o que eu faço hoje? ---------- */
const HojeW = (p: FotoHoje, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de instalar o widget) */
  if (!p || !p.cores || !p.segs)
    return (
      <VStack modifiers={[containerBackground({ type: 'hierarchical', style: 'quinary' }, 'widget'), widgetURL('homya:///')]}>
        <Text modifiers={[font({ size: 14 }), lineLimit(1), minimumScaleFactor(0.75)]}>Abra o Homya para ver aqui.</Text>
      </VStack>
    );
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const f = env.widgetFamily ?? 'systemMedium';
  const fundo = containerBackground({ type: 'radialGradient', colors: [c.brilho, c.luz, c.fundo], center: { x: 1.05, y: 1.15 }, startRadius: 0, endRadius: 190 }, 'widget');
  const cat = (k: string) =>
    k === 'casa' ? c.casa : k === 'compras' ? c.compras : k === 'servicos' ? c.servicos : k === 'transporte' ? c.transporte : k === 'saude' ? c.saude : k === 'lazer' ? c.lazer : k === 'outros' ? c.outros : c.limpeza;
  const espera = p.venceu || (p.proximo ? `Próximo: ${p.proximo}` : p.linha);

  if (f === 'accessoryInline') return <Text modifiers={[widgetURL(p.url)]}>{p.falta ? `${p.falta} para hoje` : 'Dia livre'}</Text>;
  if (f === 'accessoryCircular')
    return (
      <Gauge value={p.total ? p.feitas / p.total : 0} modifiers={[gaugeStyle('circularCapacity'), widgetURL(p.url)]} currentValueLabel={<Text>{String(p.falta)}</Text>}>
        <Text>Hoje</Text>
      </Gauge>
    );
  if (f === 'accessoryRectangular')
    return (
      <VStack alignment="leading" spacing={1} modifiers={[widgetURL(p.url)]}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), lineLimit(1), minimumScaleFactor(0.75)]}>{p.falta ? `Para hoje: ${p.falta}` : 'Seu dia está livre'}</Text>
        <Text modifiers={[font({ size: 13 }), lineLimit(1), minimumScaleFactor(0.75)]}>{espera}</Text>
      </VStack>
    );

  /* a barra em segmentos do "Seu dia": um por coisa do dia (até 8) */
  const barra = p.segs.length ? (
    <HStack spacing={3}>
      {p.segs.map((on, i) => (
        <Capsule key={`s${i}`} modifiers={[foregroundStyle(on ? c.marca : c.barra), frame({ height: 4 })]} />
      ))}
    </HStack>
  ) : null;

  /* o pequeno: o "Seu dia", com o número grande e o que espera você */
  if (f === 'systemSmall')
    return (
      <VStack alignment="leading" spacing={3} modifiers={[fundo, widgetURL(p.url)]}>
        <HStack>
          <Text modifiers={[font({ size: 11, weight: 'semibold' }), kerning(1), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>SEU DIA</Text>
          <Spacer />
          <Text modifiers={[font({ size: 11, weight: 'semibold' }), kerning(1), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.sigla.toUpperCase()}</Text>
        </HStack>
        {p.falta ? (
          <Text modifiers={[font({ size: 40, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{String(p.falta)}</Text>
        ) : (
          <Text modifiers={[font({ size: 20, weight: 'semibold' }), foregroundStyle(c.texto), padding({ top: 6 }), lineLimit(2), minimumScaleFactor(0.75)]}>{p.titulo}</Text>
        )}
        <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.falta ? `para hoje · ${p.rotulo}` : p.rotulo}</Text>
        {barra}
        <Spacer />
        <Text modifiers={[font({ size: 13, weight: 'medium' }), foregroundStyle(p.venceu ? c.erro : c.texto), lineLimit(2), minimumScaleFactor(0.75)]}>{espera}</Text>
      </VStack>
    );

  /* o médio (3 linhas) e o grande (5, o Amanhã e o "Peça ao Homya…"): a agenda do Hoje */
  const grande = f !== 'systemMedium';
  const linhas = p.linhas.slice(0, grande ? 5 : 3);
  const mais = p.linhas.length - linhas.length + p.mais;
  const linha = (l: FotoHoje['linhas'][number], k: string) => (
    <HStack key={k} spacing={9}>
      <VStack spacing={0} modifiers={[frame({ width: 40 })]}>
        {l.semana ? (
          <Text modifiers={[font({ size: 9, weight: 'semibold' }), kerning(0.8), foregroundStyle(c.suave), multilineTextAlignment('center'), lineLimit(2), minimumScaleFactor(0.75)]}>{l.semana}</Text>
        ) : null}
        {l.dia ? <Text modifiers={[font({ size: 14, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{l.dia}</Text> : null}
      </VStack>
      <Capsule modifiers={[foregroundStyle(cat(l.cat)), frame({ width: 3, height: 28 })]} />
      <VStack alignment="leading" spacing={0}>
        <Text modifiers={[font({ size: 15, weight: 'medium' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{l.t}</Text>
        {l.d ? <Text modifiers={[font({ size: 12 }), foregroundStyle(l.venceu ? c.erro : c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{l.d}</Text> : null}
      </VStack>
      <Spacer />
    </HStack>
  );
  return (
    <VStack alignment="leading" spacing={grande ? 6 : 5} modifiers={[fundo, widgetURL(p.url)]}>
      <HStack spacing={6}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75), layoutPriority(1)]}>Hoje</Text>
        <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.dia}</Text>
        <Spacer />
        <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.rotulo}</Text>
      </HStack>
      {barra}
      {linhas.length ? (
        linhas.map((l, i) => linha(l, `l${i}`))
      ) : (
        <VStack alignment="leading" spacing={2}>
          <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{p.titulo}</Text>
          <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(2), minimumScaleFactor(0.75)]}>{p.linha}</Text>
        </VStack>
      )}
      {mais > 0 ? <Text modifiers={[font({ size: 12 }), foregroundStyle(c.suave), padding({ leading: 49 }), lineLimit(1), minimumScaleFactor(0.75)]}>{`e mais ${mais}`}</Text> : null}
      {grande && p.amanha.length ? (
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), kerning(1), foregroundStyle(c.suave), padding({ top: 4 }), lineLimit(1), minimumScaleFactor(0.75)]}>AMANHÃ</Text>
      ) : null}
      {grande ? p.amanha.map((l, i) => linha(l, `a${i}`)) : null}
      <Spacer />
      {grande && p.urlPedir ? (
        <Link destination={p.urlPedir}>
          <HStack spacing={8} modifiers={[padding({ horizontal: 12, vertical: 9 }), background(c.linha), clipShape('roundedRectangle', 14)]}>
            <Image systemName="sparkles" size={14} color={c.suave} />
            <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>Peça ao Homya…</Text>
            <Spacer />
          </HStack>
        </Link>
      ) : null}
    </VStack>
  );
};

/* ---------- 2. Hábitos: quanto falta? O anel na cor da casa; no médio, até 3 hábitos ---------- */
const HabitoW = (p: FotoHabito, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de instalar o widget) */
  if (!p || !p.cores)
    return (
      <VStack modifiers={[containerBackground({ type: 'hierarchical', style: 'quinary' }, 'widget'), widgetURL('homya:///')]}>
        <Text modifiers={[font({ size: 14 }), lineLimit(1), minimumScaleFactor(0.75)]}>Abra o Homya para ver aqui.</Text>
      </VStack>
    );
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const f = env.widgetFamily ?? 'systemSmall';
  const fundo = containerBackground({ type: 'radialGradient', colors: [c.brilho, c.luz, c.fundo], center: { x: 1.05, y: 1.15 }, startRadius: 0, endRadius: 190 }, 'widget');
  const h = p.principal;
  const vazio = 'Crie um hábito em Pessoal';

  if (f === 'accessoryInline') return <Text modifiers={[widgetURL(p.url)]}>{h ? `${h.nome}: ${h.texto}` : vazio}</Text>;
  if (f === 'accessoryCircular')
    return (
      <Gauge value={h ? h.pct : 0} modifiers={[gaugeStyle('circularCapacity'), widgetURL(p.url)]} currentValueLabel={<Text>{h ? `${Math.round(h.pct * 100)}%` : '–'}</Text>}>
        <Text>{h ? h.nome : 'Hábito'}</Text>
      </Gauge>
    );
  if (f === 'accessoryRectangular')
    return (
      <VStack alignment="leading" spacing={1} modifiers={[widgetURL(p.url)]}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), lineLimit(1), minimumScaleFactor(0.75)]}>{h ? h.nome : 'Hábitos'}</Text>
        <Text modifiers={[font({ size: 13 }), lineLimit(1), minimumScaleFactor(0.75)]}>{h ? h.texto : vazio}</Text>
      </VStack>
    );

  if (!h)
    return (
      <VStack alignment="leading" spacing={4} modifiers={[fundo, widgetURL(p.url)]}>
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), kerning(1), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75), layoutPriority(1)]}>HÁBITOS</Text>
        <Text modifiers={[font({ size: 13 }), foregroundStyle(c.texto), lineLimit(2), minimumScaleFactor(0.75)]}>{vazio}</Text>
        <Spacer />
      </VStack>
    );

  if (f === 'systemSmall')
    return (
      <VStack spacing={8} modifiers={[fundo, widgetURL(h.url)]}>
        <HStack>
          <Text modifiers={[font({ size: 11, weight: 'semibold' }), kerning(1), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{h.nome.toUpperCase()}</Text>
          <Spacer />
        </HStack>
        <Gauge value={h.pct} modifiers={[gaugeStyle('circularCapacity'), tint(h.feito ? c.ok : c.marca)]} currentValueLabel={<Text>{h.feito ? '✓' : `${Math.round(h.pct * 100)}%`}</Text>}>
          <Text>{h.nome}</Text>
        </Gauge>
        <Text modifiers={[font({ size: 13 }), foregroundStyle(h.feito ? c.ok : c.suave), lineLimit(2), minimumScaleFactor(0.75)]}>{h.texto}</Text>
      </VStack>
    );

  /* médio: os hábitos de hoje, cada um com a barra na cor da casa */
  return (
    <VStack alignment="leading" spacing={8} modifiers={[fundo, widgetURL(p.url)]}>
      <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75), layoutPriority(1)]}>Hábitos de hoje</Text>
      {p.outros.map((o, i) => (
        <VStack key={`h${i}`} alignment="leading" spacing={4}>
          <HStack>
            <Text modifiers={[font({ size: 14 }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{o.nome}</Text>
            <Spacer />
            <Text modifiers={[font({ size: 12 }), foregroundStyle(o.feito ? c.ok : c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{o.texto}</Text>
          </HStack>
          <Gauge value={o.pct} modifiers={[gaugeStyle('linearCapacity'), tint(o.feito ? c.ok : c.marca)]}>
            <Text>{o.nome}</Text>
          </Gauge>
        </VStack>
      ))}
      <Spacer />
    </VStack>
  );
};

/* ---------- 3. Mercado: o que comprar? A lista que a casa vê e quanto deve dar ---------- */
const ComprasW = (p: FotoCompras, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de instalar o widget) */
  if (!p || !p.cores)
    return (
      <VStack modifiers={[containerBackground({ type: 'hierarchical', style: 'quinary' }, 'widget'), widgetURL('homya:///')]}>
        <Text modifiers={[font({ size: 14 }), lineLimit(1), minimumScaleFactor(0.75)]}>Abra o Homya para ver aqui.</Text>
      </VStack>
    );
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const f = env.widgetFamily ?? 'systemSmall';
  const fundo = containerBackground({ type: 'radialGradient', colors: [c.brilho, c.luz, c.fundo], center: { x: 1.05, y: 1.15 }, startRadius: 0, endRadius: 190 }, 'widget');
  const nTxt = `${p.n} ${p.n === 1 ? 'item' : 'itens'}`;
  const resumo = p.estimativa ? `${nTxt} · ${p.estimativa}` : nTxt;

  if (f === 'accessoryInline') return <Text modifiers={[widgetURL(p.url)]}>{p.n ? `Mercado: ${nTxt}` : 'Lista vazia'}</Text>;
  if (f === 'accessoryRectangular' || f === 'accessoryCircular')
    return (
      <VStack alignment="leading" spacing={1} modifiers={[widgetURL(p.url)]}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), lineLimit(1), minimumScaleFactor(0.75), layoutPriority(1)]}>Mercado</Text>
        <Text modifiers={[font({ size: 13 }), lineLimit(1), minimumScaleFactor(0.75)]}>{p.n ? resumo : 'Lista vazia'}</Text>
      </VStack>
    );

  const item = (t: string, k: string) => (
    <HStack key={k} spacing={8}>
      <Capsule modifiers={[foregroundStyle(c.compras), frame({ width: 3, height: 16 })]} />
      <Text modifiers={[font({ size: 14 }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{t}</Text>
      <Spacer />
    </HStack>
  );

  /* o pequeno: quantos itens, quanto deve dar e os dois primeiros */
  if (f === 'systemSmall')
    return (
      <VStack alignment="leading" spacing={3} modifiers={[fundo, widgetURL(p.url)]}>
        <HStack>
          <Text modifiers={[font({ size: 11, weight: 'semibold' }), kerning(1), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>MERCADO</Text>
          <Spacer />
          <Image systemName="basket" size={15} color={c.compras} />
        </HStack>
        <HStack alignment="lastTextBaseline" spacing={6}>
          <Text modifiers={[font({ size: 40, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{String(p.n)}</Text>
          <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.n === 1 ? 'item' : 'itens'}</Text>
        </HStack>
        {p.estimativa ? <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.estimativa}</Text> : null}
        <Spacer />
        {p.itens.length ? (
          p.itens.slice(0, 2).map((t, i) => (
            <HStack key={`c${i}`} spacing={7}>
              <Circle modifiers={[foregroundStyle(c.compras), frame({ width: 6, height: 6 })]} />
              <Text modifiers={[font({ size: 13, weight: 'medium' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{t}</Text>
              <Spacer />
            </HStack>
          ))
        ) : (
          <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(2), minimumScaleFactor(0.75)]}>Nada para comprar. Toque para anotar.</Text>
        )}
      </VStack>
    );

  /* o médio (6 itens) e o grande (até 12), em duas colunas */
  const max = f === 'systemMedium' ? 6 : 12;
  const itens = p.itens.slice(0, max);
  const esq = itens.filter((_, i) => i % 2 === 0),
    dir = itens.filter((_, i) => i % 2 === 1);
  const mais = p.n - itens.length;
  return (
    <VStack alignment="leading" spacing={8} modifiers={[fundo, widgetURL(p.url)]}>
      <HStack spacing={7}>
        <Image systemName="basket" size={15} color={c.compras} />
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75), layoutPriority(1)]}>Mercado</Text>
        <Spacer />
        <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.n ? resumo : ''}</Text>
      </HStack>
      {itens.length ? (
        <HStack alignment="top" spacing={14}>
          <VStack alignment="leading" spacing={8}>{esq.map((t, i) => item(t, `e${i}`))}</VStack>
          <VStack alignment="leading" spacing={8}>{dir.map((t, i) => item(t, `d${i}`))}</VStack>
        </HStack>
      ) : (
        <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(2), minimumScaleFactor(0.75)]}>Nada para comprar. Toque para anotar.</Text>
      )}
      <Spacer />
      {mais > 0 ? <Text modifiers={[font({ size: 12 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{`e mais ${mais}`}</Text> : null}
    </VStack>
  );
};

/* ---------- 4. Contas da casa: quanto falta pagar e quem paga? Os valores escondidos até a pessoa ligar em Ajustes ---------- */
const DinheiroW = (p: FotoDinheiro, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de instalar o widget) */
  if (!p || !p.cores || p.contagem === undefined)
    return (
      <VStack modifiers={[containerBackground({ type: 'hierarchical', style: 'quinary' }, 'widget'), widgetURL('homya:///')]}>
        <Text modifiers={[font({ size: 14 }), lineLimit(1), minimumScaleFactor(0.75)]}>Abra o Homya para ver aqui.</Text>
      </VStack>
    );
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const f = env.widgetFamily ?? 'systemSmall';
  const fundo = containerBackground({ type: 'radialGradient', colors: [c.brilho, c.luz, c.fundo], center: { x: 1.05, y: 1.15 }, startRadius: 0, endRadius: 190 }, 'widget');
  const semContas = !p.pilula;
  const titulo = semContas ? 'Sem contas no mês' : p.tudoPago ? 'Tudo pago' : p.valor;

  if (f === 'accessoryInline') return <Text modifiers={[widgetURL(p.url)]}>{p.tudoPago ? 'Tudo pago no mês' : p.urgente || p.contagem}</Text>;
  if (f === 'accessoryRectangular' || f === 'accessoryCircular')
    return (
      <VStack alignment="leading" spacing={1} modifiers={[widgetURL(p.url)]}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), lineLimit(1), minimumScaleFactor(0.75)]}>{p.tudoPago ? 'Tudo pago' : 'Falta pagar'}</Text>
        <Text modifiers={[font({ size: 13 }), lineLimit(1), minimumScaleFactor(0.75)]}>{p.urgente || p.contagem}</Text>
      </VStack>
    );

  const pilula = p.pilula ? (
    <Text
      modifiers={[
        font({ size: 11, weight: 'semibold' }),
        foregroundStyle(p.pilula.tom === 'erro' ? c.erro : p.pilula.tom === 'alerta' ? c.alerta : c.ok),
        padding({ horizontal: 8, vertical: 3 }),
        background(p.pilula.tom === 'erro' ? c.erroFundo : p.pilula.tom === 'alerta' ? c.alertaFundo : c.okFundo),
        clipShape('capsule'),
        lineLimit(1),
        minimumScaleFactor(0.75),
      ]}>
      {p.pilula.texto}
    </Text>
  ) : null;

  /* o pequeno: o que falta pagar, a pílula e a conta que mais pede atenção */
  if (f === 'systemSmall')
    return (
      <VStack alignment="leading" spacing={4} modifiers={[fundo, widgetURL(p.url)]}>
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), kerning(1), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.tudoPago ? 'CONTAS' : 'FALTA PAGAR'}</Text>
        <Text modifiers={[font({ size: 26, weight: 'semibold' }), foregroundStyle(c.texto), privacySensitive(), padding({ top: 4 }), lineLimit(1), minimumScaleFactor(0.6)]}>{titulo}</Text>
        {pilula}
        <Spacer />
        {p.urgente ? <Text modifiers={[font({ size: 13, weight: 'medium' }), foregroundStyle(c.texto), lineLimit(2), minimumScaleFactor(0.75)]}>{p.urgente}</Text> : null}
        <Text modifiers={[font({ size: 12 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.contagem}</Text>
      </VStack>
    );

  /* o médio: o mês, a próxima conta com quem paga, quem pagou por último e o acerto */
  const x = p.proxima;
  return (
    <VStack alignment="leading" spacing={5} modifiers={[fundo, widgetURL(p.url)]}>
      <HStack>
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), kerning(1), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{`CONTAS DA CASA · ${p.mes.toUpperCase()}`}</Text>
        <Spacer />
        {pilula}
      </HStack>
      <HStack alignment="lastTextBaseline" spacing={8}>
        <Text modifiers={[font({ size: 24, weight: 'semibold' }), foregroundStyle(c.texto), privacySensitive(), lineLimit(1), minimumScaleFactor(0.6), layoutPriority(1)]}>{titulo}</Text>
        {!p.tudoPago ? <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>falta pagar</Text> : null}
        <Spacer />
      </HStack>
      {x ? (
        <HStack spacing={9}>
          <VStack spacing={0} modifiers={[frame({ width: 40 })]}>
            <Text modifiers={[font({ size: 9, weight: 'semibold' }), kerning(0.8), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{x.semana}</Text>
            <Text modifiers={[font({ size: 14, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{x.dia}</Text>
          </VStack>
          <Capsule modifiers={[foregroundStyle(c.casa), frame({ width: 3, height: 28 })]} />
          <VStack alignment="leading" spacing={0}>
            <Text modifiers={[font({ size: 15, weight: 'medium' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{x.t}</Text>
            <Text modifiers={[font({ size: 12 }), foregroundStyle(x.venceu ? c.erro : c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{x.d}</Text>
          </VStack>
          <Spacer />
          {x.quem ? (
            <Text
              modifiers={[
                font({ size: 11, weight: 'semibold' }),
                foregroundStyle(x.quem.n === 1 ? c.m1Texto : c.m2Texto),
                padding({ horizontal: 7, vertical: 2 }),
                background(x.quem.n === 1 ? c.m1 : c.m2),
                clipShape('capsule'),
                lineLimit(1),
                minimumScaleFactor(0.75),
              ]}>
              {x.quem.nome}
            </Text>
          ) : null}
        </HStack>
      ) : null}
      {p.pagou ? (
        <HStack spacing={7} modifiers={[padding({ leading: 49 })]}>
          <Circle modifiers={[foregroundStyle(c.ok), frame({ width: 6, height: 6 })]} />
          <Text modifiers={[font({ size: 12 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.pagou}</Text>
          <Spacer />
        </HStack>
      ) : null}
      <Spacer />
      <HStack>
        <Text modifiers={[font({ size: 12 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.acerto ? 'Acerto' : 'No mês'}</Text>
        <Spacer />
        <Text modifiers={[font({ size: 12, weight: 'medium' }), foregroundStyle(c.texto), privacySensitive(), lineLimit(1), minimumScaleFactor(0.75)]}>{p.acerto || p.contagem}</Text>
      </HStack>
    </VStack>
  );
};

export const Hoje = createWidget('Hoje', HojeW);
export const Habito = createWidget('Habito', HabitoW);
export const Compras = createWidget('Compras', ComprasW);
export const Dinheiro = createWidget('Dinheiro', DinheiroW);
