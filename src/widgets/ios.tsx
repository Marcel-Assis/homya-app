/* Os widgets no iPhone (SwiftUI pelo Expo UI). Cada função com 'widget' vira texto na hora de montar o app e roda separada dele,
   no widget: lá não há hooks, imports nem nada de fora da função, só as peças do SwiftUI e o que chega na foto (fotos.ts).
   Por isso as cores vêm na foto e os pedaços repetidos moram dentro de cada função. Tocar abre o app no lugar (widgetURL).
   Na tela bloqueada (accessory) o sistema pinta tudo numa cor só: lá vai só o texto e o anel. */
import { Gauge, HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, gaugeStyle, layoutPriority, lineLimit, minimumScaleFactor, padding, privacySensitive, tint, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { FotoCompras, FotoDinheiro, FotoHabito, FotoHoje } from './fotos';

/* ---------- 1. Hoje: o que eu faço hoje? ---------- */
const HojeW = (p: FotoHoje, env: WidgetEnvironment) => {
  'widget';
  /* antes da primeira foto (o app ainda não abriu depois de instalar o widget) */
  if (!p || !p.cores)
    return (
      <VStack modifiers={[containerBackground({ type: 'hierarchical', style: 'quinary' }, 'widget'), widgetURL('homya:///')]}>
        <Text modifiers={[font({ size: 14 }), lineLimit(1), minimumScaleFactor(0.75)]}>Abra o Homya para ver aqui.</Text>
      </VStack>
    );
  const c = env.colorScheme === 'dark' ? p.cores.escuro : p.cores.claro;
  const f = env.widgetFamily ?? 'systemMedium';
  const corDe = (e: string) => (e === 'atrasado' ? c.atrasado : e === 'hoje' ? c.atencao : e === 'feito' ? c.feito : c.suave);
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

  /* o pequeno é a capa: preta, com o sol nascendo de baixo, o número grande e o que espera você */
  if (f === 'systemSmall')
    return (
      <VStack
        alignment="leading"
        spacing={2}
        modifiers={[
          containerBackground({ type: 'radialGradient', colors: [c.b2, c.b1, c.capa], center: { x: 0.5, y: 1.25 }, startRadius: 0, endRadius: 150 }, 'widget'),
          widgetURL(p.url),
        ]}>
        <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(c.capaTexto), lineLimit(1), minimumScaleFactor(0.75)]}>{`HOJE · ${p.dia.toUpperCase()}`}</Text>
        <Text modifiers={[font({ size: 40, weight: 'bold' }), foregroundStyle(c.capaTexto), lineLimit(1), minimumScaleFactor(0.75)]}>{String(p.falta)}</Text>
        <Text modifiers={[font({ size: 14 }), foregroundStyle(c.capaTexto), lineLimit(1), minimumScaleFactor(0.75)]}>{p.falta ? (p.venceu ? `para hoje · ${p.venceu}` : 'para hoje') : p.titulo}</Text>
        <Spacer />
        <Text modifiers={[font({ size: 14, weight: 'medium' }), foregroundStyle(c.capaTexto), lineLimit(2), minimumScaleFactor(0.75)]}>{p.proximo ? `Próximo: ${p.proximo}` : p.linha}</Text>
      </VStack>
    );

  /* o médio (3 linhas) e o grande (6, com o mercado no fim): a lista do Para hoje */
  const n = f === 'systemMedium' ? 3 : 6;
  const linhas = p.linhas.slice(0, n);
  const mais = p.linhas.length - linhas.length + p.mais;
  return (
    <VStack alignment="leading" spacing={f === 'systemMedium' ? 6 : 8} modifiers={[containerBackground(c.fundo, 'widget'), widgetURL(p.url)]}>
      <HStack spacing={8}>
        <Text modifiers={[font({ size: 17, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75), layoutPriority(1)]}>Hoje</Text>
        <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.dia}</Text>
        <Spacer />
        <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.falta ? `${p.falta} para hoje` : ''}</Text>
      </HStack>
      {linhas.length ? (
        linhas.map((l, i) => (
          <HStack key={`l${i}`} spacing={10}>
            <Image systemName="circle" size={18} color={c.suave} />
            <Text modifiers={[font({ size: 15, weight: 'medium' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{l.t}</Text>
            <Spacer />
            <Text modifiers={[font({ size: 13 }), foregroundStyle(corDe(l.e)), lineLimit(1), minimumScaleFactor(0.75)]}>{l.d}</Text>
          </HStack>
        ))
      ) : (
        <VStack alignment="leading" spacing={2}>
          <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{p.titulo}</Text>
          <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(2), minimumScaleFactor(0.75)]}>{p.linha}</Text>
        </VStack>
      )}
      {mais > 0 ? <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{`e mais ${mais}`}</Text> : null}
      <Spacer />
      {f !== 'systemMedium' && p.mercado ? (
        <HStack spacing={8}>
          <Image systemName="cart" size={16} color={c.destaque} />
          <Text modifiers={[font({ size: 15 }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75), layoutPriority(1)]}>Mercado</Text>
          <Spacer />
          <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{p.mercado}</Text>
        </HStack>
      ) : null}
    </VStack>
  );
};

/* ---------- 2. Hábito: quanto falta? O anel no degradê da marca; no médio e no grande, até 3 hábitos ---------- */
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
  const h = p.principal;
  const deg = { type: 'linearGradient' as const, colors: [c.b1, c.b2], startPoint: { x: 0, y: 0 }, endPoint: { x: 1, y: 1 } };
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
      <VStack alignment="leading" spacing={4} modifiers={[containerBackground(c.fundo, 'widget'), widgetURL(p.url)]}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75), layoutPriority(1)]}>Hábitos</Text>
        <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{vazio}</Text>
        <Spacer />
      </VStack>
    );

  if (f === 'systemSmall')
    return (
      <VStack spacing={8} modifiers={[containerBackground(c.fundo, 'widget'), widgetURL(h.url)]}>
        <HStack>
          <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{h.nome}</Text>
          <Spacer />
        </HStack>
        <Gauge value={h.pct} modifiers={[gaugeStyle('circularCapacity'), tint(h.feito ? c.feito : deg)]} currentValueLabel={<Text>{h.feito ? '✓' : `${Math.round(h.pct * 100)}%`}</Text>}>
          <Text>{h.nome}</Text>
        </Gauge>
        <Text modifiers={[font({ size: 13 }), foregroundStyle(h.feito ? c.feito : c.suave), lineLimit(2), minimumScaleFactor(0.75)]}>{h.texto}</Text>
      </VStack>
    );

  /* médio e grande: os hábitos de hoje, cada um com a barra no degradê */
  return (
    <VStack alignment="leading" spacing={8} modifiers={[containerBackground(c.fundo, 'widget'), widgetURL(p.url)]}>
      <Text modifiers={[font({ size: 17, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75), layoutPriority(1)]}>Hábitos de hoje</Text>
      {p.outros.map((o, i) => (
        <VStack key={`h${i}`} alignment="leading" spacing={4}>
          <HStack>
            <Text modifiers={[font({ size: 15 }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{o.nome}</Text>
            <Spacer />
            <Text modifiers={[font({ size: 13 }), foregroundStyle(o.feito ? c.feito : c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{o.texto}</Text>
          </HStack>
          <Gauge value={o.pct} modifiers={[gaugeStyle('linearCapacity'), tint(o.feito ? c.feito : deg)]}>
            <Text>{o.nome}</Text>
          </Gauge>
        </VStack>
      ))}
      <Spacer />
    </VStack>
  );
};

/* ---------- 3. Compras: o que comprar? A lista do mercado que a casa vê ---------- */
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
  const nTxt = `${p.n} ${p.n === 1 ? 'item' : 'itens'}`;

  if (f === 'accessoryInline') return <Text modifiers={[widgetURL(p.url)]}>{p.n ? `Mercado: ${nTxt}` : 'Lista vazia'}</Text>;
  if (f === 'accessoryRectangular' || f === 'accessoryCircular')
    return (
      <VStack alignment="leading" spacing={1} modifiers={[widgetURL(p.url)]}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), lineLimit(1), minimumScaleFactor(0.75), layoutPriority(1)]}>Mercado</Text>
        <Text modifiers={[font({ size: 13 }), lineLimit(1), minimumScaleFactor(0.75)]}>{p.n ? nTxt : 'Lista vazia'}</Text>
      </VStack>
    );

  const n = f === 'systemSmall' ? 3 : f === 'systemMedium' ? 4 : 10;
  const itens = p.itens.slice(0, n);
  const mais = p.n - itens.length;
  return (
    <VStack alignment="leading" spacing={f === 'systemSmall' ? 4 : 6} modifiers={[containerBackground(c.fundo, 'widget'), widgetURL(p.url)]}>
      <HStack spacing={8}>
        <Image systemName="cart" size={16} color={c.destaque} />
        <Text modifiers={[font({ size: 17, weight: 'semibold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75), layoutPriority(1)]}>Mercado</Text>
        <Spacer />
        {f !== 'systemSmall' ? <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{nTxt}</Text> : null}
      </HStack>
      {f === 'systemSmall' ? <Text modifiers={[font({ size: 28, weight: 'bold' }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{String(p.n)}</Text> : null}
      {itens.length ? (
        itens.map((t, i) => (
          <HStack key={`c${i}`} spacing={8}>
            {f === 'systemSmall' ? null : <Image systemName="circle" size={16} color={c.suave} />}
            <Text modifiers={[font({ size: 14 }), foregroundStyle(c.texto), lineLimit(1), minimumScaleFactor(0.75)]}>{t}</Text>
            <Spacer />
          </HStack>
        ))
      ) : (
        <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(2), minimumScaleFactor(0.75)]}>Nada para comprar. Toque para anotar.</Text>
      )}
      {mais > 0 ? <Text modifiers={[font({ size: 13 }), foregroundStyle(c.suave), lineLimit(1), minimumScaleFactor(0.75)]}>{`e mais ${mais}`}</Text> : null}
      <Spacer />
    </VStack>
  );
};

/* ---------- 4. Dinheiro: quanto falta pagar? A capa, com o valor escondido a não ser que a pessoa ligue em Ajustes ---------- */
const DinheiroW = (p: FotoDinheiro, env: WidgetEnvironment) => {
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

  if (f === 'accessoryInline') return <Text modifiers={[widgetURL(p.url)]}>{p.tudoPago ? 'Tudo pago no mês' : p.contas}</Text>;
  if (f === 'accessoryRectangular' || f === 'accessoryCircular')
    return (
      <VStack alignment="leading" spacing={1} modifiers={[widgetURL(p.url)]}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), lineLimit(1), minimumScaleFactor(0.75)]}>{p.tudoPago ? 'Tudo pago' : 'Falta pagar'}</Text>
        <Text modifiers={[font({ size: 13 }), lineLimit(1), minimumScaleFactor(0.75)]}>{p.urgente || p.contas}</Text>
      </VStack>
    );

  return (
    <VStack
      alignment="leading"
      spacing={2}
      modifiers={[
        containerBackground({ type: 'radialGradient', colors: [c.b4, c.b2, c.capa], center: { x: 0.5, y: 1.25 }, startRadius: 0, endRadius: 150 }, 'widget'),
        widgetURL(p.url),
      ]}>
      <Text modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(c.capaTexto), lineLimit(1), minimumScaleFactor(0.75)]}>{p.tudoPago ? 'DINHEIRO' : 'FALTA PAGAR'}</Text>
      <Text modifiers={[font({ size: 28, weight: 'bold' }), foregroundStyle(c.capaTexto), privacySensitive(), lineLimit(1), minimumScaleFactor(0.75)]}>{p.tudoPago ? 'Tudo pago' : p.valor}</Text>
      <Text modifiers={[font({ size: 13 }), foregroundStyle(c.capaTexto), lineLimit(1), minimumScaleFactor(0.75)]}>{p.contas}</Text>
      <Spacer />
      {p.urgente ? <Text modifiers={[font({ size: 14, weight: 'medium' }), foregroundStyle(c.capaTexto), lineLimit(2), minimumScaleFactor(0.75)]}>{p.urgente}</Text> : null}
      {f !== 'systemSmall' ? <Text modifiers={[font({ size: 13 }), foregroundStyle(c.capaTexto), padding({ top: 2 }), lineLimit(1), minimumScaleFactor(0.75)]}>Toque para ver as contas</Text> : null}
    </VStack>
  );
};

export const Hoje = createWidget('Hoje', HojeW);
export const Habito = createWidget('Habito', HabitoW);
export const Compras = createWidget('Compras', ComprasW);
export const Dinheiro = createWidget('Dinheiro', DinheiroW);
